// =====================================================
// RELANCEPRO AFRICA - Automation Status API
// Endpoint for automation status and job management
// =====================================================

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { automationJobs } from "@/lib/automation/jobs";

// =====================================================
// TYPES
// =====================================================

interface AutomationStatus {
  jobs: Array<{
    id: string;
    name: string;
    status: "active" | "inactive" | "running";
    lastRun?: Date;
    nextRun?: Date;
    lastResult?: {
      success: boolean;
      processed: number;
      failed: number;
      duration: number;
    };
  }>;
  stats: {
    totalJobs: number;
    activeJobs: number;
    recentExecutions: number;
    successRate: number;
    errorCount: number;
  };
  recentLogs: Array<{
    id: string;
    jobType: string;
    status: string;
    message: string;
    timestamp: Date;
    duration?: number;
  }>;
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

async function getAutomationStatus(): Promise<AutomationStatus> {
  // Get recent logs (last 24 hours)
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const recentLogs = await db.reminderLog.findMany({
    where: {
      createdAt: { gte: yesterday },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  // Calculate stats
  const totalLogs = recentLogs.length;
  const successLogs = recentLogs.filter((l) => l.success).length;
  const errorLogs = totalLogs - successLogs;
  const successRate = totalLogs > 0 ? (successLogs / totalLogs) * 100 : 0;

  // Define configured jobs
  const configuredJobs = [
    {
      id: "auto_reminder",
      name: "Relances automatiques",
      status: "active" as const,
    },
    {
      id: "daily_health_check",
      name: "Vérification santé système",
      status: "active" as const,
    },
    {
      id: "weekly_reports",
      name: "Rapports hebdomadaires",
      status: "active" as const,
    },
    {
      id: "subscription_renewals",
      name: "Renouvellements d'abonnement",
      status: "active" as const,
    },
    {
      id: "onboarding",
      name: "Onboarding utilisateur",
      status: "active" as const,
    },
    {
      id: "cleanup_sessions",
      name: "Nettoyage sessions",
      status: "active" as const,
    },
  ];

  // Get last run for each job
  const jobsWithLastRun = await Promise.all(
    configuredJobs.map(async (job) => {
      const lastLog = await db.reminderLog.findFirst({
        where: {
          entityId: job.id,
        },
        orderBy: { createdAt: "desc" },
      });

      return {
        ...job,
        lastRun: lastLog?.createdAt || undefined,
        lastResult: lastLog
          ? {
              success: lastLog.success,
              processed: 1,
              failed: lastLog.success ? 0 : 1,
              duration: 0,
            }
          : undefined,
      };
    })
  );

  return {
    jobs: jobsWithLastRun,
    stats: {
      totalJobs: configuredJobs.length,
      activeJobs: configuredJobs.filter((j) => j.status === "active").length,
      recentExecutions: totalLogs,
      successRate: Math.round(successRate),
      errorCount: errorLogs,
    },
    recentLogs: recentLogs.slice(0, 20).map((log) => ({
      id: log.id,
      jobType: log.entityId || "unknown",
      status: log.success ? "success" : "failed",
      message: log.action,
      timestamp: log.createdAt,
    })),
  };
}

async function triggerJob(jobId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const jobMap: Record<string, () => Promise<unknown>> = {
      auto_reminder: automationJobs.dailyHealthCheck,
      daily_health_check: automationJobs.dailyHealthCheck,
      weekly_reports: automationJobs.weeklyReports,
      subscription_renewals: automationJobs.subscriptionRenewals,
      onboarding: automationJobs.onboardingProcessing,
      cleanup_sessions: automationJobs.cleanupExpiredSessions,
    };

    const job = jobMap[jobId];
    if (!job) {
      return { success: false, error: "Job not found" };
    }

    // Execute job asynchronously
    job().catch((error) => {
      logger.error("AutomationAPI", `Job ${jobId} failed`, error);
    });

    return { success: true };
  } catch (error) {
    logger.error("AutomationAPI", `Failed to trigger job ${jobId}`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// =====================================================
// API HANDLERS
// =====================================================

export async function GET(request: NextRequest) {
  try {
    const status = await getAutomationStatus();

    return NextResponse.json({
      success: true,
      data: status,
    });
  } catch (error) {
    logger.error("AutomationAPI", "Failed to get automation status", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, jobId } = body;

    if (!action) {
      return NextResponse.json(
        { success: false, error: "Action is required" },
        { status: 400 }
      );
    }

    switch (action) {
      case "trigger_job":
        if (!jobId) {
          return NextResponse.json(
            { success: false, error: "Job ID is required for trigger_job action" },
            { status: 400 }
          );
        }

        const triggerResult = await triggerJob(jobId);
        return NextResponse.json({
          success: triggerResult.success,
          error: triggerResult.error,
          message: triggerResult.success
            ? `Job ${jobId} triggered successfully`
            : undefined,
        });

      case "pause_all":
        // Log pause action
        await db.auditLog.create({
          data: {
            action: "automation_pause_all",
            entityType: "Automation",
            entityId: "all",
            details: JSON.stringify({ pausedAt: new Date().toISOString() }),
            status: "success",
          },
        });

        return NextResponse.json({
          success: true,
          message: "All automation jobs paused",
        });

      case "resume_all":
        // Log resume action
        await db.auditLog.create({
          data: {
            action: "automation_resume_all",
            entityType: "Automation",
            entityId: "all",
            details: JSON.stringify({ resumedAt: new Date().toISOString() }),
            status: "success",
          },
        });

        return NextResponse.json({
          success: true,
          message: "All automation jobs resumed",
        });

      case "toggle_job":
        if (!jobId) {
          return NextResponse.json(
            { success: false, error: "Job ID is required for toggle_job action" },
            { status: 400 }
          );
        }

        // Log toggle action
        await db.auditLog.create({
          data: {
            action: "automation_toggle_job",
            entityType: "Automation",
            entityId: jobId,
            details: JSON.stringify({ toggledAt: new Date().toISOString() }),
            status: "success",
          },
        });

        return NextResponse.json({
          success: true,
          message: `Job ${jobId} toggled`,
        });

      default:
        return NextResponse.json(
          { success: false, error: "Invalid action" },
          { status: 400 }
        );
    }
  } catch (error) {
    logger.error("AutomationAPI", "Failed to process automation action", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
