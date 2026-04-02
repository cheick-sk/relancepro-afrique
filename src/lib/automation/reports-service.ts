// =====================================================
// RELANCEPRO AFRICA - Reports Service
// Automated reporting and analytics generation
// =====================================================

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { sendEmail } from "@/lib/services/email";
import { exportToExcel } from "@/lib/services/export";

// =====================================================
// TYPES
// =====================================================

export interface WeeklyReportData {
  userId: string;
  period: {
    start: Date;
    end: Date;
  };
  summary: {
    totalDebts: number;
    totalAmount: number;
    collectedAmount: number;
    pendingAmount: number;
    newDebts: number;
    newClients: number;
    remindersSent: number;
    paymentsReceived: number;
  };
  topDebtors: Array<{
    name: string;
    amount: number;
    daysOverdue: number;
  }>;
  upcomingDueDates: Array<{
    clientName: string;
    amount: number;
    dueDate: Date;
    reference?: string;
  }>;
  collectionRate: number;
  trends: {
    collectionRateChange: number;
    amountChange: number;
    remindersChange: number;
  };
}

export interface MonthlyReportData extends WeeklyReportData {
  kpis: {
    averageCollectionTime: number;
    reminderSuccessRate: number;
    clientRetentionRate: number;
    debtRecoveryRate: number;
  };
  chartData: {
    dailyCollections: Array<{ date: string; amount: number }>;
    reminderEffectiveness: Array<{ type: string; rate: number }>;
    clientRiskDistribution: Array<{ level: string; count: number }>;
  };
  recommendations: string[];
}

export interface PerformanceAlert {
  userId: string;
  type: "low_recovery_rate" | "high_overdue_rate" | "low_reminder_response" | "subscription_risk";
  severity: "warning" | "critical";
  message: string;
  data: Record<string, unknown>;
}

export interface ReportResult {
  success: boolean;
  reportId?: string;
  emailed?: boolean;
  exported?: boolean;
  error?: string;
}

// =====================================================
// REPORTS SERVICE
// =====================================================

class ReportsService {
  // Thresholds for alerts
  private readonly ALERT_THRESHOLDS = {
    lowRecoveryRate: 50, // Alert if recovery rate < 50%
    highOverdueRate: 30, // Alert if > 30% of debts are overdue
    lowReminderResponse: 20, // Alert if response rate < 20%
  };

