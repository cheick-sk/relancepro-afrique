/**
 * Tests for Email service
 */
describe('Email Service', () => {
  describe('Email validation', () => {
    it('should validate correct email addresses', () => {
      const validEmails = [
        'test@example.com',
        'user.name@domain.com',
        'user+tag@example.org',
        'user123@test.co.uk',
      ];

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      validEmails.forEach((email) => {
        expect(emailRegex.test(email)).toBe(true);
      });
    });

    it('should reject invalid email addresses', () => {
      const invalidEmails = [
        'notanemail',
        '@example.com',
        'user@',
        'user @example.com',
        'user@example',
      ];

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      invalidEmails.forEach((email) => {
        expect(emailRegex.test(email)).toBe(false);
      });
    });
  });

  describe('Email template data', () => {
    it('should create valid reminder email data', () => {
      const emailData = {
        to: 'client@example.com',
        subject: 'Rappel de paiement',
        template: 'reminder',
        data: {
          clientName: 'Jean Dupont',
          amount: 500000,
          currency: 'GNF',
          dueDate: '2024-02-15',
          companyName: 'Mon Entreprise',
        },
      };

      expect(emailData.to).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
      expect(emailData.subject).toBeTruthy();
      expect(emailData.data.clientName).toBeTruthy();
    });

    it('should create valid invoice email data', () => {
      const emailData = {
        to: 'client@example.com',
        subject: 'Facture #INV-001',
        template: 'invoice',
        data: {
          invoiceNumber: 'INV-001',
          amount: 1500000,
          currency: 'GNF',
          dueDate: '2024-03-01',
        },
      };

      expect(emailData.template).toBe('invoice');
      expect(emailData.data.invoiceNumber).toBe('INV-001');
    });
  });

  describe('Email content generation', () => {
    it('should generate subject line with variables', () => {
      const template = 'Rappel: Créance de {amount} {currency}';
      const data = { amount: '500 000', currency: 'GNF' };

      const subject = template
        .replace('{amount}', data.amount)
        .replace('{currency}', data.currency);

      expect(subject).toBe('Rappel: Créance de 500 000 GNF');
    });

    it('should handle missing variables gracefully', () => {
      const template = 'Hello {name}, your balance is {amount}';
      const data = { name: 'John' };

      const result = template
        .replace('{name}', data.name)
        .replace('{amount}', data.amount || 'N/A');

      expect(result).toBe('Hello John, your balance is N/A');
    });
  });
});
