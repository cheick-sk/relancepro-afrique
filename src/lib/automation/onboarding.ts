// =====================================================
// RELANCEPRO AFRICA - Onboarding Workflow Service
// Automated user onboarding email sequence
// =====================================================

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { sendEmail, type EmailResult } from "@/lib/services/email";

// =====================================================
// TYPES
// =====================================================

export interface OnboardingStep {
  day: number;
  type: "welcome" | "tips" | "action" | "feedback";
  subject: string;
  title: string;
  content: string;
  actionUrl?: string;
  actionLabel?: string;
}

export interface OnboardingStatus {
  userId: string;
  startedAt: Date;
  currentStep: number;
  completedSteps: number[];
  skippedSteps: number[];
  completedAt?: Date;
}

export interface OnboardingResult {
  success: boolean;
  stepId?: string;
  emailSent?: boolean;
  error?: string;
}

// =====================================================
// ONBOARDING STEPS CONFIGURATION
// =====================================================

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    day: 1,
    type: "welcome",
    subject: "Bienvenue sur RelancePro Africa !",
    title: "Bienvenue sur RelancePro Africa ! 🦁",
    content: `
      <p>Bienvenue dans la famille RelancePro Africa !</p>
      <p>Vous venez de faire le premier pas vers une gestion efficace de vos créances clients. Notre plateforme est conçue pour vous aider à récupérer vos impayés plus rapidement et facilement.</p>
      <p><strong>Voici ce que vous pouvez faire dès maintenant :</strong></p>
      <ul>
        <li>✅ Complétez votre profil entreprise</li>
        <li>✅ Configurez vos préférences de notification</li>
        <li>✅ Explorez votre tableau de bord</li>
      </ul>
      <p>Nous sommes là pour vous accompagner à chaque étape.</p>
    `,
    actionUrl: "/dashboard",
    actionLabel: "Accéder à mon tableau de bord",
  },
  {
    day: 3,
    type: "tips",
    subject: "Conseil #1 : Ajoutez vos premiers clients",
    title: "Commencez par ajouter vos clients 💼",
    content: `
      <p>Bonjour !</p>
      <p>Pour tirer le meilleur parti de RelancePro Africa, commencez par ajouter vos clients. Plus vous ajoutez de clients, plus notre IA peut vous aider à optimiser vos relances.</p>
      <p><strong>Conseils pour ajouter des clients :</strong></p>
      <ul>
        <li>📌 Assurez-vous d'avoir les coordonnées complètes (email, téléphone)</li>
        <li>📌 Ajoutez des notes sur l'historique de paiement</li>
        <li>📌 Importez vos clients depuis Excel si vous en avez beaucoup</li>
      </ul>
      <p>Notre système analysera automatiquement le profil de risque de chaque client.</p>
    `,
    actionUrl: "/clients",
    actionLabel: "Ajouter un client",
  },
  {
    day: 7,
    type: "action",
    subject: "Créez votre première créance",
    title: "Il est temps de créer votre première créance ! 📋",
    content: `
      <p>Bonjour !</p>
      <p>Vous avez fait le premier pas en ajoutant des clients. Maintenant, créons votre première créance pour commencer le processus de recouvrement.</p>
      <p><strong>Pourquoi créer une créance ?</strong></p>
      <ul>
        <li>🎯 Déclenchement automatique des relances</li>
        <li>🎯 Suivi du statut de paiement en temps réel</li>
        <li>🎯 Prédiction IA du likelihood de paiement</li>
        <li>🎯 Génération automatique de messages de relance</li>
      </ul>
      <p>Une fois créée, notre système s'occupe de tout : calcul des dates d'échéance, envoi des rappels, et suivi des paiements.</p>
    `,
    actionUrl: "/debts",
    actionLabel: "Créer une créance",
  },
  {
    day: 14,
    type: "feedback",
    subject: "Comment se passe votre expérience ?",
    title: "Votre avis nous intéresse ! 🌟",
    content: `
      <p>Bonjour !</p>
      <p>Cela fait maintenant deux semaines que vous utilisez RelancePro Africa. Nous espérons que la plateforme vous aide dans votre gestion des créances.</p>
      <p><strong>Nous aimerions avoir votre retour :</strong></p>
      <ul>
        <li>✨ La plateforme répond-elle à vos attentes ?</li>
        <li>✨ Y a-t-il des fonctionnalités que vous aimeriez voir ?</li>
        <li>✨ Avez-vous rencontré des difficultés ?</li>
      </ul>
      <p>Votre feedback est précieux et nous aide à améliorer continuellement notre service. N'hésitez pas à répondre à cet email avec vos commentaires.</p>
      <p>Merci de faire partie de la communauté RelancePro Africa !</p>
    `,
    actionUrl: "/settings",
    actionLabel: "Partager mon avis",
  },
];

// =====================================================
// ONBOARDING SERVICE
// =====================================================

