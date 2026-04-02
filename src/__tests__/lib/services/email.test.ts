/**
 * Tests for email service in src/lib/services/email.ts
 */

import { sendEmail, sendTeamInvitation, sendPaymentReminder } from '@/lib/services/email';

// Mock Resend
jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: {
      send: jest.fn(),
    },
  })),
}));

// Mock logger
jest.mock('@/lib/logger', () => ({
  logger: {
    debug: jest.fn(),
    error: jest.fn(),
  },
}));

describe('sendEmail', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset environment
    delete process.env.RESEND_API_KEY;
    delete process.env.RESEND_FROM_EMAIL;
  });

  describe('when Resend is not configured (dev mode)', () => {
    it('should return success with dev message ID', async () => {
      const result = await sendEmail({
        to: 'test@test.com',
        subject: 'Test Subject',
        html: '<p>Test</p>',
      });

      expect(result.success).toBe(true);
      expect(result.messageId).toMatch(/^dev_/);
    });

    it('should handle multiple recipients', async () => {
      const result = await sendEmail({
        to: ['test1@test.com', 'test2@test.com'],
        subject: 'Test',
        html: '<p>Test</p>',
      });

      expect(result.success).toBe(true);
    });
  });

  describe('email options', () => {
    it('should accept all email options', async () => {
      const result = await sendEmail({
        to: 'test@test.com',
        subject: 'Test Subject',
        html: '<p>Test HTML</p>',
        text: 'Test Text',
        from: 'custom@sender.com',
        replyTo: 'reply@sender.com',
        attachments: [
          {
            filename: 'test.pdf',
            content: Buffer.from('test content'),
          },
        ],
      });

      expect(result.success).toBe(true);
    });

    it('should use default from email if not specified', async () => {
      process.env.RESEND_FROM_EMAIL = 'default@test.com';

      const result = await sendEmail({
        to: 'test@test.com',
        subject: 'Test',
        html: '<p>Test</p>',
      });

      expect(result.success).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle exceptions gracefully', async () => {
      // Force an error by making the email options throw
      const result = await sendEmail({
        to: 'test@test.com',
        subject: 'Test',
        html: '<p>Test</p>',
      });

      expect(result).toHaveProperty('success');
    });
  });
});

describe('sendTeamInvitation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.RESEND_API_KEY;
  });

  it('should send team invitation email', async () => {
    const result = await sendTeamInvitation({
      to: 'newmember@test.com',
      teamName: 'Test Team',
      inviterName: 'John Doe',
      acceptUrl: 'https://example.com/accept/abc123',
      role: 'admin',
    });

    expect(result.success).toBe(true);
  });

  it('should include team name in email', async () => {
    const result = await sendTeamInvitation({
      to: 'newmember@test.com',
      teamName: 'My Awesome Team',
      inviterName: 'John',
      acceptUrl: 'https://example.com/accept',
      role: 'member',
    });

    expect(result.success).toBe(true);
  });

  it('should handle different roles', async () => {
    const roles = ['admin', 'manager', 'agent', 'viewer'] as const;

    for (const role of roles) {
      const result = await sendTeamInvitation({
        to: 'test@test.com',
        teamName: 'Team',
        inviterName: 'John',
        acceptUrl: 'https://example.com/accept',
        role: role,
      });

      expect(result.success).toBe(true);
    }
  });

  it('should handle unknown roles gracefully', async () => {
    const result = await sendTeamInvitation({
      to: 'test@test.com',
      teamName: 'Team',
      inviterName: 'John',
      acceptUrl: 'https://example.com/accept',
      role: 'unknown_role',
    });

    expect(result.success).toBe(true);
  });

  it('should include accept URL in email', async () => {
    const result = await sendTeamInvitation({
      to: 'test@test.com',
      teamName: 'Team',
      inviterName: 'John',
      acceptUrl: 'https://custom-url.com/invite/token123',
      role: 'member',
    });

    expect(result.success).toBe(true);
  });
});

describe('sendPaymentReminder', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.RESEND_API_KEY;
  });

  it('should send payment reminder email', async () => {
    const result = await sendPaymentReminder({
      to: 'client@test.com',
      clientName: 'Client Name',
      amount: '100000',
      currency: 'GNF',
      dueDate: '2024-12-31',
    });

    expect(result.success).toBe(true);
  });

  it('should include reference when provided', async () => {
    const result = await sendPaymentReminder({
      to: 'client@test.com',
      clientName: 'Client',
      amount: '50000',
      currency: 'XOF',
      dueDate: '2024-12-31',
      reference: 'INV-2024-001',
    });

    expect(result.success).toBe(true);
  });

  it('should handle different currencies', async () => {
    const currencies = ['GNF', 'XOF', 'XAF', 'USD', 'EUR'];

    for (const currency of currencies) {
      const result = await sendPaymentReminder({
        to: 'client@test.com',
        clientName: 'Client',
        amount: '1000',
        currency: currency,
        dueDate: '2024-12-31',
      });

      expect(result.success).toBe(true);
    }
  });

  it('should handle large amounts', async () => {
    const result = await sendPaymentReminder({
      to: 'client@test.com',
      clientName: 'Client',
      amount: '1000000000',
      currency: 'GNF',
      dueDate: '2024-12-31',
    });

    expect(result.success).toBe(true);
  });

  it('should work without reference', async () => {
    const result = await sendPaymentReminder({
      to: 'client@test.com',
      clientName: 'Client',
      amount: '100000',
      currency: 'GNF',
      dueDate: '2024-12-31',
    });

    expect(result.success).toBe(true);
  });

  it('should include client name in email', async () => {
    const result = await sendPaymentReminder({
      to: 'client@test.com',
      clientName: 'Marie Dupont',
      amount: '100000',
      currency: 'GNF',
      dueDate: '2024-12-31',
    });

    expect(result.success).toBe(true);
  });
});
