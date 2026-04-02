import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { db } from "@/lib/db";
import { generateAIReminder, predictBestSendTime, predictPaymentProbability } from "@/lib/services/ai-service";
import { sendReminder } from "@/lib/services/whatsapp";

import { logger } from '@/lib/logger';
// Auto-generate and send AI reminders
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Get settings and profile
    const [settings, profile] = await Promise.all([
      db.settings.findUnique({ where: { profileId: session.user.id } }),
      db.profile.findUnique({ where: { id: session.user.id } }),
    ]);

    if (!profile) {
      return NextResponse.json({ error: "Profil non trouvé" }, { status: 404 });
    }

    if (!settings?.autoRemindEnabled) {
      return NextResponse.json({ message: "Relances automatiques désactivées" });
    }

    const language = (profile.preferredLanguage as 'fr' | 'en') || 'fr';

    // Get overdue debts
    const overdueDebts = await db.debt.findMany({
      where: {
        profileId: session.user.id,
        status: { in: ["pending", "partial"] },
        dueDate: { lt: new Date() },
        OR: [
          { nextReminderAt: { lte: new Date() } },
          { nextReminderAt: null },
        ],
      },
      include: {
        client: true,
      },
      take: 50,
    });

    const results: Array<{
      debtId: string;
      success: boolean;
      type?: string;
      error?: string;
      reminder?: {
        subject: string;
        message: string;
        tone: string;
      };
    }> = [];

    for (const debt of overdueDebts) {
      const client = debt.client;
      if (!client) continue;

      // Determine reminder number
      const reminderNumber = Math.min((debt.reminderCount + 1) as 1 | 2 | 3, 3);

      try {
        // Generate AI-powered reminder
        const tone = reminderNumber === 1 ? 'friendly' : reminderNumber === 2 ? 'formal' : 'urgent';
        const reminder = generateAIReminder(debt.id, tone);

        // Send based on available channels
        if (client.email) {
          const result = await sendReminder(client.email, reminder);
          results.push({
            debtId: debt.id,
            success: result.success,
            type: "email",
            error: result.success ? undefined : 'Failed to send email',
            reminder: {
              subject: `Rappel - ${debt.reference}`,
              message: reminder,
              tone: tone,
            },
          });
        }

        if (client.phone) {
          const result = await sendReminder(client.phone, reminder);
          results.push({
            debtId: debt.id,
            success: result.success,
            type: "whatsapp",
            error: result.success ? undefined : 'Failed to send WhatsApp',
          });
        }

        // Update debt with reminder count and next reminder time
        const nextReminder = predictBestSendTime(client.id);
        
        // Optionally update payment probability
        let paymentProbability = debt.paymentProbability;
        try {
          paymentProbability = await predictPaymentProbability(debt.id);
        } catch {
          // Keep existing probability if prediction fails
        }

        await db.debt.update({
          where: { id: debt.id },
          data: {
            reminderCount: { increment: 1 },
            lastReminderAt: new Date(),
            nextReminderAt: nextReminder,
            paymentProbability,
          },
        });
      } catch (error) {
        results.push({
          debtId: debt.id,
          success: false,
          error: error instanceof Error ? error.message : "Erreur inconnue",
        });
      }
    }

    return NextResponse.json({
      processed: results.length,
      success: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
      results,
    });
  } catch (error) {
    logger.error("ai-reminders", "AI reminders error:", error);
    return NextResponse.json(
      { error: "Erreur lors du traitement des relances automatiques" },
      { status: 500 }
    );
  }
}

// Get AI reminder suggestions for a specific debt
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const debtId = searchParams.get("debtId");
    const tone = searchParams.get("tone") as "formal" | "friendly" | "urgent" | null;

    if (!debtId) {
      return NextResponse.json(
        { error: "debtId requis" },
        { status: 400 }
      );
    }

    const debt = await db.debt.findFirst({
      where: {
        id: debtId,
        profileId: session.user.id,
      },
      include: { client: true },
    });

    if (!debt || !debt.client) {
      return NextResponse.json(
        { error: "Créance non trouvée" },
        { status: 404 }
      );
    }

    const profile = await db.profile.findUnique({
      where: { id: session.user.id },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Profil non trouvé" },
        { status: 404 }
      );
    }

    const language = (profile.preferredLanguage as 'fr' | 'en') || 'fr';

    // Generate AI reminder suggestions
    const reminderNumber = Math.min((debt.reminderCount + 1) as 1 | 2 | 3, 3);
    const selectedTone = tone || (reminderNumber === 1 ? 'friendly' : reminderNumber === 2 ? 'formal' : 'urgent');
    const reminder = generateAIReminder(debt.id, selectedTone as string);

    // Get payment prediction
    const prediction = await predictPaymentProbability(debt.id);

    return NextResponse.json({
      debt: {
        id: debt.id,
        reference: debt.reference,
        amount: debt.amount,
        amountDue: debt.amount - debt.paidAmount,
        currency: debt.currency,
        dueDate: debt.dueDate,
        status: debt.status,
        reminderCount: debt.reminderCount,
      },
      client: {
        id: debt.client.id,
        name: debt.client.name,
        email: debt.client.email,
        phone: debt.client.phone,
        company: debt.client.company,
      },
      reminder,
      reminderNumber,
      prediction,
      channels: {
        email: !!debt.client.email,
        whatsapp: !!debt.client.phone,
      },
      nextOptimalTime: predictBestSendTime(debt.client.id),
    });
  } catch (error) {
    logger.error("ai-reminders", "AI suggestions error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la génération des suggestions" },
      { status: 500 }
    );
  }
}
