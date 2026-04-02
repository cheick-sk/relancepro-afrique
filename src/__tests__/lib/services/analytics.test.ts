/**
 * Tests for analytics service in src/lib/services/analytics.ts
 */

import { PrismaClient } from '@prisma/client';

// Get the mocked PrismaClient
const prisma = new PrismaClient();

// Import after mocking
import {
  getDashboardStats,
  getCollectionRate,
  getDebtAging,
  getClientRiskDistribution,
  getReminderEffectiveness,
  getMonthlyTrends,
  getTopDebtors,
  getLast7DaysTrend,
} from '@/lib/services/analytics';

const profileId = 'test-profile-id';

describe('getDashboardStats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return dashboard statistics', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.client.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getDashboardStats(profileId);

    expect(result).toHaveProperty('totalDebts');
    expect(result).toHaveProperty('totalAmount');
    expect(result).toHaveProperty('paidAmount');
    expect(result).toHaveProperty('pendingAmount');
    expect(result).toHaveProperty('overdueAmount');
    expect(result).toHaveProperty('clientCount');
    expect(result).toHaveProperty('reminderCount');
    expect(result).toHaveProperty('recoveryRate');
    expect(result).toHaveProperty('avgPaymentProbability');
  });

  it('should calculate totals correctly', async () => {
    const mockDebts = [
      { amount: 1000, paidAmount: 500, status: 'partial', dueDate: new Date(), paymentProbability: 80 },
      { amount: 2000, paidAmount: 2000, status: 'paid', dueDate: new Date(), paymentProbability: 100 },
    ];

    (prisma.debt.findMany as jest.Mock).mockResolvedValue(mockDebts);
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([{ id: '1' }]);
    (prisma.client.findMany as jest.Mock).mockResolvedValue([{ id: '1' }, { id: '2' }]);

    const result = await getDashboardStats(profileId);

    expect(result.totalDebts).toBe(2);
    expect(result.totalAmount).toBe(3000);
    expect(result.paidAmount).toBe(2500);
    expect(result.clientCount).toBe(2);
    expect(result.reminderCount).toBe(1);
  });

  it('should handle empty data', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.client.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getDashboardStats(profileId);

    expect(result.totalDebts).toBe(0);
    expect(result.totalAmount).toBe(0);
    expect(result.recoveryRate).toBe(0);
  });

  it('should calculate overdue amount correctly', async () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 10); // 10 days ago

    const mockDebts = [
      { amount: 1000, paidAmount: 0, status: 'pending', dueDate: pastDate, paymentProbability: null },
    ];

    (prisma.debt.findMany as jest.Mock).mockResolvedValue(mockDebts);
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.client.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getDashboardStats(profileId);

    expect(result.overdueAmount).toBe(1000);
  });

  it('should calculate average payment probability', async () => {
    const mockDebts = [
      { amount: 1000, paidAmount: 0, status: 'pending', dueDate: new Date(), paymentProbability: 80 },
      { amount: 1000, paidAmount: 0, status: 'pending', dueDate: new Date(), paymentProbability: 60 },
    ];

    (prisma.debt.findMany as jest.Mock).mockResolvedValue(mockDebts);
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.client.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getDashboardStats(profileId);

    expect(result.avgPaymentProbability).toBe(70);
  });
});

describe('getCollectionRate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return collection rate data', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getCollectionRate(profileId);

    expect(Array.isArray(result)).toBe(true);
  });

  it('should return data for specified number of months', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getCollectionRate(profileId, 6);

    expect(result.length).toBe(6);
  });

  it('should default to 12 months', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getCollectionRate(profileId);

    expect(result.length).toBe(12);
  });

  it('should calculate monthly recovery rates', async () => {
    const now = new Date();
    const mockDebts = [
      {
        amount: 1000,
        paidAmount: 1000,
        status: 'paid',
        paidDate: now,
        dueDate: now,
        createdAt: now,
      },
    ];

    (prisma.debt.findMany as jest.Mock).mockResolvedValue(mockDebts);

    const result = await getCollectionRate(profileId, 1);

    expect(result[0]).toHaveProperty('date');
    expect(result[0]).toHaveProperty('rate');
    expect(result[0]).toHaveProperty('recovered');
    expect(result[0]).toHaveProperty('total');
  });
});

