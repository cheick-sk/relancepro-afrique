/**
 * Tests for export service in src/lib/services/export.ts
 */

import {
  exportToExcel,
  exportAllToExcel,
  exportToPDF,
  getExportFilename,
  getMimeType,
  ExportType,
  ExportOptions,
} from '@/lib/services/export';

describe('exportToExcel', () => {
  it('should return a Buffer', async () => {
    const data = [{ id: 1, name: 'Test' }];
    const result = await exportToExcel(data, 'test');

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle empty data', async () => {
    const result = await exportToExcel([], 'test');

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should accept export options', async () => {
    const options: ExportOptions = {
      type: 'clients',
      format: 'xlsx',
    };

    const result = await exportToExcel([], 'test', options);

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle date range in options', async () => {
    const options: ExportOptions = {
      type: 'debts',
      format: 'xlsx',
      dateRange: {
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31'),
      },
    };

    const result = await exportToExcel([], 'test', options);

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle filters in options', async () => {
    const options: ExportOptions = {
      type: 'clients',
      format: 'xlsx',
      filters: { status: 'active' },
    };

    const result = await exportToExcel([], 'test', options);

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle various data types', async () => {
    const complexData = [
      { id: 1, name: 'Test', amount: 100.50, date: new Date(), active: true },
      { id: 2, name: 'Test 2', amount: 200, date: new Date(), active: false },
    ];

    const result = await exportToExcel(complexData, 'test');

    expect(result).toBeInstanceOf(Buffer);
  });
});

describe('exportAllToExcel', () => {
  it('should return a Buffer', async () => {
    const options: ExportOptions = {
      type: 'all',
      format: 'xlsx',
    };

    const result = await exportAllToExcel(options);

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle different export types', async () => {
    const types: ExportType[] = ['clients', 'debts', 'payments', 'reminders', 'all'];

    for (const type of types) {
      const result = await exportAllToExcel({ type, format: 'xlsx' });
      expect(result).toBeInstanceOf(Buffer);
    }
  });

  it('should handle different formats', async () => {
    const formats = ['xlsx', 'csv', 'pdf'] as const;

    for (const format of formats) {
      const result = await exportAllToExcel({ type: 'clients', format });
      expect(result).toBeInstanceOf(Buffer);
    }
  });
});

describe('exportToPDF', () => {
  it('should return a Buffer', async () => {
    const data = [{ id: 1, name: 'Test' }];
    const result = await exportToPDF(data, 'test');

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle empty data', async () => {
    const result = await exportToPDF([], 'test');

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should accept export options', async () => {
    const options: ExportOptions = {
      type: 'invoices',
      format: 'pdf',
    };

    const result = await exportToPDF([], 'test', options);

    expect(result).toBeInstanceOf(Buffer);
  });

  it('should handle complex data structures', async () => {
    const data = [
      {
        client: { name: 'Client 1', email: 'client@test.com' },
        debts: [
          { amount: 1000, status: 'pending' },
          { amount: 2000, status: 'paid' },
        ],
      },
    ];

    const result = await exportToPDF(data, 'test');

    expect(result).toBeInstanceOf(Buffer);
  });
});

describe('getExportFilename', () => {
  it('should generate filename with correct format', () => {
    const result = getExportFilename('clients', 'xlsx');

    expect(result).toMatch(/^relancepro_clients_\d{4}-\d{2}-\d{2}\.xlsx$/);
  });

  it('should include correct export type', () => {
    const types: ExportType[] = ['clients', 'debts', 'payments', 'reminders', 'all'];

    types.forEach((type) => {
      const result = getExportFilename(type, 'xlsx');
      expect(result).toContain(type);
    });
  });

  it('should include correct extension', () => {
    const formats = ['xlsx', 'csv', 'pdf'];

    formats.forEach((format) => {
      const result = getExportFilename('clients', format);
      expect(result).toMatch(new RegExp(`\\.${format}$`));
    });
  });

  it('should include current date', () => {
    const today = new Date().toISOString().split('T')[0];
    const result = getExportFilename('clients', 'xlsx');

    expect(result).toContain(today);
  });

  it('should handle different export types', () => {
    expect(getExportFilename('clients', 'xlsx')).toContain('clients');
    expect(getExportFilename('debts', 'csv')).toContain('debts');
    expect(getExportFilename('payments', 'pdf')).toContain('payments');
  });
});

describe('getMimeType', () => {
  it('should return correct MIME type for xlsx', () => {
    const result = getMimeType('xlsx');

    expect(result).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  });

  it('should return correct MIME type for csv', () => {
    const result = getMimeType('csv');

    expect(result).toBe('text/csv');
  });

  it('should return correct MIME type for pdf', () => {
    const result = getMimeType('pdf');

    expect(result).toBe('application/pdf');
  });

  it('should return default MIME type for unknown format', () => {
    const result = getMimeType('unknown');

    expect(result).toBe('application/octet-stream');
  });

  it('should handle empty string', () => {
    const result = getMimeType('');

    expect(result).toBe('application/octet-stream');
  });

  it('should be case-sensitive', () => {
    // The function uses exact string matching
    const result = getMimeType('XLSX');

    expect(result).toBe('application/octet-stream');
  });
});

describe('ExportOptions type', () => {
  it('should accept valid options', () => {
    const options: ExportOptions = {
      type: 'clients',
      format: 'xlsx',
    };

    expect(options.type).toBe('clients');
    expect(options.format).toBe('xlsx');
  });

  it('should accept date range', () => {
    const options: ExportOptions = {
      type: 'debts',
      format: 'csv',
      dateRange: {
        start: new Date('2024-01-01'),
        end: new Date('2024-12-31'),
      },
    };

    expect(options.dateRange).toBeDefined();
  });

  it('should accept filters', () => {
    const options: ExportOptions = {
      type: 'clients',
      format: 'xlsx',
      filters: {
        status: 'active',
        minAmount: 1000,
      },
    };

    expect(options.filters).toBeDefined();
  });
});
