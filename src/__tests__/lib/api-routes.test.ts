/**
 * Tests unitaires pour les API Routes critiques
 * RelancePro Africa - Tests des endpoints REST
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';

// Mock NextRequest
function createMockRequest(options: {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  url?: string;
} = {}): NextRequest {
  const { method = 'GET', body, headers = {}, url = 'http://localhost:3000/api/test' } = options;

  return {
    method,
    headers: new Headers(headers),
    json: async () => body,
    text: async () => JSON.stringify(body),
    url,
  } as unknown as NextRequest;
}

// Response helpers
function createSuccessResponse(data: unknown, status = 200) {
  return {
    status,
    data,
    ok: status >= 200 && status < 300,
  };
}

function createErrorResponse(message: string, status = 400) {
  return {
    status,
    error: message,
    ok: false,
  };
}

describe('API Response Helpers', () => {
  it('devrait créer une réponse de succès', () => {
    const data = { id: '1', name: 'Test' };
    const response = createSuccessResponse(data);

    expect(response.status).toBe(200);
    expect(response.data).toEqual(data);
    expect(response.ok).toBe(true);
  });

  it('devrait créer une réponse de succès avec statut personnalisé', () => {
    const response = createSuccessResponse({ created: true }, 201);

    expect(response.status).toBe(201);
    expect(response.ok).toBe(true);
  });

  it('devrait créer une réponse d\'erreur', () => {
    const response = createErrorResponse('Not found', 404);

    expect(response.status).toBe(404);
    expect(response.error).toBe('Not found');
    expect(response.ok).toBe(false);
  });
});

describe('API Request Validation', () => {
  // Client validation function (matching API implementation)
  function validateClientData(data: unknown): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data || typeof data !== 'object') {
      return { valid: false, errors: ['Invalid request body'] };
    }

    const client = data as Record<string, unknown>;

    if (!client.name || typeof client.name !== 'string') {
      errors.push('Name is required');
    } else if (client.name.length < 2) {
      errors.push('Name must be at least 2 characters');
    }

    if (!client.email || typeof client.email !== 'string') {
      errors.push('Email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email)) {
      errors.push('Invalid email format');
    }

    if (client.phone && typeof client.phone === 'string') {
      if (!/^\+?[0-9]{8,15}$/.test(client.phone.replace(/[\s-]/g, ''))) {
        errors.push('Invalid phone format');
      }
    }

    return { valid: errors.length === 0, errors };
  }

  it('devrait valider un client complet', () => {
    const result = validateClientData({
      name: 'Test Client',
      email: 'test@example.com',
      phone: '+221771234567',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('devrait rejeter un client sans nom', () => {
    const result = validateClientData({
      email: 'test@example.com',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Name is required');
  });

  it('devrait rejeter un client sans email', () => {
    const result = validateClientData({
      name: 'Test',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Email is required');
  });

  it('devrait rejeter un email invalide', () => {
    const result = validateClientData({
      name: 'Test',
      email: 'invalid-email',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Invalid email format');
  });

  it('devrait rejeter un téléphone invalide', () => {
    const result = validateClientData({
      name: 'Test',
      email: 'test@example.com',
      phone: '123', // Too short
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Invalid phone format');
  });

  it('devrait rejeter un nom trop court', () => {
    const result = validateClientData({
      name: 'X',
      email: 'test@example.com',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Name must be at least 2 characters');
  });

  it('devrait rejeter un body vide', () => {
    const result = validateClientData(null);

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Invalid request body');
  });
});

describe('API Debt Validation', () => {
  function validateDebtData(data: unknown): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data || typeof data !== 'object') {
      return { valid: false, errors: ['Invalid request body'] };
    }

    const debt = data as Record<string, unknown>;

    if (!debt.clientId || typeof debt.clientId !== 'string') {
      errors.push('Client ID is required');
    }

    if (!debt.amount || typeof debt.amount !== 'number') {
      errors.push('Amount is required and must be a number');
    } else if (debt.amount <= 0) {
      errors.push('Amount must be greater than 0');
    }

    if (!debt.dueDate) {
      errors.push('Due date is required');
    } else {
      const dueDate = new Date(debt.dueDate as string);
      if (isNaN(dueDate.getTime())) {
        errors.push('Invalid due date format');
      }
    }

    if (debt.currency && typeof debt.currency !== 'string') {
      errors.push('Currency must be a string');
    }

    return { valid: errors.length === 0, errors };
  }

  it('devrait valider une dette complète', () => {
    const result = validateDebtData({
      clientId: 'client-1',
      amount: 50000,
      dueDate: '2024-12-31',
      currency: 'FCFA',
      description: 'Test debt',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('devrait rejeter une dette sans clientId', () => {
    const result = validateDebtData({
      amount: 50000,
      dueDate: '2024-12-31',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Client ID is required');
  });

  it('devrait rejeter une dette sans montant', () => {
    const result = validateDebtData({
      clientId: 'client-1',
      dueDate: '2024-12-31',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Amount is required and must be a number');
  });

  it('devrait rejeter un montant négatif', () => {
    const result = validateDebtData({
      clientId: 'client-1',
      amount: -100,
      dueDate: '2024-12-31',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Amount must be greater than 0');
  });

  it('devrait rejeter une date invalide', () => {
    const result = validateDebtData({
      clientId: 'client-1',
      amount: 50000,
      dueDate: 'invalid-date',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Invalid due date format');
  });
});

describe('API Pagination', () => {
  interface PaginationParams {
    page?: number;
    limit?: number;
  }

  function parsePagination(params: PaginationParams): { skip: number; take: number; page: number } {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 10));

    return {
      skip: (page - 1) * limit,
      take: limit,
      page,
    };
  }

  it('devrait utiliser les valeurs par défaut', () => {
    const result = parsePagination({});

    expect(result.page).toBe(1);
    expect(result.skip).toBe(0);
    expect(result.take).toBe(10);
  });

  it('devrait calculer le skip correctement', () => {
    const result = parsePagination({ page: 3, limit: 20 });

    expect(result.page).toBe(3);
    expect(result.skip).toBe(40); // (3-1) * 20
    expect(result.take).toBe(20);
  });

  it('devrait plafonner la limite à 100', () => {
    const result = parsePagination({ limit: 200 });

    expect(result.take).toBe(100);
  });

  it('devrait gérer une page négative', () => {
    const result = parsePagination({ page: -5 });

    expect(result.page).toBe(1);
    expect(result.skip).toBe(0);
  });

  it('devrait gérer une limite de 0', () => {
    const result = parsePagination({ limit: 0 });

    // 0 is falsy, so default of 10 is used
    expect(result.take).toBe(10);
  });
});

describe('API Date Range Filter', () => {
  interface DateRange {
    startDate?: string;
    endDate?: string;
  }

  function parseDateRange(range: DateRange): { start: Date | null; end: Date | null; valid: boolean } {
    let start: Date | null = null;
    let end: Date | null = null;
    let valid = true;

    if (range.startDate) {
      start = new Date(range.startDate);
      if (isNaN(start.getTime())) valid = false;
    }

    if (range.endDate) {
      end = new Date(range.endDate);
      if (isNaN(end.getTime())) valid = false;
    }

    if (start && end && start > end) {
      valid = false;
    }

    return { start, end, valid };
  }

  it('devrait parser des dates valides', () => {
    const result = parseDateRange({
      startDate: '2024-01-01',
      endDate: '2024-12-31',
    });

    expect(result.valid).toBe(true);
    expect(result.start).not.toBeNull();
    expect(result.end).not.toBeNull();
  });

  it('devrait retourner null pour des dates manquantes', () => {
    const result = parseDateRange({});

    expect(result.start).toBeNull();
    expect(result.end).toBeNull();
    expect(result.valid).toBe(true);
  });

  it('devrait rejeter une plage inversée', () => {
    const result = parseDateRange({
      startDate: '2024-12-31',
      endDate: '2024-01-01',
    });

    expect(result.valid).toBe(false);
  });

  it('devrait rejeter une date invalide', () => {
    const result = parseDateRange({
      startDate: 'invalid',
    });

    expect(result.valid).toBe(false);
  });
});

describe('API Error Handling', () => {
  function handleError(error: unknown): { message: string; status: number } {
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return { message: error.message, status: 404 };
      }
      if (error.message.includes('unauthorized') || error.message.includes('forbidden')) {
        return { message: 'Unauthorized', status: 401 };
      }
      if (error.message.includes('duplicate') || error.message.includes('already exists')) {
        return { message: error.message, status: 409 };
      }
      return { message: error.message, status: 400 };
    }

    return { message: 'Internal server error', status: 500 };
  }

  it('devrait gérer les erreurs not found', () => {
    const error = new Error('Client not found');
    const result = handleError(error);

    expect(result.status).toBe(404);
    expect(result.message).toBe('Client not found');
  });

  it('devrait gérer les erreurs d\'authentification', () => {
    const error = new Error('User unauthorized');
    const result = handleError(error);

    expect(result.status).toBe(401);
    expect(result.message).toBe('Unauthorized');
  });

  it('devrait gérer les erreurs de duplication', () => {
    const error = new Error('Email already exists');
    const result = handleError(error);

    expect(result.status).toBe(409);
    expect(result.message).toBe('Email already exists');
  });

  it('devrait gérer les erreurs génériques', () => {
    const error = new Error('Something went wrong');
    const result = handleError(error);

    expect(result.status).toBe(400);
    expect(result.message).toBe('Something went wrong');
  });

  it('devrait gérer les erreurs non-Error', () => {
    const result = handleError('string error');

    expect(result.status).toBe(500);
    expect(result.message).toBe('Internal server error');
  });

  it('devrait gérer null/undefined', () => {
    expect(handleError(null).status).toBe(500);
    expect(handleError(undefined).status).toBe(500);
  });
});

describe('API Authentication Check', () => {
  function checkAuth(session: { user?: { id: string } } | null): { authenticated: boolean; userId?: string } {
    if (!session?.user?.id) {
      return { authenticated: false };
    }
    return { authenticated: true, userId: session.user.id };
  }

  it('devrait retourner authenticated false sans session', () => {
    const result = checkAuth(null);
    expect(result.authenticated).toBe(false);
    expect(result.userId).toBeUndefined();
  });

  it('devrait retourner authenticated false sans user', () => {
    const result = checkAuth({});
    expect(result.authenticated).toBe(false);
  });

  it('devrait retourner authenticated true avec session valide', () => {
    const result = checkAuth({ user: { id: 'user-1' } });
    expect(result.authenticated).toBe(true);
    expect(result.userId).toBe('user-1');
  });
});