describe('getDebtAging', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return debt aging buckets', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getDebtAging(profileId);

    expect(Array.isArray(result)).toBe(true);
  });

  it('should categorize debts into correct buckets', async () => {
    const now = new Date();
    const recentDue = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000); // 15 days ago

    const mockDebts = [
      { amount: 1000, paidAmount: 0, dueDate: recentDue }, // 0-30 days
    ];

    (prisma.debt.findMany as jest.Mock).mockResolvedValue(mockDebts);

    const result = await getDebtAging(profileId);

    const bucket0to30 = result.find((b) => b.bucket === '0-30 jours');
    expect(bucket0to30?.count).toBe(1);
    expect(bucket0to30?.amount).toBe(1000);
  });

  it('should exclude paid and cancelled debts', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);

    await getDebtAging(profileId);

    expect(prisma.debt.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: { notIn: ['paid', 'cancelled'] },
        }),
      })
    );
  });

  it('should calculate percentages correctly', async () => {
    const now = new Date();
    const mockDebts = [
      { amount: 500, paidAmount: 0, dueDate: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000) },
      { amount: 500, paidAmount: 0, dueDate: new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000) },
    ];

    (prisma.debt.findMany as jest.Mock).mockResolvedValue(mockDebts);

    const result = await getDebtAging(profileId);

    const totalPercentage = result.reduce((sum, b) => sum + b.percentage, 0);
    expect(totalPercentage).toBe(100);
  });
});

describe('getClientRiskDistribution', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return risk distribution data', async () => {
    (prisma.client.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getClientRiskDistribution(profileId);

    expect(Array.isArray(result)).toBe(true);
  });

  it('should group clients by risk level', async () => {
    const mockClients = [
      { id: '1', riskLevel: 'low', debts: [] },
      { id: '2', riskLevel: 'high', debts: [] },
      { id: '3', riskLevel: 'low', debts: [] },
    ];

    (prisma.client.findMany as jest.Mock).mockResolvedValue(mockClients);

    const result = await getClientRiskDistribution(profileId);

    const lowRisk = result.find((r) => r.level === 'Faible');
    expect(lowRisk?.count).toBe(2);
  });

  it('should handle clients without risk level', async () => {
    const mockClients = [
      { id: '1', riskLevel: null, debts: [] },
    ];

    (prisma.client.findMany as jest.Mock).mockResolvedValue(mockClients);

    const result = await getClientRiskDistribution(profileId);

    const unEvaluated = result.find((r) => r.level === 'Non évalué');
    expect(unEvaluated?.count).toBe(1);
  });

  it('should calculate debt amounts correctly', async () => {
    const mockClients = [
      {
        id: '1',
        riskLevel: 'high',
        debts: [
          { amount: 1000, paidAmount: 200 },
          { amount: 500, paidAmount: 0 },
        ],
      },
    ];

    (prisma.client.findMany as jest.Mock).mockResolvedValue(mockClients);

    const result = await getClientRiskDistribution(profileId);

    const highRisk = result.find((r) => r.level === 'Élevé');
    expect(highRisk?.amount).toBe(1300); // (1000-200) + (500-0)
  });
});

describe('getReminderEffectiveness', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return reminder effectiveness data', async () => {
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getReminderEffectiveness(profileId);

    expect(Array.isArray(result)).toBe(true);
  });

  it('should calculate effectiveness metrics', async () => {
    const mockReminders = [
      { type: 'email', status: 'delivered', responseReceived: true },
      { type: 'email', status: 'pending', responseReceived: false },
      { type: 'whatsapp', status: 'opened', responseReceived: true },
    ];

    (prisma.reminder.findMany as jest.Mock).mockResolvedValue(mockReminders);

    const result = await getReminderEffectiveness(profileId);

    expect(result.length).toBeGreaterThan(0);
    result.forEach((item) => {
      expect(item).toHaveProperty('type');
      expect(item).toHaveProperty('sent');
      expect(item).toHaveProperty('delivered');
      expect(item).toHaveProperty('successRate');
    });
  });

  it('should handle empty reminders', async () => {
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getReminderEffectiveness(profileId);

    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'Email' }),
        expect.objectContaining({ type: 'WhatsApp' }),
      ])
    );
  });
});

