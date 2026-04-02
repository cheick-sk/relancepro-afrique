// =====================================================
// RELANCEPRO AFRICA - Notification Service
// Automated notifications for all platform events
// =====================================================

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { sendEmail, type EmailResult } from "@/lib/services/email";
import { pushNotificationService } from "@/lib/notifications/push-service";

// =====================================================
// TYPES
// =====================================================

export interface NotificationPayload {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
  metadata?: Record<string, unknown>;
}

export type NotificationType = 
  | "welcome"
  | "debt_created"
  | "debt_overdue"
  | "reminder_sent"
  | "payment_received"
  | "payment_partial"
  | "subscription_expiring"
  | "subscription_expired"
  | "subscription_renewed"
  | "subscription_failed"
  | "trial_expiring"
  | "trial_expired"
  | "client_created"
  | "invoice_overdue"
  | "litigation_update"
  | "system_alert"
  | "admin_alert";

export interface NotificationResult {
  success: boolean;
  notificationId?: string;
  emailSent?: boolean;
  pushSent?: boolean;
  error?: string;
}

// =====================================================
// MAIN NOTIFICATION SERVICE
// =====================================================

class NotificationService {
  /**
   * Send a notification through all enabled channels
   */
  async send(payload: NotificationPayload): Promise<NotificationResult> {
    const startTime = Date.now();
    
    try {
      // Get user settings
      const user = await db.profile.findUnique({
        where: { id: payload.userId },
        include: { settings: true, pushSubscriptions: true },
      });

      if (!user) {
        return { success: false, error: "User not found" };
      }

      // Create in-app notification
      const notification = await db.notification.create({
        data: {
          profileId: payload.userId,
          type: this.mapNotificationType(payload.type),
          title: payload.title,
          message: payload.message,
          actionUrl: payload.actionUrl,
          actionLabel: payload.actionLabel,
        },
      });

      let emailSent = false;
      let pushSent = false;

      // Send email notification if enabled
      if (user.settings?.emailNotificationsEnabled && user.email) {
        const emailResult = await this.sendEmailNotification(user.email, payload);
        emailSent = emailResult.success;
      }

      // Send push notification if enabled
      if (user.settings?.pushNotificationsEnabled && user.pushSubscriptions.length > 0) {
        pushSent = await this.sendPushNotification(user.id, payload);
      }

      logger.info("NotificationService", `Notification sent: ${payload.type}`, {
        userId: payload.userId,
        notificationId: notification.id,
        emailSent,
        pushSent,
        duration: Date.now() - startTime,
      });

      return {
        success: true,
        notificationId: notification.id,
        emailSent,
        pushSent,
      };
    } catch (error) {
      logger.error("NotificationService", "Failed to send notification", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Send welcome notification to new user
   */
  async sendWelcome(userId: string, companyName?: string): Promise<NotificationResult> {
    const user = await db.profile.findUnique({ where: { id: userId } });
    if (!user) return { success: false, error: "User not found" };

    return this.send({
      userId,
      type: "welcome",
      title: "Bienvenue sur RelancePro Africa !",
      message: `Bienvenue${companyName ? ` ${companyName}` : ""} ! Votre compte a été créé avec succès. Commencez à ajouter vos clients et créances pour optimiser votre recouvrement.`,
      actionUrl: "/dashboard",
      actionLabel: "Accéder au tableau de bord",
      metadata: { email: user.email },
    });
  }

  /**
   * Notify when a new debt is created
   */
  async notifyDebtCreated(userId: string, debtData: {
    debtId: string;
    clientName: string;
    amount: number;
    currency: string;
    reference?: string;
  }): Promise<NotificationResult> {
    const formattedAmount = this.formatAmount(debtData.amount, debtData.currency);
    
    return this.send({
      userId,
      type: "debt_created",
      title: "Nouvelle créance ajoutée",
      message: `Une créance de ${formattedAmount} pour ${debtData.clientName}${debtData.reference ? ` (${debtData.reference})` : ""} a été ajoutée.`,
      actionUrl: `/debts?id=${debtData.debtId}`,
      actionLabel: "Voir la créance",
      metadata: debtData,
    });
  }

  /**
   * Alert when an invoice/debt is overdue
   */
  async alertDebtOverdue(userId: string, debtData: {
    debtId: string;
    clientName: string;
    amount: number;
    currency: string;
    daysOverdue: number;
    reference?: string;
  }): Promise<NotificationResult> {
    const formattedAmount = this.formatAmount(debtData.amount, debtData.currency);
    
    return this.send({
      userId,
      type: "debt_overdue",
      title: "Créance en retard",
      message: `La créance de ${formattedAmount} pour ${debtData.clientName} est en retard de ${debtData.daysOverdue} jours.`,
      actionUrl: `/debts?id=${debtData.debtId}`,
      actionLabel: "Envoyer une relance",
      metadata: debtData,
    });
  }

  /**
   * Notify when a reminder is sent
   */
  async notifyReminderSent(userId: string, data: {
    reminderId: string;
    clientName: string;
    amount: number;
    currency: string;
    channel: string;
  }): Promise<NotificationResult> {
    const formattedAmount = this.formatAmount(data.amount, data.currency);
    
    return this.send({
      userId,
      type: "reminder_sent",
      title: "Relance envoyée",
      message: `Une relance ${data.channel} a été envoyée à ${data.clientName} pour ${formattedAmount}.`,
      actionUrl: `/reminders`,
      actionLabel: "Voir les relances",
      metadata: data,
    });
  }

  /**
   * Notify when a payment is received
   */
  async notifyPaymentReceived(userId: string, paymentData: {
    paymentId: string;
    clientName: string;
    amount: number;
    currency: string;
    debtReference?: string;
  }): Promise<NotificationResult> {
    const formattedAmount = this.formatAmount(paymentData.amount, paymentData.currency);
    
    return this.send({
      userId,
      type: "payment_received",
      title: "Paiement reçu !",
      message: `${paymentData.clientName} a effectué un paiement de ${formattedAmount}.`,
      actionUrl: `/clients`,
      actionLabel: "Voir les détails",
      metadata: paymentData,
    });
  }

  /**
   * Notify when a partial payment is received
   */
  async notifyPartialPayment(userId: string, data: {
    clientName: string;
    paidAmount: number;
    remainingAmount: number;
    currency: string;
  }): Promise<NotificationResult> {
    const formattedPaid = this.formatAmount(data.paidAmount, data.currency);
    const formattedRemaining = this.formatAmount(data.remainingAmount, data.currency);
    
    return this.send({
      userId,
      type: "payment_partial",
      title: "Paiement partiel reçu",
      message: `${data.clientName} a effectué un paiement partiel de ${formattedPaid}. Il reste ${formattedRemaining} à payer.`,
      actionUrl: `/clients`,
      actionLabel: "Voir les détails",
      metadata: data,
    });
  }

  /**
   * Alert when subscription is expiring
   */
  async alertSubscriptionExpiring(userId: string, data: {
    daysRemaining: number;
    planName: string;
    endDate: Date;
  }): Promise<NotificationResult> {
    return this.send({
      userId,
      type: "subscription_expiring",
      title: "Abonnement expire bientôt",
      message: `Votre abonnement ${data.planName} expire dans ${data.daysRemaining} jours (${this.formatDate(data.endDate)}). Renouvelez pour continuer à utiliser toutes les fonctionnalités.`,
      actionUrl: "/subscription",
      actionLabel: "Renouveler",
      metadata: data,
    });
  }

  /**
   * Notify when subscription has expired
   */
  async notifySubscriptionExpired(userId: string): Promise<NotificationResult> {
    return this.send({
      userId,
      type: "subscription_expired",
      title: "Abonnement expiré",
      message: "Votre abonnement a expiré. Certaines fonctionnalités sont désormais limitées. Renouvelez votre abonnement pour les récupérer.",
      actionUrl: "/subscription",
      actionLabel: "Renouveler maintenant",
    });
  }

  /**
   * Notify when subscription is renewed
   */
  async notifySubscriptionRenewed(userId: string, data: {
    planName: string;
    endDate: Date;
  }): Promise<NotificationResult> {
    return this.send({
      userId,
      type: "subscription_renewed",
      title: "Abonnement renouvelé",
      message: `Votre abonnement ${data.planName} a été renouvelé avec succès. Prochaine échéance: ${this.formatDate(data.endDate)}.`,
      actionUrl: "/dashboard",
      actionLabel: "Accéder au tableau de bord",
      metadata: data,
    });
  }

  /**
   * Alert when subscription payment failed
   */
  async alertSubscriptionFailed(userId: string, data: {
    attemptNumber: number;
    maxAttempts: number;
    nextAttemptDate?: Date;
  }): Promise<NotificationResult> {
    return this.send({
      userId,
      type: "subscription_failed",
      title: "Échec du paiement d'abonnement",
      message: `Le paiement automatique a échoué (tentative ${data.attemptNumber}/${data.maxAttempts}). ${data.nextAttemptDate ? `Nouvelle tentative le ${this.formatDate(data.nextAttemptDate)}.` : ""} Vérifiez votre méthode de paiement.`,
      actionUrl: "/subscription",
      actionLabel: "Mettre à jour le paiement",
      metadata: data,
    });
  }

  /**
   * Alert when trial is expiring
   */
  async alertTrialExpiring(userId: string, data: {
    daysRemaining: number;
    endDate: Date;
  }): Promise<NotificationResult> {
    return this.send({
      userId,
      type: "trial_expiring",
      title: "Période d'essai expire bientôt",
      message: `Votre période d'essai expire dans ${data.daysRemaining} jours. Passez à un plan payant pour conserver vos données.`,
      actionUrl: "/subscription",
      actionLabel: "Choisir un plan",
      metadata: data,
    });
  }

  /**
   * Notify when trial has expired
   */
  async notifyTrialExpired(userId: string): Promise<NotificationResult> {
    return this.send({
      userId,
      type: "trial_expired",
      title: "Période d'essai terminée",
      message: "Votre période d'essai est terminée. Passez à un plan payant pour continuer à utiliser RelancePro Africa.",
      actionUrl: "/subscription",
      actionLabel: "S'abonner maintenant",
    });
  }

  /**
   * Notify when invoice is overdue
   */
  async alertInvoiceOverdue(userId: string, data: {
    invoiceId: string;
    invoiceNumber: string;
    clientName: string;
    amount: number;
    currency: string;
    daysOverdue: number;
  }): Promise<NotificationResult> {
    const formattedAmount = this.formatAmount(data.amount, data.currency);
    
    return this.send({
      userId,
      type: "invoice_overdue",
      title: "Facture en retard",
      message: `La facture ${data.invoiceNumber} de ${formattedAmount} pour ${data.clientName} est en retard de ${data.daysOverdue} jours.`,
      actionUrl: `/invoices/${data.invoiceId}`,
      actionLabel: "Voir la facture",
      metadata: data,
    });
  }

  /**
   * Send litigation update notification
   */
  async notifyLitigationUpdate(userId: string, data: {
    litigationId: string;
    reference: string;
    status: string;
    clientName: string;
  }): Promise<NotificationResult> {
    return this.send({
      userId,
      type: "litigation_update",
      title: "Mise à jour contentieux",
      message: `Le dossier ${data.reference} pour ${data.clientName} a été mis à jour: ${data.status}.`,
      actionUrl: `/litigation/${data.litigationId}`,
      actionLabel: "Voir le dossier",
      metadata: data,
    });
  }

  // =====================================================
  // BULK NOTIFICATIONS
  // =====================================================

  /**
   * Send notifications to multiple users
   */
  async sendBulk(payloads: NotificationPayload[]): Promise<{
    total: number;
    successful: number;
    failed: number;
    results: NotificationResult[];
  }> {
    const results: NotificationResult[] = [];
    let successful = 0;
    let failed = 0;

    for (const payload of payloads) {
      const result = await this.send(payload);
      results.push(result);
      
      if (result.success) {
        successful++;
      } else {
        failed++;
      }
    }

    return { total: payloads.length, successful, failed, results };
  }

  /**
   * Send notification to all admins
   */
  async notifyAdmins(payload: Omit<NotificationPayload, "userId">): Promise<{
    total: number;
    successful: number;
    failed: number;
  }> {
    const admins = await db.profile.findMany({
      where: { role: "admin" },
    });

    const payloads = admins.map((admin) => ({
      ...payload,
      userId: admin.id,
      type: "admin_alert" as NotificationType,
    }));

    const result = await this.sendBulk(payloads);
    return {
      total: result.total,
      successful: result.successful,
      failed: result.failed,
    };
  }

  // =====================================================
  // HELPERS
  // =====================================================

  private mapNotificationType(type: NotificationType): string {
    const typeMap: Record<NotificationType, string> = {
      welcome: "success",
      debt_created: "info",
      debt_overdue: "warning",
      reminder_sent: "info",
      payment_received: "success",
      payment_partial: "info",
      subscription_expiring: "warning",
      subscription_expired: "error",
      subscription_renewed: "success",
      subscription_failed: "error",
      trial_expiring: "warning",
      trial_expired: "error",
      client_created: "info",
      invoice_overdue: "warning",
      litigation_update: "info",
      system_alert: "warning",
      admin_alert: "warning",
    };
    return typeMap[type] || "info";
  }

  private async sendEmailNotification(email: string, payload: NotificationPayload): Promise<EmailResult> {
    const html = this.generateEmailTemplate(payload);
    
    return sendEmail({
      to: email,
      subject: payload.title,
      html,
    });
  }

  private async sendPushNotification(userId: string, payload: NotificationPayload): Promise<boolean> {
    try {
      await pushNotificationService.sendToUser(userId, {
        title: payload.title,
        body: payload.message,
        data: {
          url: payload.actionUrl || "/",
          type: payload.type,
        },
      });
      return true;
    } catch (error) {
      logger.error("NotificationService", "Push notification failed", error);
      return false;
    }
  }

  private generateEmailTemplate(payload: NotificationPayload): string {
    return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #f97316, #f59e0b); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
    .button { display: inline-block; background: #f97316; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
    .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🦁 RelancePro Africa</h1>
    </div>
    <div class="content">
      <h2>${payload.title}</h2>
      <p>${payload.message}</p>
      ${payload.actionUrl ? `<a href="${process.env.NEXT_PUBLIC_APP_URL || "https://relancepro.africa"}${payload.actionUrl}" class="button">${payload.actionLabel || "Voir les détails"}</a>` : ""}
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} RelancePro Africa. Tous droits réservés.</p>
    </div>
  </div>
</body>
</html>
    `;
  }

  private formatAmount(amount: number, currency: string): string {
    const formatter = new Intl.NumberFormat("fr-FR", {
      style: "decimal",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });

    const symbols: Record<string, string> = {
      GNF: "FG",
      XOF: "FCFA",
      XAF: "FCFA",
      EUR: "€",
      USD: "$",
      NGN: "₦",
      GHS: "GH₵",
    };

    return formatter.format(amount) + " " + (symbols[currency] || currency);
  }

  private formatDate(date: Date): string {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date(date));
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
export default notificationService;
