// =====================================================
// RELANCEPRO AFRICA - Billing Service
// Recurring subscription and payment management via Paystack
// =====================================================

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { notificationService } from "./notification-service";

// =====================================================
// TYPES
// =====================================================

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: "monthly" | "yearly";
  features: string[];
  limits: {
    maxClients: number;
    maxReminders: number;
    maxTeamMembers: number;
  };
}

export interface SubscriptionStatus {
  userId: string;
  planId: string;
  status: "active" | "past_due" | "canceled" | "expired" | "trialing";
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  failedPaymentAttempts: number;
  lastPaymentDate?: Date;
  nextPaymentDate?: Date;
  paystackSubscriptionId?: string;
  paystackCustomerId?: string;
}

export interface PaymentAttempt {
  userId: string;
  attemptNumber: number;
  amount: number;
  currency: string;
  status: "pending" | "success" | "failed";
  error?: string;
  timestamp: Date;
}

export interface BillingResult {
  success: boolean;
  subscriptionId?: string;
  paymentId?: string;
  error?: string;
}

// =====================================================
// SUBSCRIPTION PLANS
// =====================================================

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "starter",
    name: "Starter",
    price: 15000, // 15,000 GNF ≈ $15
    currency: "GNF",
    interval: "monthly",
    features: [
      "Jusqu'à 50 clients",
      "100 relances/mois",
      "Email et WhatsApp",
      "Rapports basiques",
      "Support email",
    ],
    limits: {
      maxClients: 50,
      maxReminders: 100,
      maxTeamMembers: 1,
    },
  },
  {
    id: "business",
    name: "Business",
    price: 45000, // 45,000 GNF ≈ $45
    currency: "GNF",
    interval: "monthly",
    features: [
      "Clients illimités",
      "Relances illimitées",
      "Email, WhatsApp, SMS",
      "Rapports avancés",
      "Intégrations comptables",
      "Équipe jusqu'à 5 membres",
      "Support prioritaire",
    ],
    limits: {
      maxClients: -1, // Unlimited
      maxReminders: -1,
      maxTeamMembers: 5,
    },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: 120000, // 120,000 GNF ≈ $120
    currency: "GNF",
    interval: "monthly",
    features: [
      "Tout de Business",
      "Équipe illimitée",
      "API complète",
      "Webhooks",
      "SSO/SAML",
      "Account manager dédié",
      "SLA 99.9%",
    ],
    limits: {
      maxClients: -1,
      maxReminders: -1,
      maxTeamMembers: -1,
    },
  },
];

// Payment attempt limits
const MAX_PAYMENT_ATTEMPTS = 3;
const PAYMENT_RETRY_INTERVALS = [1, 3, 7]; // Days between retries
const SUSPENSION_GRACE_PERIOD = 7; // Days before suspension after failed payments

// =====================================================
// BILLING SERVICE
// =====================================================