class OnboardingService {
  /**
   * Start onboarding for a new user
   */
  async startOnboarding(userId: string): Promise<OnboardingResult> {
    try {
      // Check if onboarding already exists
      const existing = await this.getOnboardingStatus(userId);
      if (existing) {
        return { success: true, stepId: "already_started" };
      }

      // Get user info
      const user = await db.profile.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return { success: false, error: "User not found" };
      }

      // Create onboarding record (stored as user metadata)
      const onboardingData: OnboardingStatus = {
        userId,
        startedAt: new Date(),
        currentStep: 0,
        completedSteps: [],
        skippedSteps: [],
      };

      // Store in a settings record or create a dedicated table
      await this.storeOnboardingStatus(onboardingData);

      // Send welcome email (Day 1)
      const emailSent = await this.sendOnboardingStep(userId, ONBOARDING_STEPS[0]);

      logger.info("OnboardingService", "Onboarding started", { userId, emailSent });

      return { success: true, stepId: "started", emailSent };
    } catch (error) {
      logger.error("OnboardingService", "Failed to start onboarding", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Process onboarding steps for all users
   * Called by cron job daily
   */
  async processOnboardingSteps(): Promise<{
    total: number;
    processed: number;
    successful: number;
    failed: number;
  }> {
    const startTime = Date.now();
    
    try {
      // Get all users who started onboarding in the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const users = await db.profile.findMany({
        where: {
          createdAt: { gte: thirtyDaysAgo },
          subscriptionStatus: { not: "expired" },
        },
        include: {
          settings: true,
          debts: true,
          clients: true,
        },
      });

      let processed = 0;
      let successful = 0;
      let failed = 0;

      for (const user of users) {
        const onboardingStatus = await this.getOnboardingStatus(user.id);
        
        if (!onboardingStatus) {
          // Start onboarding for new users
          await this.startOnboarding(user.id);
          processed++;
          successful++;
          continue;
        }

        // Check which step should be sent
        const daysSinceStart = Math.floor(
          (Date.now() - new Date(onboardingStatus.startedAt).getTime()) / (1000 * 60 * 60 * 24)
        );

        const nextStep = ONBOARDING_STEPS.find(
          (step) => 
            step.day <= daysSinceStart && 
            !onboardingStatus.completedSteps.includes(step.day) &&
            !onboardingStatus.skippedSteps.includes(step.day)
        );

        if (nextStep) {
          const result = await this.sendOnboardingStep(user.id, nextStep);
          
          if (result.success) {
            await this.markStepCompleted(user.id, nextStep.day);
            successful++;
          } else {
            failed++;
          }
          processed++;
        }
      }

      logger.info("OnboardingService", "Onboarding steps processed", {
        total: users.length,
        processed,
        successful,
        failed,
        duration: Date.now() - startTime,
      });

      return { total: users.length, processed, successful, failed };
    } catch (error) {
      logger.error("OnboardingService", "Failed to process onboarding steps", error);
      return { total: 0, processed: 0, successful: 0, failed: 0 };
    }
  }

  /**
   * Get onboarding status for a user
   */
  async getOnboardingStatus(userId: string): Promise<OnboardingStatus | null> {
    try {
      // Try to get from profile metadata or a dedicated table
      const user = await db.profile.findUnique({
        where: { id: userId },
        select: { 
          id: true,
          createdAt: true,
          settings: true,
        },
      });

      if (!user) return null;

      // Check if settings has onboarding data
      // For now, calculate based on user creation date
      const onboardingData = user.settings as unknown as { onboarding?: OnboardingStatus } | null;
      
      if (onboardingData?.onboarding) {
        return onboardingData.onboarding;
      }

      // Return calculated status
      const daysSinceCreation = Math.floor(
        (Date.now() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24)
      );

      const completedSteps = ONBOARDING_STEPS
        .filter((step) => step.day <= daysSinceCreation)
        .map((step) => step.day);

      return {
        userId,
        startedAt: user.createdAt,
        currentStep: completedSteps.length,
        completedSteps,
        skippedSteps: [],
        completedAt: daysSinceCreation >= 14 ? new Date() : undefined,
      };
    } catch (error) {
      logger.error("OnboardingService", "Failed to get onboarding status", error);
      return null;
    }
  }

