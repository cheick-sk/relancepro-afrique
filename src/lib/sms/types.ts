export interface SMSMessage {
  id: string;
  to: string;
  message: string;
  status: 'pending' | 'sent' | 'failed' | 'delivered';
  provider: 'twilio' | 'africastalking';
  cost?: number;
  createdAt: Date;
}

export interface SMSResult {
  success: boolean;
  messageId?: string;
  status?: string;
  cost?: number;
  error?: string;
}

export interface VoiceCallMessage {
  id: string;
  to: string;
  message: string;
  status: 'pending' | 'initiated' | 'completed' | 'failed';
  duration?: number;
  cost?: number;
  createdAt: Date;
}

export type VoiceLanguage = 'fr' | 'en' | 'ar' | 'wo' | 'bm';

export interface AfricanCountry {
  code: string;
  name: string;
  phoneCode: string;
  dialCode?: string;
  currency: string;
  flag: string;
  smsCost: number;
  voiceCost: number;
}

export const AFRICAN_COUNTRIES: AfricanCountry[] = [
  { code: 'GN', name: 'Guinée', phoneCode: '+224', dialCode: '+224', currency: 'GNF', flag: '🇬🇳', smsCost: 50, voiceCost: 150 },
  { code: 'CI', name: "Côte d'Ivoire", phoneCode: '+225', dialCode: '+225', currency: 'XOF', flag: '🇨🇮', smsCost: 45, voiceCost: 120 },
  { code: 'SN', name: 'Sénégal', phoneCode: '+221', dialCode: '+221', currency: 'XOF', flag: '🇸🇳', smsCost: 40, voiceCost: 100 },
  { code: 'ML', name: 'Mali', phoneCode: '+223', dialCode: '+223', currency: 'XOF', flag: '🇲🇱', smsCost: 45, voiceCost: 120 },
  { code: 'BF', name: 'Burkina Faso', phoneCode: '+226', dialCode: '+226', currency: 'XOF', flag: '🇧🇫', smsCost: 45, voiceCost: 120 },
  { code: 'CM', name: 'Cameroun', phoneCode: '+237', dialCode: '+237', currency: 'XAF', flag: '🇨🇲', smsCost: 35, voiceCost: 90 },
  { code: 'NG', name: 'Nigeria', phoneCode: '+234', dialCode: '+234', currency: 'NGN', flag: '🇳🇬', smsCost: 25, voiceCost: 60 },
  { code: 'GH', name: 'Ghana', phoneCode: '+233', dialCode: '+233', currency: 'GHS', flag: '🇬🇭', smsCost: 30, voiceCost: 75 },
  { code: 'MA', name: 'Maroc', phoneCode: '+212', dialCode: '+212', currency: 'MAD', flag: '🇲🇦', smsCost: 40, voiceCost: 100 },
  { code: 'TN', name: 'Tunisie', phoneCode: '+216', dialCode: '+216', currency: 'TND', flag: '🇹🇳', smsCost: 35, voiceCost: 85 },
  { code: 'DZ', name: 'Algérie', phoneCode: '+213', dialCode: '+213', currency: 'DZD', flag: '🇩🇿', smsCost: 30, voiceCost: 80 },
  { code: 'EG', name: 'Égypte', phoneCode: '+20', dialCode: '+20', currency: 'EGP', flag: '🇪🇬', smsCost: 25, voiceCost: 65 },
  { code: 'KE', name: 'Kenya', phoneCode: '+254', dialCode: '+254', currency: 'KES', flag: '🇰🇪', smsCost: 20, voiceCost: 50 },
  { code: 'RW', name: 'Rwanda', phoneCode: '+250', dialCode: '+250', currency: 'RWF', flag: '🇷🇼', smsCost: 25, voiceCost: 55 },
  { code: 'CD', name: 'RD Congo', phoneCode: '+243', dialCode: '+243', currency: 'CDF', flag: '🇨🇩', smsCost: 35, voiceCost: 90 },
];

// Webhook types
export interface TwilioSMSWebhook {
  MessageSid: string;
  MessageStatus: string;
  From: string;
  To: string;
  ErrorCode?: string;
  ErrorMessage?: string;
}

export interface TwilioVoiceWebhook {
  CallSid: string;
  CallStatus: string;
  From: string;
  To: string;
  CallDuration?: string;
  ErrorCode?: string;
  ErrorMessage?: string;
}

export interface AfricasTalkingSMSWebhook {
  id: string;
  phoneNumber: string;
  statusCode: string;
  status: string;
  cost: string;
}

export interface AfricasTalkingVoiceWebhook {
  isActive: string;
  sessionId: string;
  direction: string;
  callerNumber: string;
  destinationNumber: string;
  dtmfDigits?: string;
  recordingUrl?: string;
  durationInSeconds?: string;
  currencyCode?: string;
  amount?: string;
}