class BillingService {
  /**
   * Check for expiring subscriptions and send reminders
   */
  async checkExpiringSubscriptions(): Promise<{
    total: number;
    notified: number;
    renewed: number;
    failed: number;
  }> {
    const startTime = Date.now();
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    let total = 0;
    let notified = 0;
    let renewed = 0;
    let failed = 0;

    try {
      // Find subscriptions expiring in 7 days
      const expiringSubscriptions = await db.profile.findMany({
        where: {
          subscriptionStatus: "active",
          subscriptionEnd: {
            gte: new Date(),
            lte: sevenDaysFromNow,
          },
          paystackSubId: { not: null },
        },
      });

      total = expiringSubscriptions.length;

      for (const user of expiringSubscriptions) {
        try {
          // Check if auto-renewal is enabled (Paystack subscription)
          if (user.paystackSubId) {
            // Attempt automatic renewal
            const renewResult = await this.processAutoRenewal(user.id);
            
            if (renewResult.success) {
              renewed++;
            } else {
              // Notify user about upcoming expiration
              await notificationService.alertSubscriptionExpiring(user.id, {
                daysRemaining: Math.ceil(
                  (new Date(user.subscriptionEnd!).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                ),
                planName: user.subscriptionPlan || "Starter",
                endDate: user.subscriptionEnd!,
              });
              notified++;
            }
          } else {
            // Manual renewal required
            await notificationService.alertSubscriptionExpiring(user.id, {
              daysRemaining: Math.ceil(
                (new Date(user.subscriptionEnd!).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
              ),
              planName: user.subscriptionPlan || "Starter",
              endDate: user.subscriptionEnd!,
            });
            notified++;
          }
        } catch (error) {
          logger.error("BillingService", `Failed to process subscription ${user.id}`, error);
          failed++;
        }
      }

      logger.info("BillingService", "Expiring subscriptions check completed", {
        total,
        notified,
        renewed,
        failed,
        duration: Date.now() - startTime,
      });

      return { total, notified, renewed, failed };
    } catch (error) {
      logger.error("BillingService", "Failed to check expiring subscriptions", error);
      return { total, notified, renewed, failed };
    }
  }

  /**
   * Process automatic subscription renewal via Paystack
   */
  async processAutoRenewal(userId: string): Promise<BillingResult> {
    try {
      const user = await db.profile.findUnique({
        where: { id: userId },
      });

      if (!user || !user.paystackSubId || !user.paystackCustomerId) {
        return { success: false, error: "No active Paystack subscription" };
      }

      // Verify subscription status with Paystack
      const paystackResponse = await this.verifyPaystackSubscription(user.paystackSubId);
      
      if (paystackResponse.status === "active") {
        // Subscription is active, update local data
        const newEndDate = new Date(paystackResponse.next_payment_date);
        
        await db.profile.update({
          where: { id: userId },
          data: {
            subscriptionEnd: newEndDate,
            subscriptionStatus: "active",
          },
        });

        await notificationService.notifySubscriptionRenewed(userId, {
          planName: user.subscriptionPlan || "Starter",
          endDate: newEndDate,
        });

        return { success: true, subscriptionId: user.paystackSubId };
      }

      return { success: false, error: `Subscription status: ${paystackResponse.status}` };
    } catch (error) {
      logger.error("BillingService", "Auto-renewal failed", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Process failed payment attempts and retry logic
   */
  async processFailedPayments(): Promise<{
    total: number;
    retried: number;
    succeeded: number;
    suspended: number;
  }> {
    const startTime = Date.now();
    
    try {
      // Find users with failed payment attempts
      const usersWithFailedPayments = await db.profile.findMany({
        where: {
          subscriptionStatus: { in: ["active", "past_due"] },
          subscriptionEnd: { lt: new Date() },
        },
      });

      let retried = 0;
      let succeeded = 0;
      let suspended = 0;

      for (const user of usersWithFailedPayments) {
        const failedAttempts = await this.getFailedPaymentAttempts(user.id);
        
        if (failedAttempts.length < MAX_PAYMENT_ATTEMPTS) {
          // Attempt retry
          const retryResult = await this.retryPayment(user.id, failedAttempts.length + 1);
          retried++;

          if (retryResult.success) {
            succeeded++;
            await notificationService.notifyPaymentReceived(user.id, {
              paymentId: retryResult.paymentId!,
              clientName: "Abonnement",
              amount: this.getPlanPrice(user.subscriptionPlan || "starter"),
              currency: "GNF",
            });
          } else {
            // Notify user of failed attempt
            await notificationService.alertSubscriptionFailed(user.id, {
              attemptNumber: failedAttempts.length + 1,
              maxAttempts: MAX_PAYMENT_ATTEMPTS,
              nextAttemptDate: this.getNextRetryDate(failedAttempts.length + 1),
            });
          }
        } else {
          // Max attempts reached, suspend account
          await this.suspendAccount(user.id);
          suspended++;
          await notificationService.notifySubscriptionExpired(user.id);
        }
      }

      logger.info("BillingService", "Failed payments processing completed", {
        total: usersWithFailedPayments.length,
        retried,
        succeeded,
        suspended,
        duration: Date.now() - startTime,
      });

      return {
        total: usersWithFailedPayments.length,
        retried,
        succeeded,
        suspended,
      };
    } catch (error) {
      logger.error("BillingService", "Failed to process failed payments", error);
      return { total: 0, retried: 0, succeeded: 0, suspended: 0 };
    }
  }

  /**
   * Retry a failed payment
   */
  async retryPayment(userId: string, attemptNumber: number): Promise<BillingResult> {
    try {
      const user = await db.profile.findUnique({
        where: { id: userId },
      });

      if (!user || !user.paystackCustomerId) {
        return { success: false, error: "No customer ID" };
      }

      const amount = this.getPlanPrice(user.subscriptionPlan || "starter");

      // Create a new payment charge via Paystack
      const chargeResult = await this.chargePaystackCustomer({
        customerId: user.paystackCustomerId,
        amount: amount * 100, // Convert to kobo/cents
        email: user.email,
        reference: `sub_retry_${userId}_${Date.now()}`,
        metadata: {
          userId,
          attemptNumber,
          planId: user.subscriptionPlan,
        },
      });

      // Record payment attempt
      await this.recordPaymentAttempt({
        userId,
        attemptNumber,
        amount,
        currency: "GNF",
        status: chargeResult.success ? "success" : "failed",
        error: chargeResult.error,
        timestamp: new Date(),
      });

      if (chargeResult.success) {
        // Update subscription
        const newEndDate = new Date();
        newEndDate.setMonth(newEndDate.getMonth() + 1);

        await db.profile.update({
          where: { id: userId },
          data: {
            subscriptionStatus: "active",
            subscriptionEnd: newEndDate,
          },
        });

        // Create payment record
        const payment = await db.payment.create({
          data: {
            profileId: userId,
            paystackRef: chargeResult.reference!,
            amount,
            currency: "GNF",
            status: "success",
            plan: user.subscriptionPlan,
            paidAt: new Date(),
          },
        });

        return { success: true, paymentId: payment.id };
      }

      return { success: false, error: chargeResult.error };
    } catch (error) {
      logger.error("BillingService", "Payment retry failed", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Suspend account after failed payments
   */
  async suspendAccount(userId: string): Promise<BillingResult> {
    try {
      await db.profile.update({
        where: { id: userId },
        data: {
          subscriptionStatus: "expired",
        },
      });

      // Cancel Paystack subscription if exists
      const user = await db.profile.findUnique({
        where: { id: userId },
      });

      if (user?.paystackSubId) {
        await this.cancelPaystackSubscription(user.paystackSubId);
      }

      logger.info("BillingService", "Account suspended", { userId });

      return { success: true };
    } catch (error) {
      logger.error("BillingService", "Failed to suspend account", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Create a new subscription
   */
  async createSubscription(userId: string, planId: string): Promise<BillingResult> {
    try {
      const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId);
      if (!plan) {
        return { success: false, error: "Invalid plan" };
      }

      const user = await db.profile.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return { success: false, error: "User not found" };
      }

      // Create or get Paystack customer
      let customerId = user.paystackCustomerId;
      if (!customerId) {
        const customer = await this.createPaystackCustomer(user.email, user.companyName || user.name || "");
        customerId = customer.customer_code;
        
        await db.profile.update({
          where: { id: userId },
          data: { paystackCustomerId: customerId },
        });
      }

      // Create subscription in Paystack
      const subscription = await this.createPaystackSubscription({
        customerId,
        plan: planId,
        amount: plan.price * 100, // Convert to kobo
        interval: plan.interval,
      });

      // Update user subscription
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + (plan.interval === "yearly" ? 12 : 1));

      await db.profile.update({
        where: { id: userId },
        data: {
          subscriptionStatus: "active",
          subscriptionPlan: planId,
          subscriptionEnd: endDate,
          paystackSubId: subscription.subscription_code,
          clientsLimit: plan.limits.maxClients === -1 ? 999999 : plan.limits.maxClients,
          remindersLimit: plan.limits.maxReminders === -1 ? 999999 : plan.limits.maxReminders,
        },
      });

      await notificationService.notifySubscriptionRenewed(userId, {
        planName: plan.name,
        endDate,
      });

      return { success: true, subscriptionId: subscription.subscription_code };
    } catch (error) {
      logger.error("BillingService", "Failed to create subscription", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Cancel a subscription
   */
  async cancelSubscription(userId: string, immediately: boolean = false): Promise<BillingResult> {
    try {
      const user = await db.profile.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return { success: false, error: "User not found" };
      }

      if (user.paystackSubId) {
        await this.cancelPaystackSubscription(user.paystackSubId);
      }

      if (immediately) {
        await db.profile.update({
          where: { id: userId },
          data: {
            subscriptionStatus: "canceled",
            subscriptionEnd: new Date(),
            paystackSubId: null,
          },
        });
      } else {
        // Cancel at period end
        await db.profile.update({
          where: { id: userId },
          data: {
            subscriptionStatus: "canceled",
          },
        });
      }

      logger.info("BillingService", "Subscription canceled", { userId, immediately });

      return { success: true };
    } catch (error) {
      logger.error("BillingService", "Failed to cancel subscription", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get subscription status
   */
  async getSubscriptionStatus(userId: string): Promise<SubscriptionStatus | null> {
    try {
      const user = await db.profile.findUnique({
        where: { id: userId },
      });

      if (!user) return null;

      return {
        userId: user.id,
        planId: user.subscriptionPlan || "starter",
        status: user.subscriptionStatus as SubscriptionStatus["status"],
        currentPeriodStart: user.subscriptionEnd 
          ? new Date(new Date(user.subscriptionEnd).setMonth(new Date(user.subscriptionEnd).getMonth() - 1))
          : new Date(),
        currentPeriodEnd: user.subscriptionEnd || new Date(),
        cancelAtPeriodEnd: user.subscriptionStatus === "canceled",
        failedPaymentAttempts: 0, // Would track separately
        lastPaymentDate: undefined,
        nextPaymentDate: user.subscriptionEnd || undefined,
        paystackSubscriptionId: user.paystackSubId || undefined,
        paystackCustomerId: user.paystackCustomerId || undefined,
      };
    } catch (error) {
      logger.error("BillingService", "Failed to get subscription status", error);
      return null;
    }
  }

  // =====================================================
  // PRIVATE HELPERS
  // =====================================================

  private getPlanPrice(planId: string): number {
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId);
    return plan?.price || 0;
  }

  private getNextRetryDate(currentAttempts: number): Date {
    const nextDate = new Date();
    const daysToAdd = PAYMENT_RETRY_INTERVALS[currentAttempts] || 7;
    nextDate.setDate(nextDate.getDate() + daysToAdd);
    return nextDate;
  }

  private async getFailedPaymentAttempts(userId: string): Promise<PaymentAttempt[]> {
    // Would query from a dedicated payment_attempts table
    // For now, return empty array
    return [];
  }

  private async recordPaymentAttempt(attempt: PaymentAttempt): Promise<void> {
    // Would store in a dedicated payment_attempts table
    logger.info("BillingService", "Payment attempt recorded", attempt);
  }

  // =====================================================
  // PAYSTACK API INTEGRATION
  // =====================================================

  private async verifyPaystackSubscription(subscriptionCode: string): Promise<{
    status: string;
    next_payment_date: string;
  }> {
    const response = await fetch(
      `https://api.paystack.co/subscription/${subscriptionCode}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await response.json();
    return {
      status: data.data?.status || "unknown",
      next_payment_date: data.data?.next_payment_date || new Date().toISOString(),
    };
  }

  private async createPaystackCustomer(
    email: string,
    name: string
  ): Promise<{ customer_code: string }> {
    const response = await fetch("https://api.paystack.co/customer", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        first_name: name.split(" ")[0],
        last_name: name.split(" ").slice(1).join(" "),
      }),
    });

    const data = await response.json();
    return {
      customer_code: data.data?.customer_code || "",
    };
  }

  private async createPaystackSubscription(params: {
    customerId: string;
    plan: string;
    amount: number;
    interval: string;
  }): Promise<{ subscription_code: string }> {
    const response = await fetch("https://api.paystack.co/subscription", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        customer: params.customerId,
        plan: params.plan,
        amount: params.amount,
        interval: params.interval,
      }),
    });

    const data = await response.json();
    return {
      subscription_code: data.data?.subscription_code || "",
    };
  }

  private async chargePaystackCustomer(params: {
    customerId: string;
    amount: number;
    email: string;
    reference: string;
    metadata: Record<string, unknown>;
  }): Promise<{ success: boolean; reference?: string; error?: string }> {
    try {
      const response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer: params.customerId,
          amount: params.amount,
          email: params.email,
          reference: params.reference,
          metadata: params.metadata,
          channels: ["card", "mobile_money"],
        }),
      });

      const data = await response.json();
      
      return {
        success: data.status,
        reference: params.reference,
        error: data.status ? undefined : data.message,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private async cancelPaystackSubscription(subscriptionCode: string): Promise<void> {
    try {
      await fetch(`https://api.paystack.co/subscription/${subscriptionCode}/disable`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      });
    } catch (error) {
      logger.error("BillingService", "Failed to cancel Paystack subscription", error);
    }
  }
}

// Export singleton instance
export const billingService = new BillingService();
export default billingService;
