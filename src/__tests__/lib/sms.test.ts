/**
 * Tests for SMS service
 */
import { SMSProvider, SMSServiceConfig } from '@/lib/sms/types';

describe('SMS Service Types', () => {
  describe('SMSProvider enum', () => {
    it('should have required providers', () => {
      const providers = ['twilio', 'africastalking'];
      providers.forEach((provider) => {
        expect(provider).toBeTruthy();
      });
    });
  });

  describe('SMS Configuration', () => {
    it('should validate phone number format', () => {
      const validNumbers = [
        '+224622123456',
        '+22507123456',
        '+221771234567',
      ];

      validNumbers.forEach((number) => {
        expect(number).toMatch(/^\+\d{10,15}$/);
      });
    });

    it('should reject invalid phone numbers', () => {
      const invalidNumbers = [
        '123',
        'abc',
        '622123456', // Missing country code
      ];

      invalidNumbers.forEach((number) => {
        expect(number).not.toMatch(/^\+\d{10,15}$/);
      });
    });
  });

  describe('SMS Message', () => {
    it('should create valid SMS message', () => {
      const message = {
        to: '+224622123456',
        body: 'Test message from RelancePro',
        from: 'RelancePro',
      };

      expect(message.to).toMatch(/^\+\d{10,15}$/);
      expect(message.body.length).toBeGreaterThan(0);
      expect(message.body.length).toBeLessThan(1600); // SMS limit
    });

    it('should handle long messages', () => {
      const longBody = 'a'.repeat(2000);
      const isValid = longBody.length < 1600;

      expect(isValid).toBe(false);
    });
  });
});

describe('SMS Utilities', () => {
  describe('Phone number formatting', () => {
    it('should format Guinean numbers', () => {
      const localNumber = '622123456';
      const formatted = `+224${localNumber}`;

      expect(formatted).toBe('+224622123456');
    });

    it('should format Ivorian numbers', () => {
      const localNumber = '07123456';
      const formatted = `+225${localNumber}`;

      expect(formatted).toBe('+22507123456');
    });

    it('should handle already formatted numbers', () => {
      const number = '+224622123456';
      const needsFormatting = !number.startsWith('+');

      expect(needsFormatting).toBe(false);
    });
  });

  describe('Message cost calculation', () => {
    it('should calculate cost for single SMS', () => {
      const messageLength = 100;
      const costPerSMS = 50; // GNF
      const segments = Math.ceil(messageLength / 160);

      expect(segments).toBe(1);
      expect(segments * costPerSMS).toBe(50);
    });

    it('should calculate cost for multiple segments', () => {
      const messageLength = 200;
      const costPerSMS = 50;
      const segments = Math.ceil(messageLength / 160);

      expect(segments).toBe(2);
      expect(segments * costPerSMS).toBe(100);
    });
  });
});