describe('getMonthlyTrends', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return monthly trends data', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getMonthlyTrends(profileId);

    expect(Array.isArray(result)).toBe(true);
  });

  it('should return data for specified number of months', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getMonthlyTrends(profileId, 6);

    expect(result.length).toBe(6);
  });

  it('should include all required fields', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);
    (prisma.reminder.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getMonthlyTrends(profileId, 1);

    expect(result[0]).toHaveProperty('month');
    expect(result[0]).toHaveProperty('totalDebts');
    expect(result[0]).toHaveProperty('paidDebts');
    expect(result[0]).toHaveProperty('newDebts');
    expect(result[0]).toHaveProperty('recovered');
    expect(result[0]).toHaveProperty('reminders');
  });
});

describe('getTopDebtors', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return top debtors', async () => {
    (prisma.client.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getTopDebtors(profileId);

    expect(Array.isArray(result)).toBe(true);
  });

  it('should limit results', async () => {
    const mockClients = Array.from({ length: 20 }, (_, i) => ({
      id: `client-${i}`,
      name: `Client ${i}`,
      company: `Company ${i}`,
      riskLevel: 'medium',
      debts: [{ amount: 1000 * (20 - i), paidAmount: 0 }],
    }));

    (prisma.client.findMany as jest.Mock).mockResolvedValue(mockClients);

    const result = await getTopDebtors(profileId, 5);

    expect(result.length).toBeLessThanOrEqual(5);
  });

  it('should sort by total debt descending', async () => {
    const mockClients = [
      {
        id: '1',
        name: 'Small Debtor',
        company: null,
        riskLevel: 'low',
        debts: [{ amount: 100, paidAmount: 0 }],
      },
      {
        id: '2',
        name: 'Big Debtor',
        company: null,
        riskLevel: 'high',
        debts: [{ amount: 10000, paidAmount: 0 }],
      },
    ];

    (prisma.client.findMany as jest.Mock).mockResolvedValue(mockClients);

    const result = await getTopDebtors(profileId);

    expect(result[0].totalDebt).toBeGreaterThanOrEqual(result[result.length - 1].totalDebt);
  });

  it('should exclude clients with no debt', async () => {
    const mockClients = [
      {
        id: '1',
        name: 'No Debt',
        company: null,
        riskLevel: null,
        debts: [],
      },
      {
        id: '2',
        name: 'Has Debt',
        company: null,
        riskLevel: 'medium',
        debts: [{ amount: 500, paidAmount: 0 }],
      },
    ];

    (prisma.client.findMany as jest.Mock).mockResolvedValue(mockClients);

    const result = await getTopDebtors(profileId);

    expect(result.every((d) => d.totalDebt > 0)).toBe(true);
  });
});

describe('getLast7DaysTrend', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 7 days of data', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getLast7DaysTrend(profileId);

    expect(result.length).toBe(7);
  });

  it('should include date and amount for each day', async () => {
    (prisma.debt.findMany as jest.Mock).mockResolvedValue([]);

    const result = await getLast7DaysTrend(profileId);

    result.forEach((item) => {
      expect(item).toHaveProperty('date');
      expect(item).toHaveProperty('amount');
    });
  });

  it('should sum payments for each day', async () => {
    const now = new Date();
    const mockDebts = [
      { paidAmount: 100, paidDate: now },
      { paidAmount: 200, paidDate: now },
    ];

    (prisma.debt.findMany as jest.Mock).mockResolvedValue(mockDebts);

    const result = await getLast7DaysTrend(profileId);

    const today = result[result.length - 1];
    expect(today.amount).toBe(300);
  });

  it('should only include paid debts', async () => {
    await getLast7DaysTrend(profileId);

    expect(prisma.debt.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'paid',
        }),
      })
    );
  });
});
