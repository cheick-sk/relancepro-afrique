// =====================================================
// RELANCEPRO AFRICA - Automation Jobs
// Additional cron jobs for automation features
// =====================================================

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import type { JobResult, BatchJobResult } from "@/lib/cron/types";
import { billingService } from "@/lib/automation/billing-service";
import { onboardingService } from "@/lib/automation/onboarding";
import { adminAlertsService } from "@/lib/automation/alerts";
import { reportsService } from "@/lib/automation/reports-service";

// =====================================================
// DAILY HEALTH CHECK JOB
// =====================================================

/**
 * Daily system health check
 * Monitors system metrics and creates alerts if issues detected
 */
export async function dailyHealthCheckJob(): Promise<BatchJobResult> {
  const startTime = Date.now();
  const results: JobResult[] = [];
  let successful = 0;
  let failed = 0;
  let skipped = 0;

  logger.cron('AutomationJobs', 'Starting daily health check');

  try {
    // Check database connection
    const dbStart = Date.now();
    try {
      await db.$queryRaw`SELECT 1`;
      const dbLatency = Date.now() - dbStart;
      
      results.push({
        success: true,
        jobId: "health_check_db",
        jobType: "health_check",
        status: "completed",
        processed: 1,
        succeeded: 1,
        details: { component: "database", latencyMs: dbLatency },
        duration: Date.now() - dbStart,
        timestamp: new Date().toISOString(),
      });
      successful++;
      
      // Alert if latency is high
      if (dbLatency > 1000) {
        await adminAlertsService.alertPerformanceIssue({
          metric: "database_latency",
          value: dbLatency,
          threshold: 1000,
        });
      }
    } catch (error) {
      results.push({
        success: false,
        jobId: "health_check_db",
        jobType: "health_check",
        status: "failed",
        error: error instanceof Error ? error.message : "Database connection failed",
        processed: 1,
        duration: Date.now() - dbStart,
        timestamp: new Date().toISOString(),
      });
      failed++;
      
      await adminAlertsService.alertSystemError({
        error: "Database connection failed",
        context: "health_check",
      });
    }

    // Check pending reminders queue
    const pendingReminders = await db.reminderQueue.count({
      where: { status: "pending" },
    });

    results.push({
      success: true,
      jobId: "health_check_queue",
      jobType: "health_check",
      status: "completed",
      processed: 1,
      succeeded: 1,
      details: { pendingReminders },
      duration: 0,
      timestamp: new Date().toISOString(),
    });
    successful++;

    // Check failed reminders in last 24h
    const failedReminders = await db.reminder.count({
      where: {
        status: "failed",
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    });

    if (failedReminders > 10) {
      await adminAlertsService.alertPerformanceIssue({
        metric: "failed_reminders_24h",
        value: failedReminders,
        threshold: 10,
      });
    }

    // Check active sessions
    const activeSessions = await db.session.count({
      where: {
        expiresAt: { gt: new Date() },
        isRevoked: false,
      },
    });

    // Check active subscriptions
    const activeSubscriptions = await db.profile.count({
      where: { subscriptionStatus: "active" },
    });

    // Store health metrics
    await db.auditLog.create({
      data: {
        action: "health_check",
        entityType: "System",
        entityId: "daily",
        details: JSON.stringify({
          pendingReminders,
          failedReminders,
          activeSessions,
          activeSubscriptions,
          timestamp: new Date().toISOString(),
        }),
        status: "success",
      },
    });

    const duration = Date.now() - startTime;

    logger.cron('AutomationJobs', `Health check completed: ${successful} passed, ${failed} failed in ${duration}ms`);

    return {
      totalProcessed: results.length,
      successful,
      failed,
      skipped,
      results,
      duration,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('AutomationJobs', 'Critical error in health check', error);
    
    return {
      totalProcessed: results.length,
      successful,
      failed: failed + 1,
      skipped,
      results: [...results, {
        success: false,
        jobId: "health_check_critical",
        jobType: "health_check",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        processed: 1,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }],
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

// =====================================================
// WEEKLY REPORTS JOB
// =====================================================

/**
 * Send weekly reports to all active users
 */
export async function weeklyReportsJob(): Promise<BatchJobResult> {
  const startTime = Date.now();
  
  logger.cron('AutomationJobs', 'Starting weekly reports job');

  try {
    const result = await reportsService.generateBulkReports("weekly");

    const duration = Date.now() - startTime;

    logger.cron('AutomationJobs', `Weekly reports completed: ${result.successful} sent, ${result.failed} failed in ${duration}ms`);

    return {
      totalProcessed: result.total,
      successful: result.successful,
      failed: result.failed,
      skipped: 0,
      results: [],
      duration,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('AutomationJobs', 'Critical error in weekly reports', error);
    
    return {
      totalProcessed: 0,
      successful: 0,
      failed: 1,
      skipped: 0,
      results: [{
        success: false,
        jobId: "weekly_reports_job",
        jobType: "weekly_reports",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        processed: 0,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }],
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

// =====================================================
// MONTHLY REPORTS JOB
// =====================================================

/**
 * Send monthly reports to all active users
 */
export async function monthlyReportsJob(): Promise<BatchJobResult> {
  const startTime = Date.now();
  
  logger.cron('AutomationJobs', 'Starting monthly reports job');

  try {
    const result = await reportsService.generateBulkReports("monthly");

    const duration = Date.now() - startTime;

    logger.cron('AutomationJobs', `Monthly reports completed: ${result.successful} sent, ${result.failed} failed in ${duration}ms`);

    return {
      totalProcessed: result.total,
      successful: result.successful,
      failed: result.failed,
      skipped: 0,
      results: [],
      duration,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('AutomationJobs', 'Critical error in monthly reports', error);
    
    return {
      totalProcessed: 0,
      successful: 0,
      failed: 1,
      skipped: 0,
      results: [{
        success: false,
        jobId: "monthly_reports_job",
        jobType: "monthly_reports",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        processed: 0,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }],
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

// =====================================================
// SUBSCRIPTION RENEWALS JOB
// =====================================================

/**
 * Process subscription renewals
 */
export async function subscriptionRenewalsJob(): Promise<BatchJobResult> {
  const startTime = Date.now();
  
  logger.cron('AutomationJobs', 'Starting subscription renewals job');

  try {
    // Check expiring subscriptions
    const expiringResult = await billingService.checkExpiringSubscriptions();
    
    // Process failed payments
    const failedResult = await billingService.processFailedPayments();

    const totalProcessed = expiringResult.total + failedResult.total;
    const successful = expiringResult.renewed + failedResult.succeeded;
    const failed = expiringResult.failed + failedResult.suspended;

    const duration = Date.now() - startTime;

    logger.cron('AutomationJobs', `Subscription renewals completed: ${successful} renewed, ${failed} failed in ${duration}ms`);

    return {
      totalProcessed,
      successful,
      failed,
      skipped: 0,
      results: [],
      duration,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('AutomationJobs', 'Critical error in subscription renewals', error);
    
    return {
      totalProcessed: 0,
      successful: 0,
      failed: 1,
      skipped: 0,
      results: [{
        success: false,
        jobId: "subscription_renewals_job",
        jobType: "subscription_renewals",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        processed: 0,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }],
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

// =====================================================
// CLEANUP EXPIRED SESSIONS JOB
// =====================================================

/**
 * Clean up expired sessions
 */
export async function cleanupExpiredSessionsJob(): Promise<BatchJobResult> {
  const startTime = Date.now();
  const results: JobResult[] = [];
  let successful = 0;
  let failed = 0;

  logger.cron('AutomationJobs', 'Starting expired sessions cleanup');

  try {
    // Delete expired sessions
    const expiredSessions = await db.session.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          { isRevoked: true, revokedAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
        ],
      },
    });

    successful++;

    results.push({
      success: true,
      jobId: "cleanup_sessions",
      jobType: "cleanup_sessions",
      status: "completed",
      processed: expiredSessions.count,
      succeeded: expiredSessions.count,
      details: { sessionsDeleted: expiredSessions.count },
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    });

    // Also cleanup old notifications (read and older than 30 days)
    const oldNotifications = await db.notification.deleteMany({
      where: {
        read: true,
        readAt: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    });

    results.push({
      success: true,
      jobId: "cleanup_notifications",
      jobType: "cleanup_sessions",
      status: "completed",
      processed: oldNotifications.count,
      succeeded: oldNotifications.count,
      details: { notificationsDeleted: oldNotifications.count },
      duration: 0,
      timestamp: new Date().toISOString(),
    });

    // Cleanup expired portal tokens
    const expiredTokens = await db.portalToken.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });

    results.push({
      success: true,
      jobId: "cleanup_portal_tokens",
      jobType: "cleanup_sessions",
      status: "completed",
      processed: expiredTokens.count,
      succeeded: expiredTokens.count,
      details: { tokensDeleted: expiredTokens.count },
      duration: 0,
      timestamp: new Date().toISOString(),
    });

    const duration = Date.now() - startTime;

    logger.cron('AutomationJobs', `Session cleanup completed: ${successful} tasks, ${failed} failed in ${duration}ms`);

    return {
      totalProcessed: results.length,
      successful,
      failed,
      skipped: 0,
      results,
      duration,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('AutomationJobs', 'Critical error in session cleanup', error);
    
    return {
      totalProcessed: results.length,
      successful,
      failed: failed + 1,
      skipped: 0,
      results: [...results, {
        success: false,
        jobId: "cleanup_sessions_critical",
        jobType: "cleanup_sessions",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        processed: 0,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }],
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

// =====================================================
// ONBOARDING PROCESSING JOB
// =====================================================

/**
 * Process onboarding steps for new users
 */
export async function onboardingProcessingJob(): Promise<BatchJobResult> {
  const startTime = Date.now();
  
  logger.cron('AutomationJobs', 'Starting onboarding processing job');

  try {
    const result = await onboardingService.processOnboardingSteps();

    const duration = Date.now() - startTime;

    logger.cron('AutomationJobs', `Onboarding processing completed: ${result.successful} processed, ${result.failed} failed in ${duration}ms`);

    return {
      totalProcessed: result.total,
      successful: result.successful,
      failed: result.failed,
      skipped: 0,
      results: [],
      duration,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('AutomationJobs', 'Critical error in onboarding processing', error);
    
    return {
      totalProcessed: 0,
      successful: 0,
      failed: 1,
      skipped: 0,
      results: [{
        success: false,
        jobId: "onboarding_processing_job",
        jobType: "onboarding_processing",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        processed: 0,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }],
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

// =====================================================
// ADMIN THRESHOLD CHECK JOB
// =====================================================

/**
 * Check admin alert thresholds
 */
export async function adminThresholdCheckJob(): Promise<BatchJobResult> {
  const startTime = Date.now();
  
  logger.cron('AutomationJobs', 'Starting admin threshold check job');

  try {
    await adminAlertsService.checkThresholds();

    const duration = Date.now() - startTime;

    logger.cron('AutomationJobs', `Admin threshold check completed in ${duration}ms`);

    return {
      totalProcessed: 1,
      successful: 1,
      failed: 0,
      skipped: 0,
      results: [],
      duration,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('AutomationJobs', 'Critical error in admin threshold check', error);
    
    return {
      totalProcessed: 0,
      successful: 0,
      failed: 1,
      skipped: 0,
      results: [{
        success: false,
        jobId: "admin_threshold_check_job",
        jobType: "admin_threshold_check",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        processed: 0,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      }],
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };
  }
}

// =====================================================
// EXPORT ALL JOBS
// =====================================================

export const automationJobs = {
  dailyHealthCheck: dailyHealthCheckJob,
  weeklyReports: weeklyReportsJob,
  monthlyReports: monthlyReportsJob,
  subscriptionRenewals: subscriptionRenewalsJob,
  cleanupExpiredSessions: cleanupExpiredSessionsJob,
  onboardingProcessing: onboardingProcessingJob,
  adminThresholdCheck: adminThresholdCheckJob,
};

export default automationJobs;