  /**
   * Skip an onboarding step
   */
  async skipStep(userId: string, stepDay: number): Promise<OnboardingResult> {
    try {
      const status = await this.getOnboardingStatus(userId);
      if (!status) {
        return { success: false, error: "Onboarding not found" };
      }

      status.skippedSteps.push(stepDay);
      await this.storeOnboardingStatus(status);

      return { success: true };
    } catch (error) {
      logger.error("OnboardingService", "Failed to skip step", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Reset onboarding for a user
   */
  async resetOnboarding(userId: string): Promise<OnboardingResult> {
    try {
      const newStatus: OnboardingStatus = {
        userId,
        startedAt: new Date(),
        currentStep: 0,
        completedSteps: [],
        skippedSteps: [],
      };

      await this.storeOnboardingStatus(newStatus);

      return { success: true };
    } catch (error) {
      logger.error("OnboardingService", "Failed to reset onboarding", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get progress percentage
   */
  async getProgress(userId: string): Promise<number> {
    const status = await this.getOnboardingStatus(userId);
    if (!status) return 0;

    const totalSteps = ONBOARDING_STEPS.length;
    const completedCount = status.completedSteps.length;

    return Math.round((completedCount / totalSteps) * 100);
  }

  /**
   * Check if onboarding is complete
   */
  async isComplete(userId: string): Promise<boolean> {
    const status = await this.getOnboardingStatus(userId);
    if (!status) return false;

    return status.completedSteps.length >= ONBOARDING_STEPS.length;
  }

  // =====================================================
  // PRIVATE HELPERS
  // =====================================================

  private async sendOnboardingStep(userId: string, step: OnboardingStep): Promise<boolean> {
    try {
      const user = await db.profile.findUnique({
        where: { id: userId },
      });

      if (!user || !user.email) {
        return false;
      }

      const html = this.generateOnboardingEmail(step, user.name || user.companyName || "");

      const result: EmailResult = await sendEmail({
        to: user.email,
        subject: step.subject,
        html,
      });

      if (result.success) {
        logger.info("OnboardingService", `Onboarding email sent: Day ${step.day}`, { userId });
      }

      return result.success;
    } catch (error) {
      logger.error("OnboardingService", "Failed to send onboarding step", error);
      return false;
    }
  }

  private async storeOnboardingStatus(status: OnboardingStatus): Promise<void> {
    try {
      // Store in settings table
      const existingSettings = await db.settings.findUnique({
        where: { profileId: status.userId },
      });

      if (existingSettings) {
        // Update would need a JSON column for onboarding data
        // For simplicity, we'll use the audit log to track
        await db.auditLog.create({
          data: {
            profileId: status.userId,
            action: "onboarding_update",
            entityType: "Onboarding",
            entityId: status.userId,
            details: JSON.stringify(status),
            status: "success",
          },
        });
      }
    } catch (error) {
      logger.error("OnboardingService", "Failed to store onboarding status", error);
    }
  }

  private async markStepCompleted(userId: string, stepDay: number): Promise<void> {
    const status = await this.getOnboardingStatus(userId);
    if (!status) return;

    status.completedSteps.push(stepDay);
    status.currentStep = status.completedSteps.length;

    if (status.completedSteps.length >= ONBOARDING_STEPS.length) {
      status.completedAt = new Date();
    }

    await this.storeOnboardingStatus(status);
  }

  private generateOnboardingEmail(step: OnboardingStep, userName: string): string {
    return `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #f97316, #f59e0b); color: white; padding: 40px; text-align: center; }
    .content { background: #f9f9f9; padding: 40px; }
    .title { font-size: 24px; margin: 0 0 20px 0; }
    .button { display: inline-block; background: #f97316; color: white; padding: 15px 40px; text-decoration: none; border-radius: 8px; margin-top: 20px; font-weight: bold; }
    .footer { text-align: center; padding: 30px; font-size: 12px; color: #666; background: #f3f4f6; }
    .progress { background: #e5e7eb; border-radius: 10px; height: 10px; margin: 20px 0; }
    .progress-bar { background: linear-gradient(90deg, #f97316, #f59e0b); height: 100%; border-radius: 10px; width: ${(step.day / 14) * 100}%; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🦁 RelancePro Africa</h1>
      <p>Guide de démarrage</p>
    </div>
    
    <div class="content">
      <p>Bonjour ${userName},</p>
      
      <h2 class="title">${step.title}</h2>
      
      ${step.content}
      
      <div class="progress">
        <div class="progress-bar"></div>
      </div>
      
      ${step.actionUrl ? `
        <div style="text-align: center;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || "https://relancepro.africa"}${step.actionUrl}" class="button">${step.actionLabel || "Continuer"}</a>
        </div>
      ` : ""}
      
      <p style="margin-top: 30px; font-size: 14px; color: #666;">
        Vous recevez cet email car vous êtes inscrit sur RelancePro Africa. 
        <br>
        <a href="${process.env.NEXT_PUBLIC_APP_URL || "https://relancepro.africa"}/settings" style="color: #f97316;">Gérer mes préférences</a>
      </p>
    </div>

    <div class="footer">
      <p>© ${new Date().getFullYear()} RelancePro Africa. Tous droits réservés.</p>
      <p>Africa Reimagined 🌍</p>
    </div>
  </div>
</body>
</html>
    `;
  }
}

// Export singleton instance
export const onboardingService = new OnboardingService();
export default onboardingService;
