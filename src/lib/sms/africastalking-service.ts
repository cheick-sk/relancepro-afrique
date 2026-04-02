import { logger } from '@/lib/logger';
import type { AfricasTalkingSMSWebhook, AfricasTalkingVoiceWebhook } from './types';

export function handleDeliveryReport(payload: AfricasTalkingSMSWebhook): void {
  logger.webhook('africastalking', 'Delivery report received', payload);
}

export function handleVoiceCallStatus(payload: AfricasTalkingVoiceWebhook): void {
  logger.webhook('africastalking', 'Voice call status received', payload);
}