  /**
   * Generate and send weekly report for a user
   */
  async generateWeeklyReport(userId: string): Promise<ReportResult> {
    const startTime = Date.now();
    
    try {
      const user = await db.profile.findUnique({
        where: { id: userId },
        include: {
          settings: true,
          debts: {
            include: { client: true },
          },
          clients: true,
          reminders: {
            where: {
              createdAt: {
                gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
              },
            },
          },
          invoices: {
            where: {
              createdAt: {
                gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
              },
            },
          },
        },
      });

      if (!user) {
        return { success: false, error: "User not found" };
      }

      // Calculate report period
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      // Gather data
      const data = await this.collectWeeklyData(user, startDate, endDate);

      // Generate HTML report
      const htmlReport = this.generateWeeklyReportHTML(data);

      // Send email if enabled
      let emailed = false;
      if (user.settings?.emailNotificationsEnabled && user.email) {
        const emailResult = await sendEmail({
          to: user.email,
          subject: `RelancePro Africa - Rapport Hebdomadaire (${this.formatDate(startDate)} - ${this.formatDate(endDate)})`,
          html: htmlReport,
        });
        emailed = emailResult.success;
      }

      // Check for performance alerts
      await this.checkPerformanceAlerts(userId, data);

      logger.info("ReportsService", "Weekly report generated", {
        userId,
        duration: Date.now() - startTime,
        emailed,
      });

      return {
        success: true,
        emailed,
      };
    } catch (error) {
      logger.error("ReportsService", "Failed to generate weekly report", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Generate and send monthly report for a user
   */
  async generateMonthlyReport(userId: string): Promise<ReportResult> {
    const startTime = Date.now();
    
    try {
      const user = await db.profile.findUnique({
        where: { id: userId },
        include: {
          settings: true,
          debts: {
            include: { client: true, reminders: true },
          },
          clients: true,
          reminders: {
            where: {
              createdAt: {
                gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
              },
            },
          },
          payments: {
            where: {
              createdAt: {
                gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
              },
            },
          },
        },
      });

      if (!user) {
        return { success: false, error: "User not found" };
      }

      // Calculate report period
      const endDate = new Date();
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);

      // Gather data
      const weeklyData = await this.collectWeeklyData(user, startDate, endDate);
      
      // Collect additional monthly data
      const monthlyData: MonthlyReportData = {
        ...weeklyData,
        kpis: await this.calculateKPIs(user, startDate, endDate),
        chartData: await this.collectChartData(user, startDate, endDate),
        recommendations: await this.generateRecommendations(user, weeklyData),
      };

      // Generate HTML report
      const htmlReport = this.generateMonthlyReportHTML(monthlyData);

      // Send email if enabled
      let emailed = false;
      if (user.settings?.emailNotificationsEnabled && user.email) {
        const emailResult = await sendEmail({
          to: user.email,
          subject: `RelancePro Africa - Rapport Mensuel (${this.formatMonth(startDate)} ${startDate.getFullYear()})`,
          html: htmlReport,
        });
        emailed = emailResult.success;
      }

      logger.info("ReportsService", "Monthly report generated", {
        userId,
        duration: Date.now() - startTime,
        emailed,
      });

      return {
        success: true,
        emailed,
      };
    } catch (error) {
      logger.error("ReportsService", "Failed to generate monthly report", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Check performance and generate alerts
   */
  async checkPerformanceAlerts(userId: string, data: WeeklyReportData): Promise<PerformanceAlert[]> {
    const alerts: PerformanceAlert[] = [];

    // Check collection rate
    if (data.collectionRate < this.ALERT_THRESHOLDS.lowRecoveryRate) {
      const alert: PerformanceAlert = {
        userId,
        type: "low_recovery_rate",
        severity: data.collectionRate < 30 ? "critical" : "warning",
        message: `Votre taux de recouvrement est de ${data.collectionRate.toFixed(1)}%, ce qui est inférieur au seuil recommandé de ${this.ALERT_THRESHOLDS.lowRecoveryRate}%.`,
        data: {
          currentRate: data.collectionRate,
          threshold: this.ALERT_THRESHOLDS.lowRecoveryRate,
        },
      };
      alerts.push(alert);
    }

    // Check overdue rate
    const overdueRate = (data.summary.totalDebts > 0) 
      ? (data.topDebtors.length / data.summary.totalDebts) * 100 
      : 0;
    if (overdueRate > this.ALERT_THRESHOLDS.highOverdueRate) {
      const alert: PerformanceAlert = {
        userId,
        type: "high_overdue_rate",
        severity: overdueRate > 50 ? "critical" : "warning",
        message: `${overdueRate.toFixed(1)}% de vos créances sont en retard. Considérez intensifier vos relances.`,
        data: {
          overdueRate,
          threshold: this.ALERT_THRESHOLDS.highOverdueRate,
        },
      };
      alerts.push(alert);
    }

    // Store alerts in database for dashboard display
    if (alerts.length > 0) {
      await this.storeAlerts(alerts);
    }

    return alerts;
  }

  /**
   * Export report to Excel
   */
  async exportReportToExcel(userId: string, reportType: "weekly" | "monthly"): Promise<{
    success: boolean;
    url?: string;
    error?: string;
  }> {
    try {
      const user = await db.profile.findUnique({
        where: { id: userId },
        include: {
          debts: {
            include: { client: true },
          },
          clients: true,
        },
      });

      if (!user) {
        return { success: false, error: "User not found" };
      }

      // Prepare data for export
      const exportData = user.debts.map((debt) => ({
        Client: debt.client.name,
        Référence: debt.reference || "N/A",
        Montant: debt.amount,
        Devise: debt.currency,
        "Montant Payé": debt.paidAmount,
        Solde: debt.amount - debt.paidAmount,
        Statut: debt.status,
        "Date d'échéance": debt.dueDate,
        "Jours de retard": Math.max(0, Math.floor((Date.now() - new Date(debt.dueDate).getTime()) / (1000 * 60 * 60 * 24))),
      }));

      const result = await exportToExcel({
        data: exportData,
        filename: `relancepro-rapport-${reportType}-${new Date().toISOString().split("T")[0]}`,
        sheetName: "Créances",
      });

      return { success: true, url: result.url };
    } catch (error) {
      logger.error("ReportsService", "Failed to export report", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Generate reports for all active users
   */
  async generateBulkReports(
    reportType: "weekly" | "monthly"
  ): Promise<{
    total: number;
    successful: number;
    failed: number;
  }> {
    const startTime = Date.now();
    
    try {
      const users = await db.profile.findMany({
        where: {
          subscriptionStatus: { in: ["active", "demo"] },
        },
      });

      let successful = 0;
      let failed = 0;

      for (const user of users) {
        const result = reportType === "weekly"
          ? await this.generateWeeklyReport(user.id)
          : await this.generateMonthlyReport(user.id);

        if (result.success) {
          successful++;
        } else {
          failed++;
        }
      }

      logger.info("ReportsService", `Bulk ${reportType} reports completed`, {
        total: users.length,
        successful,
        failed,
        duration: Date.now() - startTime,
      });

      return { total: users.length, successful, failed };
    } catch (error) {
      logger.error("ReportsService", "Bulk report generation failed", error);
      return { total: 0, successful: 0, failed: 0 };
    }
  }

  // =====================================================
  // PRIVATE HELPERS
  // =====================================================

  private async collectWeeklyData(
    user: {
      id: string;
      debts: Array<{
        id: string;
        amount: number;
        currency: string;
        status: string;
        dueDate: Date;
        paidAmount: number;
        reference: string | null;
        client: { name: string };
      }>;
      clients: Array<{ id: string }>;
      reminders: Array<{ id: string; status: string }>;
    },
    startDate: Date,
    endDate: Date
  ): Promise<WeeklyReportData> {
    const now = new Date();
    
    // Calculate summary
    const totalDebts = user.debts.length;
    const totalAmount = user.debts.reduce((sum, d) => sum + d.amount, 0);
    const collectedAmount = user.debts
      .filter((d) => d.status === "paid")
      .reduce((sum, d) => sum + d.amount, 0);
    const pendingAmount = user.debts
      .filter((d) => d.status === "pending" || d.status === "partial")
      .reduce((sum, d) => sum + (d.amount - d.paidAmount), 0);

    // Top debtors (overdue)
    const topDebtors = user.debts
      .filter((d) => d.status === "pending" || d.status === "partial")
      .map((d) => ({
        name: d.client.name,
        amount: d.amount - d.paidAmount,
        daysOverdue: Math.max(0, Math.floor((now.getTime() - new Date(d.dueDate).getTime()) / (1000 * 60 * 60 * 24))),
      }))
      .filter((d) => d.daysOverdue > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    // Upcoming due dates
    const upcomingDueDates = user.debts
      .filter((d) => d.status === "pending")
      .filter((d) => new Date(d.dueDate) > now)
      .map((d) => ({
        clientName: d.client.name,
        amount: d.amount - d.paidAmount,
        dueDate: d.dueDate,
        reference: d.reference || undefined,
      }))
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
      .slice(0, 5);

    // Collection rate
    const collectionRate = totalAmount > 0 ? (collectedAmount / totalAmount) * 100 : 0;

    // Trends (simplified - would compare with previous period in production)
    const trends = {
      collectionRateChange: 0,
      amountChange: 0,
      remindersChange: 0,
    };

    return {
      userId: user.id,
      period: { start: startDate, end: endDate },
      summary: {
        totalDebts,
        totalAmount,
        collectedAmount,
        pendingAmount,
        newDebts: 0, // Would calculate from createdAt in period
        newClients: user.clients.length,
        remindersSent: user.reminders.length,
        paymentsReceived: user.reminders.filter((r) => r.status === "delivered").length,
      },
      topDebtors,
      upcomingDueDates,
      collectionRate,
      trends,
    };
  }

  private async calculateKPIs(
    user: {
      id: string;
      debts: Array<{
        amount: number;
        paidAmount: number;
        dueDate: Date;
        status: string;
        reminders: Array<{ status: string; responseReceived: boolean }>;
      }>;
    },
    _startDate: Date,
    _endDate: Date
  ): Promise<MonthlyReportData["kpis"]> {
    // Average collection time (simplified)
    const paidDebts = user.debts.filter((d) => d.status === "paid");
    const avgCollectionTime = paidDebts.length > 0
      ? paidDebts.reduce((sum, d) => sum + Math.floor((Date.now() - new Date(d.dueDate).getTime()) / (1000 * 60 * 60 * 24)), 0) / paidDebts.length
      : 0;

    // Reminder success rate
    const allReminders = user.debts.flatMap((d) => d.reminders);
    const reminderSuccessRate = allReminders.length > 0
      ? (allReminders.filter((r) => r.responseReceived).length / allReminders.length) * 100
      : 0;

    // Debt recovery rate
    const totalDebt = user.debts.reduce((sum, d) => sum + d.amount, 0);
    const recoveredDebt = user.debts.reduce((sum, d) => sum + d.paidAmount, 0);
    const debtRecoveryRate = totalDebt > 0 ? (recoveredDebt / totalDebt) * 100 : 0;

    return {
      averageCollectionTime: avgCollectionTime,
      reminderSuccessRate,
      clientRetentionRate: 95, // Simplified
      debtRecoveryRate,
    };
  }

  private async collectChartData(
    _user: unknown,
    _startDate: Date,
    _endDate: Date
  ): Promise<MonthlyReportData["chartData"]> {
    // Simplified - would query actual data in production
    return {
      dailyCollections: [],
      reminderEffectiveness: [
        { type: "email", rate: 35 },
        { type: "whatsapp", rate: 45 },
        { type: "sms", rate: 25 },
      ],
      clientRiskDistribution: [
        { level: "low", count: 10 },
        { level: "medium", count: 5 },
        { level: "high", count: 2 },
      ],
    };
  }

  private async generateRecommendations(
    _user: unknown,
    data: WeeklyReportData
  ): Promise<string[]> {
    const recommendations: string[] = [];

    if (data.collectionRate < 50) {
      recommendations.push("Considérez intensifier vos relances pour améliorer votre taux de recouvrement.");
    }

    if (data.topDebtors.length > 3) {
      recommendations.push("Plusieurs créances importantes sont en retard. Envisagez des appels téléphoniques ou des visites.");
    }

    if (data.summary.remindersSent === 0) {
      recommendations.push("Aucune relance envoyée cette semaine. Activez les relances automatiques pour améliorer le recouvrement.");
    }

    recommendations.push("Passez en revue vos clients à haut risque et ajustez leurs conditions de crédit.");

    return recommendations;
  }

  private generateWeeklyReportHTML(data: WeeklyReportData): string {
    return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Rapport Hebdomadaire - RelancePro Africa</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #f97316, #f59e0b); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9f9f9; padding: 30px; }
    .stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 20px 0; }
    .stat-card { background: white; padding: 20px; border-radius: 8px; text-align: center; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .stat-value { font-size: 28px; font-weight: bold; color: #f97316; }
    .stat-label { font-size: 14px; color: #666; margin-top: 5px; }
    .section { margin: 30px 0; }
    .section-title { font-size: 18px; color: #374151; margin-bottom: 15px; border-bottom: 2px solid #f97316; padding-bottom: 5px; }
    .table { width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; }
    .table th, .table td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    .table th { background: #f3f4f6; font-weight: 600; }
    .rate-circle { width: 120px; height: 120px; border-radius: 50%; background: conic-gradient(#f97316 ${data.collectionRate}%, #e5e7eb 0); display: flex; align-items: center; justify-content: center; margin: 0 auto; }
    .rate-value { background: white; width: 90px; height: 90px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: bold; }
    .footer { text-align: center; padding: 30px; font-size: 12px; color: #666; background: #f3f4f6; border-radius: 0 0 8px 8px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🦁 RelancePro Africa</h1>
      <p>Rapport Hebdomadaire</p>
      <p style="font-size: 14px; margin-top: 10px;">${this.formatDate(data.period.start)} - ${this.formatDate(data.period.end)}</p>
    </div>
    
    <div class="content">
      <div class="section">
        <h2 class="section-title">Résumé de la Semaine</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">${data.summary.totalDebts}</div>
            <div class="stat-label">Créances actives</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${this.formatAmount(data.summary.pendingAmount, "GNF")}</div>
            <div class="stat-label">Montant en attente</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${data.summary.remindersSent}</div>
            <div class="stat-label">Relances envoyées</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${data.summary.paymentsReceived}</div>
            <div class="stat-label">Paiements reçus</div>
          </div>
        </div>
      </div>

      <div class="section" style="text-align: center;">
        <h2 class="section-title">Taux de Recouvrement</h2>
        <div class="rate-circle">
          <div class="rate-value">${data.collectionRate.toFixed(0)}%</div>
        </div>
      </div>

      ${data.topDebtors.length > 0 ? `
      <div class="section">
        <h2 class="section-title">Top Débiteurs en Retard</h2>
        <table class="table">
          <thead>
            <tr>
              <th>Client</th>
              <th>Montant</th>
              <th>Jours de retard</th>
            </tr>
          </thead>
          <tbody>
            ${data.topDebtors.map((d) => `
              <tr>
                <td>${d.name}</td>
                <td>${this.formatAmount(d.amount, "GNF")}</td>
                <td>${d.daysOverdue} jours</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      ` : ""}

      ${data.upcomingDueDates.length > 0 ? `
      <div class="section">
        <h2 class="section-title">Prochaines Échéances</h2>
        <table class="table">
          <thead>
            <tr>
              <th>Client</th>
              <th>Montant</th>
              <th>Échéance</th>
            </tr>
          </thead>
          <tbody>
            ${data.upcomingDueDates.map((d) => `
              <tr>
                <td>${d.clientName}</td>
                <td>${this.formatAmount(d.amount, "GNF")}</td>
                <td>${this.formatDate(d.dueDate)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      ` : ""}
    </div>

    <div class="footer">
      <p>© ${new Date().getFullYear()} RelancePro Africa. Tous droits réservés.</p>
      <p>Connectez-vous à votre tableau de bord pour plus de détails.</p>
    </div>
  </div>
</body>
</html>
    `;
  }

  private generateMonthlyReportHTML(data: MonthlyReportData): string {
    return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Rapport Mensuel - RelancePro Africa</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 700px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #f97316, #f59e0b); color: white; padding: 40px; text-align: center; }
    .content { background: #f9f9f9; padding: 30px; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin: 20px 0; }
    .stat-card { background: white; padding: 20px; border-radius: 8px; text-align: center; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .stat-value { font-size: 24px; font-weight: bold; color: #f97316; }
    .stat-label { font-size: 12px; color: #666; margin-top: 5px; }
    .section { margin: 30px 0; }
    .section-title { font-size: 18px; color: #374151; margin-bottom: 15px; border-bottom: 2px solid #f97316; padding-bottom: 5px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
    .kpi-card { background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #f97316; }
    .recommendations { background: #fff7ed; padding: 20px; border-radius: 8px; border: 1px solid #fed7aa; }
    .recommendations ul { margin: 10px 0; padding-left: 20px; }
    .recommendations li { margin: 10px 0; }
    .footer { text-align: center; padding: 30px; font-size: 12px; color: #666; background: #f3f4f6; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🦁 RelancePro Africa</h1>
      <p style="font-size: 20px;">Rapport Mensuel</p>
      <p style="font-size: 14px; margin-top: 10px;">${this.formatMonth(data.period.start)} ${data.period.start.getFullYear()}</p>
    </div>
    
    <div class="content">
      <div class="section">
        <h2 class="section-title">Vue d'Ensemble</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-value">${data.summary.totalDebts}</div>
            <div class="stat-label">Créances totales</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${this.formatAmount(data.summary.totalAmount, "GNF")}</div>
            <div class="stat-label">Montant total</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${this.formatAmount(data.summary.collectedAmount, "GNF")}</div>
            <div class="stat-label">Montant recouvré</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">${data.collectionRate.toFixed(0)}%</div>
            <div class="stat-label">Taux de recouvrement</div>
          </div>
        </div>
      </div>

      <div class="section">
        <h2 class="section-title">Indicateurs Clés de Performance</h2>
        <div class="kpi-grid">
          <div class="kpi-card">
            <strong>Temps moyen de recouvrement</strong>
            <p style="font-size: 24px; color: #f97316; margin: 10px 0;">${data.kpis.averageCollectionTime.toFixed(0)} jours</p>
          </div>
          <div class="kpi-card">
            <strong>Taux de succès des relances</strong>
            <p style="font-size: 24px; color: #f97316; margin: 10px 0;">${data.kpis.reminderSuccessRate.toFixed(0)}%</p>
          </div>
          <div class="kpi-card">
            <strong>Taux de recouvrement</strong>
            <p style="font-size: 24px; color: #f97316; margin: 10px 0;">${data.kpis.debtRecoveryRate.toFixed(0)}%</p>
          </div>
          <div class="kpi-card">
            <strong>Rétention client</strong>
            <p style="font-size: 24px; color: #f97316; margin: 10px 0;">${data.kpis.clientRetentionRate.toFixed(0)}%</p>
          </div>
        </div>
      </div>

      <div class="section">
        <h2 class="section-title">Recommandations</h2>
        <div class="recommendations">
          <ul>
            ${data.recommendations.map((r) => `<li>${r}</li>`).join("")}
          </ul>
        </div>
      </div>
    </div>

    <div class="footer">
      <p>© ${new Date().getFullYear()} RelancePro Africa. Tous droits réservés.</p>
    </div>
  </div>
</body>
</html>
    `;
  }

  private async storeAlerts(alerts: PerformanceAlert[]): Promise<void> {
    for (const alert of alerts) {
      try {
        await db.notification.create({
          data: {
            profileId: alert.userId,
            type: alert.severity === "critical" ? "error" : "warning",
            title: `Alerte Performance: ${alert.type.replace(/_/g, " ")}`,
            message: alert.message,
            metadata: JSON.stringify(alert.data),
          },
        });
      } catch (error) {
        logger.error("ReportsService", "Failed to store alert", error);
      }
    }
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

  private formatMonth(date: Date): string {
    return new Intl.DateTimeFormat("fr-FR", {
      month: "long",
    }).format(new Date(date));
  }
}

// Export singleton instance
export const reportsService = new ReportsService();
export default reportsService;
