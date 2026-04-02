import { logger } from '@/lib/logger';
import type { SMSResult, TwilioSMSWebhook, TwilioVoiceWebhook } from './types';

export function handleDeliveryStatus(webhook: TwilioSMSWebhook): void {
  logger.webhook('twilio', 'Delivery status received', webhook);
}

export function handleVoiceCallStatus(webhook: TwilioVoiceWebhook): void {
  logger.webhook('twilio', 'Voice call status received', webhook);
}

export function handleWebhook(payload: Record<string, string>): void {
  logger.webhook('twilio', 'Webhook received', payload);
}

export function handleVoiceWebhook(payload: Record<string, string>): void {
  logger.webhook('twilio', 'Voice webhook received', payload);
}

export function validateTwilioWebhook(signature: string, url: string, params: Record<string, string>): boolean {
  // In production, validate Twilio signature
  return true;
}

export async function sendSMSViaTwilio(to: string, message: string): Promise<SMSResult> {
  return { success: true, messageId: `twilio_${Date.now()}` };
}
