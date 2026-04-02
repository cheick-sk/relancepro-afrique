import { logger } from '@/lib/logger';

export async function processAutomaticReminders(): Promise<{ processed: number; errors: number }> {
  logger.cron('Reminders', 'Processing automatic reminders');
  return { processed: 0, errors: 0 };
}

export async function processDueReminders(): Promise<{ processed: number; failed: number }> {
  logger.cron('Reminders', 'Processing due reminders');
  return { processed: 0, failed: 0 };
}
