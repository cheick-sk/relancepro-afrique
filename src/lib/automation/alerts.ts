// =====================================================
// RELANCEPRO AFRICA - Admin Alerts System
// Real-time alerts for administrators
// =====================================================

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { sendEmail } from "@/lib/services/email";

// =====================================================
// TYPES
// =====================================================

export type AlertSeverity = "info" | "warning" | "critical";

export type AlertCategory = 
  | "account"
  | "subscription"
  | "system"
  | "security"
  | "performance"
  | "volume";

export interface AdminAlert {
  id: string;
  category: AlertCategory;
  severity: AlertSeverity;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  createdAt: Date;
  resolvedAt?: Date;
}

export interface AlertThreshold {
  category: AlertCategory;
  metric: string;
  threshold: number;
  comparison: "gt" | "lt" | "eq";
  severity: AlertSeverity;
}

// =====================================================
// ALERT THRESHOLDS
// =====================================================

const ALERT_THRESHOLDS: AlertThreshold[] = [
  {
    category: "volume",
    metric: "daily_new_accounts",
    threshold: 50,
    comparison: "gt",
    severity: "info",
  },
  {
    category: "volume",
    metric: "daily_reminders_sent",
    threshold: 1000,
    comparison: "gt",
    severity: "warning",
  },
  {
    category: "volume",
    metric: "daily_reminders_sent",
    threshold: 5000,
    comparison: "gt",
    severity: "critical",
  },
  {
    category: "performance",
    metric: "error_rate",
    threshold: 5,
    comparison: "gt",
    severity: "warning",
  },
  {
    category: "performance",
    metric: "error_rate",
    threshold: 15,
    comparison: "gt",
    severity: "critical",
  },
  {
    category: "subscription",
    metric: "daily_cancellations",
    threshold: 10,
    comparison: "gt",
    severity: "warning",
  },
  {
    category: "security",
    metric: "failed_login_attempts",
    threshold: 100,
    comparison: "gt",
    severity: "critical",
  },
];

// =====================================================
// ADMIN ALERTS SERVICE
// =====================================================

class AdminAlertsService {
  /**
   * Create a new admin alert
   */
  async createAlert(alert: Omit<AdminAlert, "id" | "acknowledged" | "createdAt">): Promise<AdminAlert> {
    const startTime = Date.now();
    
    try {
      // Create alert in database (using Notification table)
      const notification = await db.notification.create({
        data: {
          profileId: await this.getAdminId(),
          type: this.severityToNotificationType(alert.severity),
          title: `[ADMIN] ${alert.title}`,
          message: alert.message,
          actionUrl: alert.metadata?.actionUrl as string,
          actionLabel: "Voir les détails",
        },
      });

      const createdAlert: AdminAlert = {
        id: notification.id,
        category: alert.category,
        severity: alert.severity,
        title: alert.title,
        message: alert.message,
        metadata: alert.metadata,
        acknowledged: false,
        createdAt: notification.createdAt,
      };

      // Send real-time notification to admins
      await this.notifyAdmins(createdAlert);

      // Log alert
      logger.info("AdminAlerts", "Alert created", {
        category: alert.category,
        severity: alert.severity,
        title: alert.title,
        duration: Date.now() - startTime,
      });

      return createdAlert;
    } catch (error) {
      logger.error("AdminAlerts", "Failed to create alert", error);
      throw error;
    }
  }

  /**
   * Alert: New account created
   */
  async alertNewAccount(data: {
    userId: string;
    email: string;
    companyName?: string;
    plan?: string;
  }): Promise<void> {
    await this.createAlert({
      category: "account",
      severity: "info",
      title: "Nouveau compte créé",
      message: `Nouveau compte: ${data.companyName || data.email}${data.plan ? ` (${data.plan})` : ""}`,
      metadata: data,
    });
  }

  /**
   * Alert: Subscription cancelled
   */
  async alertSubscriptionCancelled(data: {
    userId: string;
    email: string;
    plan: string;
    reason?: string;
  }): Promise<void> {
    await this.createAlert({
      category: "subscription",
      severity: "warning",
      title: "Abonnement annulé",
      message: `${data.email} a annulé son abonnement ${data.plan}${data.reason ? `. Raison: ${data.reason}` : ""}`,
      metadata: data,
    });
  }

  /**
   * Alert: System critical error
   */
  async alertSystemError(data: {
    error: string;
    stack?: string;
    context?: string;
    userId?: string;
  }): Promise<void> {
    await this.createAlert({
      category: "system",
      severity: "critical",
      title: "Erreur système critique",
      message: `Erreur: ${data.error}${data.context ? ` (${data.context})` : ""}`,
      metadata: {
        ...data,
        actionUrl: "/admin",
      },
    });
  }

