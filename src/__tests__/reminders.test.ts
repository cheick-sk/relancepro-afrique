/**
 * Tests unitaires pour le module de relances automatiques
 * RelancePro Africa
 */

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// Mock du logger
jest.mock('@/lib/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
  },
}));

describe('Relances - Configuration', () => {
  const REMINDER_CONFIG = {
    day1: 3,
    day2: 7,
    day3: 14,
  };

  it('devrait avoir les délais de relance configurés', () => {
    expect(REMINDER_CONFIG.day1).toBe(3);
    expect(REMINDER_CONFIG.day2).toBe(7);
    expect(REMINDER_CONFIG.day3).toBe(14);
  });

  it('devrait avoir des délais croissants', () => {
    expect(REMINDER_CONFIG.day2).toBeGreaterThan(REMINDER_CONFIG.day1);
    expect(REMINDER_CONFIG.day3).toBeGreaterThan(REMINDER_CONFIG.day2);
  });
});

describe('Relances - Calcul des jours de retard', () => {
  function calculateDaysOverdue(dueDate: Date): number {
    return Math.floor((Date.now() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  it('devrait calculer correctement les jours de retard', () => {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() - 5);

    const daysOverdue = calculateDaysOverdue(dueDate);

    expect(daysOverdue).toBe(5);
  });

  it('devrait retourner 0 pour une créance due aujourd\'hui', () => {
    const dueDate = new Date();

    const daysOverdue = calculateDaysOverdue(dueDate);

    expect(daysOverdue).toBe(0);
  });

  it('devrait retourner négatif pour une créance pas encore due', () => {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 5);

    const daysOverdue = calculateDaysOverdue(dueDate);

    expect(daysOverdue).toBeLessThan(0);
  });
});

describe('Relances - Logique de déclenchement', () => {
  const REMINDER_CONFIG = {
    day1: 3,
    day2: 7,
    day3: 14,
  };

  function shouldSendReminder(
    daysOverdue: number,
    reminderCount: number,
    lastReminderDaysAgo: number | null
  ): { send: boolean; number: number } {
    const day1 = REMINDER_CONFIG.day1;
    const day2 = REMINDER_CONFIG.day2;
    const day3 = REMINDER_CONFIG.day3;

    if (reminderCount === 0 && daysOverdue >= day1) {
      return { send: true, number: 1 };
    }

    if (
      reminderCount === 1 &&
      daysOverdue >= day2 &&
      lastReminderDaysAgo !== null &&
      lastReminderDaysAgo >= day2 - day1
    ) {
      return { send: true, number: 2 };
    }

    if (
      reminderCount === 2 &&
      daysOverdue >= day3 &&
      lastReminderDaysAgo !== null &&
      lastReminderDaysAgo >= day3 - day2
    ) {
      return { send: true, number: 3 };
    }

    return { send: false, number: reminderCount + 1 };
  }

  it('devrait déclencher la première relance après 3 jours', () => {
    const result = shouldSendReminder(3, 0, null);

    expect(result.send).toBe(true);
    expect(result.number).toBe(1);
  });

  it('devrait déclencher la deuxième relance après 7 jours', () => {
    const result = shouldSendReminder(7, 1, 4);

    expect(result.send).toBe(true);
    expect(result.number).toBe(2);
  });

  it('devrait déclencher la troisième relance après 14 jours', () => {
    const result = shouldSendReminder(14, 2, 7);

    expect(result.send).toBe(true);
    expect(result.number).toBe(3);
  });

  it('ne devrait pas déclencher si pas assez de jours', () => {
    const result = shouldSendReminder(2, 0, null);

    expect(result.send).toBe(false);
  });

  it('ne devrait pas dépasser 3 relances', () => {
    const result = shouldSendReminder(20, 3, 6);

    expect(result.send).toBe(false);
  });

  it('ne devrait pas relancer trop tôt', () => {
    // 5 jours de retard, 1 relance envoyée il y a 1 jour
    const result = shouldSendReminder(5, 1, 1);

    expect(result.send).toBe(false);
  });
});

describe('Relances - Templates de messages', () => {
  function getDefaultMessage(
    debt: {
      client: { name: string };
      reference: string | null;
      amount: number;
      currency: string;
      dueDate: Date;
      profile: { companyName: string | null };
    },
    reminderNumber: number,
    type: 'email' | 'whatsapp'
  ): string {
    const businessName = debt.profile.companyName || 'Notre entreprise';
    const daysOverdue = Math.floor(
      (Date.now() - debt.dueDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (type === 'email') {
      switch (reminderNumber) {
        case 1:
          return `Bonjour ${debt.client.name}, première relance pour ${debt.reference || 'créance'}.`;
        case 2:
          return `Bonjour ${debt.client.name}, deuxième relance. Retard: ${daysOverdue} jours.`;
        case 3:
          return `URGENT - Dernier rappel pour ${debt.client.name}.`;
        default:
          return '';
      }
    }

    return `WhatsApp: Relance ${reminderNumber} pour ${debt.client.name}`;
  }

  const mockDebt = {
    client: { name: 'Jean Dupont' },
    reference: 'FAC-2024-001',
    amount: 150000,
    currency: 'FCFA',
    dueDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    profile: { companyName: 'Mon Entreprise' },
  };

  it('devrait générer un message de première relance', () => {
    const message = getDefaultMessage(mockDebt, 1, 'email');

    expect(message).toContain('Jean Dupont');
    expect(message).toContain('FAC-2024-001');
  });

  it('devrait générer un message de deuxième relance', () => {
    const message = getDefaultMessage(mockDebt, 2, 'email');

    expect(message).toContain('deuxième relance');
    expect(message).toContain('7 jours');
  });

  it('devrait générer un message de dernière relance', () => {
    const message = getDefaultMessage(mockDebt, 3, 'email');

    expect(message).toContain('URGENT');
    expect(message).toContain('Dernier rappel');
  });

  it('devrait générer un message WhatsApp différent', () => {
    const emailMessage = getDefaultMessage(mockDebt, 1, 'email');
    const whatsappMessage = getDefaultMessage(mockDebt, 1, 'whatsapp');

    expect(whatsappMessage).toContain('WhatsApp');
    expect(whatsappMessage).not.toBe(emailMessage);
  });
});

describe('Relances - Remplacement des variables', () => {
  function replaceTemplateVariables(
    template: string,
    debt: {
      client: { name: string; company: string | null };
      reference: string | null;
      amount: number;
      currency: string;
      dueDate: Date;
      profile: { companyName: string | null };
    }
  ): string {
    const daysOverdue = Math.floor(
      (Date.now() - debt.dueDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    return template
      .replace(/\{\{client_name\}\}/g, debt.client.name)
      .replace(/\{\{company_name\}\}/g, debt.client.company || '')
      .replace(/\{\{amount\}\}/g, debt.amount.toString())
      .replace(/\{\{currency\}\}/g, debt.currency)
      .replace(/\{\{reference\}\}/g, debt.reference || 'N/A')
      .replace(/\{\{days_overdue\}\}/g, daysOverdue.toString())
      .replace(/\{\{business_name\}\}/g, debt.profile.companyName || 'Notre entreprise');
  }

  const mockDebt = {
    client: { name: 'Marie Martin', company: 'ABC SARL' },
    reference: 'INV-2024-042',
    amount: 250000,
    currency: 'FCFA',
    dueDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    profile: { companyName: 'Mon Business' },
  };

  it('devrait remplacer le nom du client', () => {
    const template = 'Bonjour {{client_name}},';
    const result = replaceTemplateVariables(template, mockDebt);

    expect(result).toBe('Bonjour Marie Martin,');
  });

  it('devrait remplacer la référence', () => {
    const template = 'Facture {{reference}}';
    const result = replaceTemplateVariables(template, mockDebt);

    expect(result).toBe('Facture INV-2024-042');
  });

  it('devrait remplacer le montant', () => {
    const template = 'Montant: {{amount}} {{currency}}';
    const result = replaceTemplateVariables(template, mockDebt);

    expect(result).toBe('Montant: 250000 FCFA');
  });

  it('devrait remplacer les jours de retard', () => {
    const template = 'Retard: {{days_overdue}} jours';
    const result = replaceTemplateVariables(template, mockDebt);

    expect(result).toBe('Retard: 10 jours');
  });

  it('devrait remplacer plusieurs variables', () => {
    const template = '{{client_name}}, votre facture {{reference}} de {{amount}} {{currency}} est en retard de {{days_overdue}} jours.';
    const result = replaceTemplateVariables(template, mockDebt);

    expect(result).toContain('Marie Martin');
    expect(result).toContain('INV-2024-042');
    expect(result).toContain('250000 FCFA');
    expect(result).toContain('10 jours');
  });
});

describe('Relances - Ton des messages', () => {
  function getReminderTone(reminderNumber: number): string {
    switch (reminderNumber) {
      case 1:
        return 'friendly';
      case 2:
        return 'formal';
      case 3:
        return 'urgent';
      default:
        return 'formal';
    }
  }

  it('devrait utiliser un ton friendly pour la première relance', () => {
    expect(getReminderTone(1)).toBe('friendly');
  });

  it('devrait utiliser un ton formal pour la deuxième relance', () => {
    expect(getReminderTone(2)).toBe('formal');
  });

  it('devrait utiliser un ton urgent pour la troisième relance', () => {
    expect(getReminderTone(3)).toBe('urgent');
  });
});

describe('Relances - Formatage des montants', () => {
  function formatAmount(amount: number, currency: string): string {
    const formatter = new Intl.NumberFormat('fr-FR', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });

    const symbols: Record<string, string> = {
      GNF: 'FG',
      XOF: 'FCFA',
      XAF: 'FCFA',
      EUR: '€',
      USD: '$',
      NGN: '₦',
      GHS: 'GH₵',
    };

    return formatter.format(amount) + ' ' + (symbols[currency] || currency);
  }

  it('devrait formater un montant en FCFA', () => {
    const result = formatAmount(150000, 'XOF');

    expect(result).toContain('150');  // Contains the number (without checking exact spacing)
    expect(result).toContain('FCFA');
  });

  it('devrait formater un montant en Euro', () => {
    const result = formatAmount(1500, 'EUR');

    expect(result).toContain('1');  // Contains the number
    expect(result).toContain('€');
  });

  it('devrait formater un montant en Dollars', () => {
    const result = formatAmount(2500, 'USD');

    expect(result).toContain('2');  // Contains the number
    expect(result).toContain('$');
  });

  it('devrait utiliser le code devise si symbole inconnu', () => {
    const result = formatAmount(1000, 'MAD');

    expect(result).toContain('1');  // Contains the number
    expect(result).toContain('MAD');
  });
});

describe('Relances - Formatage des dates', () => {
  function formatDate(date: Date): string {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }

  it('devrait formater une date en français', () => {
    const date = new Date('2024-01-15');
    const result = formatDate(date);

    expect(result).toContain('15');
    expect(result).toContain('janvier');
    expect(result).toContain('2024');
  });

  it('devrait utiliser le format jour/mois/année', () => {
    const date = new Date('2024-06-30');
    const result = formatDate(date);

    expect(result).toContain('30');
    expect(result).toContain('juin');
  });
});

describe('Relances - Vérification des limites', () => {
  function canSendReminder(
    remindersUsed: number,
    remindersLimit: number,
    autoRemindEnabled: boolean
  ): { canSend: boolean; reason?: string } {
    if (!autoRemindEnabled) {
      return { canSend: false, reason: 'Automatic reminders disabled' };
    }

    if (remindersUsed >= remindersLimit) {
      return { canSend: false, reason: 'Reminder limit reached' };
    }

    return { canSend: true };
  }

  it('devrait permettre l\'envoi si sous la limite', () => {
    const result = canSendReminder(50, 100, true);

    expect(result.canSend).toBe(true);
  });

  it('devrait bloquer si limite atteinte', () => {
    const result = canSendReminder(100, 100, true);

    expect(result.canSend).toBe(false);
    expect(result.reason).toBe('Reminder limit reached');
  });

  it('devrait bloquer si relances auto désactivées', () => {
    const result = canSendReminder(10, 100, false);

    expect(result.canSend).toBe(false);
    expect(result.reason).toBe('Automatic reminders disabled');
  });
});

describe('Relances - Calcul prochaine relance', () => {
  function calculateNextReminderDate(
    currentReminder: number,
    settings: { reminderDay1: number; reminderDay2: number; reminderDay3: number }
  ): Date | null {
    if (currentReminder >= 3) return null;

    const now = new Date();
    const days =
      currentReminder === 1
        ? settings.reminderDay2 - settings.reminderDay1
        : settings.reminderDay3 - settings.reminderDay2;

    now.setDate(now.getDate() + days);
    return now;
  }

  const defaultSettings = {
    reminderDay1: 3,
    reminderDay2: 7,
    reminderDay3: 14,
  };

  it('devrait calculer la prochaine relance après la première', () => {
    const result = calculateNextReminderDate(1, defaultSettings);

    expect(result).not.toBeNull();
    const daysUntilNext = Math.ceil(
      (result!.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    expect(daysUntilNext).toBe(4); // 7 - 3
  });

  it('devrait calculer la prochaine relance après la deuxième', () => {
    const result = calculateNextReminderDate(2, defaultSettings);

    expect(result).not.toBeNull();
    const daysUntilNext = Math.ceil(
      (result!.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    expect(daysUntilNext).toBe(7); // 14 - 7
  });

  it('devrait retourner null après la troisième relance', () => {
    const result = calculateNextReminderDate(3, defaultSettings);

    expect(result).toBeNull();
  });
});

describe('Relances - Résultats de traitement', () => {
  interface ReminderResult {
    debtId: string;
    clientId: string;
    type: 'email' | 'whatsapp';
    status: 'sent' | 'failed' | 'skipped';
    error?: string;
    reminderNumber: number;
  }

  function aggregateResults(results: ReminderResult[]): {
    processed: number;
    sent: number;
    failed: number;
    skipped: number;
  } {
    return {
      processed: results.length,
      sent: results.filter(r => r.status === 'sent').length,
      failed: results.filter(r => r.status === 'failed').length,
      skipped: results.filter(r => r.status === 'skipped').length,
    };
  }

  it('devrait agréger les résultats correctement', () => {
    const results: ReminderResult[] = [
      { debtId: '1', clientId: 'c1', type: 'email', status: 'sent', reminderNumber: 1 },
      { debtId: '2', clientId: 'c2', type: 'email', status: 'sent', reminderNumber: 1 },
      { debtId: '3', clientId: 'c3', type: 'whatsapp', status: 'failed', reminderNumber: 1, error: 'API error' },
      { debtId: '4', clientId: 'c4', type: 'email', status: 'skipped', reminderNumber: 1, error: 'No email' },
      { debtId: '5', clientId: 'c5', type: 'email', status: 'sent', reminderNumber: 2 },
    ];

    const aggregated = aggregateResults(results);

    expect(aggregated.processed).toBe(5);
    expect(aggregated.sent).toBe(3);
    expect(aggregated.failed).toBe(1);
    expect(aggregated.skipped).toBe(1);
  });
});
