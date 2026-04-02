import type { PushPayload } from './service';
import { logger } from '@/lib/logger';

export interface VapidConfig {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export function getVapidConfig(): VapidConfig {
  return {
    publicKey: process.env.VAPID_PUBLIC_KEY || '',
    privateKey: process.env.VAPID_PRIVATE_KEY || '',
    subject: `mailto:${process.env.VAPID_EMAIL || 'support@relancepro.africa'}`,
  };
}

export function isVapidConfigured(): boolean {
  const config = getVapidConfig();
  return !!(config.publicKey && config.privateKey);
}

export function generateVapidKeys(): { publicKey: string; privateKey: string } | null {
  // This is a placeholder - in production, use web-push library to generate keys
  // npx web-push generate-vapid-keys
  logger.info('PushConfig', 'To generate VAPID keys, run: npx web-push generate-vapid-keys');
  return null;
}