  /**
   * Alert: High reminder volume
   */
  async alertHighReminderVolume(count: number, timeframe: string): Promise<void> {
    const severity = count > 5000 ? "critical" : "warning";
    
    await this.createAlert({
      category: "volume",
      severity,
      title: "Volume de relances élevé",
      message: `${count} relances envoyées ${timeframe}. Vérifiez que tout fonctionne correctement.`,
      metadata: {
        count,
        timeframe,
        actionUrl: "/reminders",
      },
    });
  }

  /**
   * Alert: Security event
   */
  async alertSecurityEvent(data: {
    type: "failed_login" | "suspicious_activity" | "api_abuse" | "unauthorized_access";
    details: string;
    ip?: string;
    userId?: string;
  }): Promise<void> {
    await this.createAlert({
      category: "security",
      severity: "critical",
      title: `Alerte sécurité: ${data.type}`,
      message: data.details,
      metadata: {
        ...data,
        actionUrl: "/audit-logs",
      },
    });
  }

  /**
   * Alert: Payment issues spike
   */
  async alertPaymentIssues(data: {
    failedPayments: number;
    timeframe: string;
    affectedUsers: number;
  }): Promise<void> {
    await this.createAlert({
      category: "subscription",
      severity: "warning",
      title: "Problèmes de paiement détectés",
      message: `${data.failedPayments} paiements échoués ${data.timeframe} affectant ${data.affectedUsers} utilisateurs.`,
      metadata: {
        ...data,
        actionUrl: "/subscription",
      },
    });
  }

  /**
   * Alert: Performance degradation
   */
  async alertPerformanceIssue(data: {
    metric: string;
    value: number;
    threshold: number;
    duration?: number;
  }): Promise<void> {
    await this.createAlert({
      category: "performance",
      severity: data.value > data.threshold * 2 ? "critical" : "warning",
      title: `Performance: ${data.metric}`,
      message: `${data.metric} = ${data.value} (seuil: ${data.threshold})`,
      metadata: data,
    });
  }

