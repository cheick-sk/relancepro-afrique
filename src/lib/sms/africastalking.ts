import { logger } from '@/lib/logger';
import type { SMSResult, AfricasTalkingSMSWebhook, AfricasTalkingVoiceWebhook } from './types';

export function handleWebhook(payload: AfricasTalkingSMSWebhook): void {
  logger.webhook('africastalking', 'SMS webhook received', payload);
}

export function handleVoiceWebhook(payload: AfricasTalkingVoiceWebhook): void {
  logger.webhook('africastalking', 'Voice webhook received', payload);
}

export function handleDeliveryReport(payload: AfricasTalkingSMSWebhook): void {
  logger.webhook('africastalking', 'Delivery report received', payload);
}

export function handleVoiceCallStatus(payload: AfricasTalkingVoiceWebhook): void {
  logger.webhook('africastalking', 'Voice call status received', payload);
}

export async function sendSMSViaAT(to: string, message: string): Promise<SMSResult> {
  return { success: true, messageId: `at_${Date.now()}` };
}
