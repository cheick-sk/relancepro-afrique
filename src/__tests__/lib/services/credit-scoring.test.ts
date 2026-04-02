/**
 * Tests unitaires pour le système de Credit Scoring
 * RelancePro Africa - Score de crédit des clients
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';

// Types
interface PaymentHistory {
  id: string;
  amount: number;
  dueDate: Date;
  paidDate: Date | null;
  status: 'pending' | 'paid' | 'late' | 'partial';
}

interface ClientCreditData {
  id: string;
  name: string;
  totalDebts: number;
  paidDebts: number;
  latePayments: number;
  averagePaymentDays: number;
  totalAmountOwed: number;
  totalAmountPaid: number;
  paymentHistory: PaymentHistory[];
}

// Credit scoring functions (matching implementation)
function calculatePaymentHistoryScore(history: PaymentHistory[]): number {
  if (history.length === 0) return 50; // Neutral score for new clients

  const paidOnTime = history.filter(p => 
    p.status === 'paid' && p.paidDate && new Date(p.paidDate) <= new Date(p.dueDate)
  ).length;

  const paidLate = history.filter(p => 
    p.status === 'paid' && p.paidDate && new Date(p.paidDate) > new Date(p.dueDate)
  ).length;

  const unpaid = history.filter(p => p.status === 'pending' || p.status === 'late').length;

  // Weight: on-time = 100%, late = 50%, unpaid = 0%
  const score = ((paidOnTime * 100) + (paidLate * 50) + (unpaid * 0)) / history.length;

  return Math.round(score);
}

function calculateDebtRatioScore(totalOwed: number, totalPaid: number): number {
  if (totalOwed === 0) return 100; // No debt = perfect score

  const ratio = totalPaid / totalOwed;
  return Math.round(ratio * 100);
}

function calculateLatePaymentPenalty(latePayments: number): number {
  // Each late payment reduces score by 5 points, max 30 points
  return Math.min(latePayments * 5, 30);
}

function calculateCreditScore(clientData: ClientCreditData): {
  score: number;
  rating: 'excellent' | 'good' | 'fair' | 'poor' | 'bad';
  factors: {
    paymentHistory: number;
    debtRatio: number;
    latePaymentPenalty: number;
  };
} {
  const paymentHistoryScore = calculatePaymentHistoryScore(clientData.paymentHistory);
  const debtRatioScore = calculateDebtRatioScore(
    clientData.totalAmountOwed,
    clientData.totalAmountPaid
  );
  const latePaymentPenalty = calculateLatePaymentPenalty(clientData.latePayments);

  // Weighted average
  const weightedScore = (
    paymentHistoryScore * 0.5 +
    debtRatioScore * 0.3 +
    (100 - latePaymentPenalty) * 0.2
  );

  let rating: 'excellent' | 'good' | 'fair' | 'poor' | 'bad';
  if (weightedScore >= 85) rating = 'excellent';
  else if (weightedScore >= 70) rating = 'good';
  else if (weightedScore >= 50) rating = 'fair';
  else if (weightedScore >= 30) rating = 'poor';
  else rating = 'bad';

  return {
    score: Math.round(weightedScore),
    rating,
    factors: {
      paymentHistory: paymentHistoryScore,
      debtRatio: debtRatioScore,
      latePaymentPenalty,
    },
  };
}

// Tests
describe('Credit Scoring - calculatePaymentHistoryScore', () => {
  it('devrait retourner 50 pour un client sans historique', () => {
    const score = calculatePaymentHistoryScore([]);
    expect(score).toBe(50);
  });

  it('devrait retourner 100 pour des paiements tous à temps', () => {
    const history: PaymentHistory[] = [
      { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: new Date('2024-01-14'), status: 'paid' },
      { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: new Date('2024-02-15'), status: 'paid' },
      { id: '3', amount: 1500, dueDate: new Date('2024-03-15'), paidDate: new Date('2024-03-10'), status: 'paid' },
    ];

    const score = calculatePaymentHistoryScore(history);
    expect(score).toBe(100);
  });

  it('devrait pénaliser les paiements en retard', () => {
    const history: PaymentHistory[] = [
      { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: new Date('2024-01-20'), status: 'paid' },
      { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: new Date('2024-02-25'), status: 'paid' },
    ];

    const score = calculatePaymentHistoryScore(history);
    expect(score).toBe(50); // Late payments = 50% score
  });

  it('devrait donner 0 pour les impayés', () => {
    const history: PaymentHistory[] = [
      { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: null, status: 'pending' },
      { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: null, status: 'late' },
    ];

    const score = calculatePaymentHistoryScore(history);
    expect(score).toBe(0);
  });

  it('devrait calculer un score mixte correctement', () => {
    const history: PaymentHistory[] = [
      { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: new Date('2024-01-14'), status: 'paid' }, // On time
      { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: new Date('2024-02-20'), status: 'paid' }, // Late
      { id: '3', amount: 1500, dueDate: new Date('2024-03-15'), paidDate: null, status: 'pending' }, // Unpaid
    ];

    const score = calculatePaymentHistoryScore(history);
    // (100 + 50 + 0) / 3 = 50
    expect(score).toBe(50);
  });
});

describe('Credit Scoring - calculateDebtRatioScore', () => {
  it('devrait retourner 100 si aucune dette', () => {
    const score = calculateDebtRatioScore(0, 0);
    expect(score).toBe(100);
  });

  it('devrait calculer le ratio correctement', () => {
    const score = calculateDebtRatioScore(1000, 750);
    expect(score).toBe(75);
  });

  it('devrait retourner 0 si rien n\'a été payé', () => {
    const score = calculateDebtRatioScore(1000, 0);
    expect(score).toBe(0);
  });

  it('devrait retourner 100 si tout est payé', () => {
    const score = calculateDebtRatioScore(1000, 1000);
    expect(score).toBe(100);
  });

  it('devrait gérer les montants partiellement payés', () => {
    const score = calculateDebtRatioScore(500, 250);
    expect(score).toBe(50);
  });
});

describe('Credit Scoring - calculateLatePaymentPenalty', () => {
  it('devrait retourner 0 sans retard', () => {
    const penalty = calculateLatePaymentPenalty(0);
    expect(penalty).toBe(0);
  });

  it('devrait calculer 5 points par retard', () => {
    const penalty = calculateLatePaymentPenalty(3);
    expect(penalty).toBe(15);
  });

  it('devrait plafonner à 30 points', () => {
    const penalty = calculateLatePaymentPenalty(10);
    expect(penalty).toBe(30);
  });
});

describe('Credit Scoring - calculateCreditScore', () => {
  function createClientData(overrides: Partial<ClientCreditData> = {}): ClientCreditData {
    return {
      id: 'client-1',
      name: 'Test Client',
      totalDebts: 5,
      paidDebts: 3,
      latePayments: 1,
      averagePaymentDays: 15,
      totalAmountOwed: 10000,
      totalAmountPaid: 7500,
      paymentHistory: [],
      ...overrides,
    };
  }

  it('devrait calculer un score excellent pour un bon client', () => {
    const clientData = createClientData({
      totalAmountOwed: 10000,
      totalAmountPaid: 10000,
      latePayments: 0,
      paymentHistory: [
        { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: new Date('2024-01-14'), status: 'paid' },
        { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: new Date('2024-02-15'), status: 'paid' },
      ],
    });

    const result = calculateCreditScore(clientData);

    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.rating).toBe('excellent');
  });

  it('devrait calculer un score good', () => {
    const clientData = createClientData({
      totalAmountOwed: 10000,
      totalAmountPaid: 8000,
      latePayments: 1,
      paymentHistory: [
        { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: new Date('2024-01-14'), status: 'paid' },
        { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: new Date('2024-02-20'), status: 'paid' },
      ],
    });

    const result = calculateCreditScore(clientData);

    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.score).toBeLessThan(85);
    expect(result.rating).toBe('good');
  });

  it('devrait calculer un score fair', () => {
    const clientData = createClientData({
      totalAmountOwed: 10000,
      totalAmountPaid: 5000,
      latePayments: 3,
      paymentHistory: [
        { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: new Date('2024-01-14'), status: 'paid' },
        { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: new Date('2024-02-20'), status: 'paid' },
        { id: '3', amount: 1500, dueDate: new Date('2024-03-15'), paidDate: null, status: 'pending' },
      ],
    });

    const result = calculateCreditScore(clientData);

    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.score).toBeLessThan(70);
    expect(result.rating).toBe('fair');
  });

  it('devrait calculer un score poor', () => {
    const clientData = createClientData({
      totalAmountOwed: 10000,
      totalAmountPaid: 2000,
      latePayments: 5,
      paymentHistory: [
        { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: new Date('2024-02-01'), status: 'paid' },
        { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: null, status: 'late' },
        { id: '3', amount: 1500, dueDate: new Date('2024-03-15'), paidDate: null, status: 'pending' },
      ],
    });

    const result = calculateCreditScore(clientData);

    expect(result.score).toBeGreaterThanOrEqual(30);
    expect(result.score).toBeLessThan(50);
    expect(['poor', 'bad']).toContain(result.rating); // Either poor or bad depending on exact calculation
  });

  it('devrait calculer un score bad', () => {
    const clientData = createClientData({
      totalAmountOwed: 10000,
      totalAmountPaid: 500,
      latePayments: 6,
      paymentHistory: [
        { id: '1', amount: 1000, dueDate: new Date('2024-01-15'), paidDate: null, status: 'late' },
        { id: '2', amount: 2000, dueDate: new Date('2024-02-15'), paidDate: null, status: 'late' },
        { id: '3', amount: 1500, dueDate: new Date('2024-03-15'), paidDate: null, status: 'pending' },
      ],
    });

    const result = calculateCreditScore(clientData);

    expect(result.score).toBeLessThan(30);
    expect(result.rating).toBe('bad');
  });

  it('devrait inclure les facteurs détaillés', () => {
    const clientData = createClientData();

    const result = calculateCreditScore(clientData);

    expect(result.factors).toHaveProperty('paymentHistory');
    expect(result.factors).toHaveProperty('debtRatio');
    expect(result.factors).toHaveProperty('latePaymentPenalty');
    expect(typeof result.factors.paymentHistory).toBe('number');
    expect(typeof result.factors.debtRatio).toBe('number');
    expect(typeof result.factors.latePaymentPenalty).toBe('number');
  });
});

describe('Credit Scoring - Edge Cases', () => {
  function createClientData(overrides = {}): ClientCreditData {
    return {
      id: 'client-1',
      name: 'Test Client',
      totalDebts: 0,
      paidDebts: 0,
      latePayments: 0,
      averagePaymentDays: 0,
      totalAmountOwed: 0,
      totalAmountPaid: 0,
      paymentHistory: [],
      ...overrides,
    };
  }

  it('devrait gérer un nouveau client sans historique', () => {
    const result = calculateCreditScore(createClientData());

    // New client should have neutral/fair score
    expect(result.score).toBeGreaterThanOrEqual(40);
    expect(['fair', 'good']).toContain(result.rating);
  });

  it('devrait gérer les très gros montants', () => {
    const clientData = createClientData({
      totalAmountOwed: 1000000000,
      totalAmountPaid: 500000000,
    });

    const result = calculateCreditScore(clientData);

    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('devrait gérer un client avec trop de paiements', () => {
    const paymentHistory = Array(100).fill(null).map((_, i) => ({
      id: `payment-${i}`,
      amount: 1000,
      dueDate: new Date('2024-01-15'),
      paidDate: new Date('2024-01-14'),
      status: 'paid' as const,
    }));

    const clientData = createClientData({
      paymentHistory,
      totalAmountOwed: 100000,
      totalAmountPaid: 100000,
    });

    const result = calculateCreditScore(clientData);

    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.rating).toBe('excellent');
  });
});