  /**
   * Get all unacknowledged alerts
   */
  async getUnacknowledgedAlerts(): Promise<AdminAlert[]> {
    try {
      const adminId = await this.getAdminId();
      
      const notifications = await db.notification.findMany({
        where: {
          profileId: adminId,
          title: { startsWith: "[ADMIN]" },
          read: false,
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      });

      return notifications.map((n) => ({
        id: n.id,
        category: this.extractCategory(n.title),
        severity: this.notificationTypeToSeverity(n.type),
        title: n.title.replace("[ADMIN] ", ""),
        message: n.message,
        acknowledged: n.read,
        acknowledgedAt: n.readAt || undefined,
        createdAt: n.createdAt,
      }));
    } catch (error) {
      logger.error("AdminAlerts", "Failed to get alerts", error);
      return [];
    }
  }

  /**
   * Acknowledge an alert
   */
  async acknowledgeAlert(alertId: string, adminId: string): Promise<boolean> {
    try {
      await db.notification.update({
        where: { id: alertId },
        data: {
          read: true,
          readAt: new Date(),
        },
      });

      logger.info("AdminAlerts", "Alert acknowledged", { alertId, adminId });
      return true;
    } catch (error) {
      logger.error("AdminAlerts", "Failed to acknowledge alert", error);
      return false;
    }
  }

  /**
   * Get alert statistics
   */
  async getAlertStats(): Promise<{
    total: number;
    unacknowledged: number;
    byCategory: Record<AlertCategory, number>;
    bySeverity: Record<AlertSeverity, number>;
  }> {
    try {
      const adminId = await this.getAdminId();
      
      const notifications = await db.notification.findMany({
        where: {
          profileId: adminId,
          title: { startsWith: "[ADMIN]" },
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
      });

      const total = notifications.length;
      const unacknowledged = notifications.filter((n) => !n.read).length;

      const byCategory: Record<AlertCategory, number> = {
        account: 0,
        subscription: 0,
        system: 0,
        security: 0,
        performance: 0,
        volume: 0,
      };

      const bySeverity: Record<AlertSeverity, number> = {
        info: 0,
        warning: 0,
        critical: 0,
      };

      for (const n of notifications) {
        const category = this.extractCategory(n.title);
        const severity = this.notificationTypeToSeverity(n.type);
        
        if (byCategory[category] !== undefined) {
          byCategory[category]++;
        }
        if (bySeverity[severity] !== undefined) {
          bySeverity[severity]++;
        }
      }

      return { total, unacknowledged, byCategory, bySeverity };
    } catch (error) {
      logger.error("AdminAlerts", "Failed to get alert stats", error);
      return {
        total: 0,
        unacknowledged: 0,
        byCategory: { account: 0, subscription: 0, system: 0, security: 0, performance: 0, volume: 0 },
        bySeverity: { info: 0, warning: 0, critical: 0 },
      };
    }
  }

  /**
   * Check thresholds and generate alerts
   */
  async checkThresholds(): Promise<void> {
    const startTime = Date.now();

    try {
      // Get today's stats
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Daily new accounts
      const newAccounts = await db.profile.count({
        where: { createdAt: { gte: today } },
      });
      await this.checkAndAlert("daily_new_accounts", newAccounts);

      // Daily reminders
      const remindersSent = await db.reminder.count({
        where: { createdAt: { gte: today }, status: "sent" },
      });
      await this.checkAndAlert("daily_reminders_sent", remindersSent);

      // Daily cancellations
      const cancellations = await db.profile.count({
        where: {
          subscriptionStatus: "canceled",
          updatedAt: { gte: today },
        },
      });
      await this.checkAndAlert("daily_cancellations", cancellations);

      logger.info("AdminAlerts", "Thresholds checked", {
        duration: Date.now() - startTime,
      });
    } catch (error) {
      logger.error("AdminAlerts", "Failed to check thresholds", error);
    }
  }

  // =====================================================
  // PRIVATE HELPERS
  // =====================================================

  private async getAdminId(): Promise<string> {
    const admin = await db.profile.findFirst({
      where: { role: "admin" },
    });
    return admin?.id || "system";
  }

  private async notifyAdmins(alert: AdminAlert): Promise<void> {
    try {
      const admins = await db.profile.findMany({
        where: { role: "admin" },
      });

      for (const admin of admins) {
        if (admin.email) {
          await sendEmail({
            to: admin.email,
            subject: `[RelancePro Admin] ${alert.title}`,
            html: this.generateAlertEmail(alert),
          });
        }
      }
    } catch (error) {
      logger.error("AdminAlerts", "Failed to notify admins", error);
    }
  }

  private generateAlertEmail(alert: AdminAlert): string {
    const severityColors = {
      info: "#3b82f6",
      warning: "#f59e0b",
      critical: "#ef4444",
    };

    return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { padding: 20px; border-radius: 8px 8px 0 0; color: white; text-align: center; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
    .badge { display: inline-block; padding: 5px 15px; border-radius: 20px; font-size: 12px; text-transform: uppercase; }
    .metadata { background: white; padding: 15px; border-radius: 8px; font-family: monospace; font-size: 12px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header" style="background-color: ${severityColors[alert.severity]};">
      <h1>🚨 Alerte Admin</h1>
      <span class="badge" style="background: rgba(255,255,255,0.2);">${alert.category.toUpperCase()}</span>
    </div>
    <div class="content">
      <h2>${alert.title}</h2>
      <p>${alert.message}</p>
      ${alert.metadata ? `
        <div class="metadata">
          <pre>${JSON.stringify(alert.metadata, null, 2)}</pre>
        </div>
      ` : ""}
      <p style="margin-top: 20px; font-size: 12px; color: #666;">
        Créé le ${new Date(alert.createdAt).toLocaleString("fr-FR")}
      </p>
    </div>
  </div>
</body>
</html>
    `;
  }

  private severityToNotificationType(severity: AlertSeverity): string {
    const mapping: Record<AlertSeverity, string> = {
      info: "info",
      warning: "warning",
      critical: "error",
    };
    return mapping[severity] || "info";
  }

  private notificationTypeToSeverity(type: string): AlertSeverity {
    const mapping: Record<string, AlertSeverity> = {
      info: "info",
      warning: "warning",
      error: "critical",
      success: "info",
    };
    return mapping[type] || "info";
  }

  private extractCategory(title: string): AlertCategory {
    const categoryKeywords: Record<AlertCategory, string[]> = {
      account: ["compte", "account", "inscription", "nouveau"],
      subscription: ["abonnement", "subscription", "paiement", "payment", "annulation"],
      system: ["système", "system", "erreur", "error"],
      security: ["sécurité", "security", "connexion", "login", "accès"],
      performance: ["performance", "lent", "timeout"],
      volume: ["volume", "relances", "rappels", "emails"],
    };

    const lowerTitle = title.toLowerCase();
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some((kw) => lowerTitle.includes(kw))) {
        return category as AlertCategory;
      }
    }
    return "system";
  }

  private async checkAndAlert(metric: string, value: number): Promise<void> {
    for (const threshold of ALERT_THRESHOLDS) {
      if (threshold.metric !== metric) continue;

      const shouldAlert = 
        (threshold.comparison === "gt" && value > threshold.threshold) ||
        (threshold.comparison === "lt" && value < threshold.threshold) ||
        (threshold.comparison === "eq" && value === threshold.threshold);

      if (shouldAlert) {
        await this.createAlert({
          category: threshold.category,
          severity: threshold.severity,
          title: `Seuil dépassé: ${metric}`,
          message: `${metric} = ${value} (seuil: ${threshold.threshold})`,
          metadata: { metric, value, threshold: threshold.threshold },
        });
      }
    }
  }
}

// Export singleton instance
export const adminAlertsService = new AdminAlertsService();
export default adminAlertsService;
