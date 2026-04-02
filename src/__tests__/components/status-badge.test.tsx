/**
 * Tests for StatusBadge component in src/components/shared/status-badge.tsx
 */

import { render, screen } from '@testing-library/react';
import { StatusBadge, formatCurrency, formatDate, getDaysOverdue } from '@/components/shared/status-badge';

describe('StatusBadge Component', () => {
  describe('client status badges', () => {
    it('should render active client status', () => {
      render(<StatusBadge status="active" type="client" />);

      expect(screen.getByText('Actif')).toBeInTheDocument();
    });

    it('should render inactive client status', () => {
      render(<StatusBadge status="inactive" type="client" />);

      expect(screen.getByText('Inactif')).toBeInTheDocument();
    });

    it('should render blacklisted client status', () => {
      render(<StatusBadge status="blacklisted" type="client" />);

      expect(screen.getByText('Liste noire')).toBeInTheDocument();
    });

    it('should have correct styles for active status', () => {
      render(<StatusBadge status="active" type="client" />);

      const badge = screen.getByText('Actif');
      expect(badge.className).toMatch(/green/);
    });

    it('should have correct styles for blacklisted status', () => {
      render(<StatusBadge status="blacklisted" type="client" />);

      const badge = screen.getByText('Liste noire');
      expect(badge.className).toMatch(/red/);
    });
  });

  describe('debt status badges', () => {
    it('should render pending debt status', () => {
      render(<StatusBadge status="pending" type="debt" />);

      expect(screen.getByText('En attente')).toBeInTheDocument();
    });

    it('should render paid debt status', () => {
      render(<StatusBadge status="paid" type="debt" />);

      expect(screen.getByText('Payée')).toBeInTheDocument();
    });

    it('should render partial debt status', () => {
      render(<StatusBadge status="partial" type="debt" />);

      expect(screen.getByText('Partielle')).toBeInTheDocument();
    });

    it('should render disputed debt status', () => {
      render(<StatusBadge status="disputed" type="debt" />);

      expect(screen.getByText('Contestée')).toBeInTheDocument();
    });

    it('should render cancelled debt status', () => {
      render(<StatusBadge status="cancelled" type="debt" />);

      expect(screen.getByText('Annulée')).toBeInTheDocument();
    });

    it('should have correct styles for pending status', () => {
      render(<StatusBadge status="pending" type="debt" />);

      const badge = screen.getByText('En attente');
      expect(badge.className).toMatch(/yellow/);
    });

    it('should have correct styles for paid status', () => {
      render(<StatusBadge status="paid" type="debt" />);

      const badge = screen.getByText('Payée');
      expect(badge.className).toMatch(/green/);
    });

    it('should have correct styles for partial status', () => {
      render(<StatusBadge status="partial" type="debt" />);

      const badge = screen.getByText('Partielle');
      expect(badge.className).toMatch(/blue/);
    });

    it('should have correct styles for disputed status', () => {
      render(<StatusBadge status="disputed" type="debt" />);

      const badge = screen.getByText('Contestée');
      expect(badge.className).toMatch(/orange/);
    });
  });

  describe('badge structure', () => {
    it('should render as a badge element', () => {
      render(<StatusBadge status="active" type="client" />);

      const badge = screen.getByText('Actif');
      expect(badge.tagName.toLowerCase()).toBe('span');
    });
  });
});

describe('formatCurrency helper', () => {
  it('should format currency with XOF default', () => {
    const result = formatCurrency(100000);

    expect(result).toContain('100');
    // French locale shows "F CFA" for XOF
    expect(result).toMatch(/CFA|XOF/);
  });

  it('should format GNF currency', () => {
    const result = formatCurrency(50000, 'GNF');

    expect(result).toContain('50');
  });

  it('should format USD currency', () => {
    const result = formatCurrency(100, 'USD');

    expect(result).toContain('$');
    expect(result).toContain('100');
  });

  it('should format EUR currency', () => {
    const result = formatCurrency(100, 'EUR');

    expect(result).toContain('€');
    expect(result).toContain('100');
  });

  it('should handle zero amount', () => {
    const result = formatCurrency(0, 'XOF');

    expect(result).toContain('0');
  });

  it('should handle large amounts', () => {
    const result = formatCurrency(1000000000, 'XOF');

    expect(result).toContain('1');
    expect(result).toContain('000');
  });

  it('should use French locale formatting', () => {
    const result = formatCurrency(1234567, 'XOF');

    // French locale uses spaces as thousand separators
    expect(result).toMatch(/1\s*234\s*567/);
  });

  it('should have no decimal places', () => {
    const result = formatCurrency(123.45, 'XOF');

    // Should not show decimal places
    expect(result).not.toContain('.45');
  });
});

describe('formatDate helper', () => {
  it('should format date in French locale', () => {
    const date = new Date('2024-01-15');
    const result = formatDate(date);

    expect(result).toContain('janv');
    expect(result).toContain('2024');
  });

  it('should handle string date input', () => {
    const result = formatDate('2024-06-20');

    expect(result).toContain('juin');
    expect(result).toContain('2024');
  });

  it('should format with day, month, year', () => {
    const date = new Date('2024-03-15');
    const result = formatDate(date);

    expect(result).toContain('15');
    expect(result).toContain('mars');
    expect(result).toContain('2024');
  });

  it('should handle Date object input', () => {
    const date = new Date(2024, 11, 25); // December 25, 2024
    const result = formatDate(date);

    expect(result).toContain('déc');
    expect(result).toContain('25');
    expect(result).toContain('2024');
  });
});

describe('getDaysOverdue helper', () => {
  it('should return 0 for future dates', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30); // 30 days in future

    const result = getDaysOverdue(futureDate);

    expect(result).toBe(0);
  });

  it('should return correct days for past dates', () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 10); // 10 days ago

    const result = getDaysOverdue(pastDate);

    expect(result).toBe(10);
  });

  it('should return 0 for today', () => {
    const today = new Date();

    const result = getDaysOverdue(today);

    expect(result).toBe(0);
  });

  it('should handle string date input', () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);
    const dateString = pastDate.toISOString();

    const result = getDaysOverdue(dateString);

    // Allow for 5-6 days due to time rounding with Math.ceil
    expect(result).toBeGreaterThanOrEqual(5);
    expect(result).toBeLessThanOrEqual(6);
  });

  it('should handle very old dates', () => {
    const oldDate = new Date();
    oldDate.setFullYear(oldDate.getFullYear() - 1); // 1 year ago

    const result = getDaysOverdue(oldDate);

    expect(result).toBeGreaterThan(360);
    expect(result).toBeLessThan(370);
  });

  it('should handle yesterday', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const result = getDaysOverdue(yesterday);

    expect(result).toBe(1);
  });
});
