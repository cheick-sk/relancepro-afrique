/**
 * Tests for configuration utilities
 */
import {
  config,
  formatCurrencyAmount,
  getFormattedPrice,
  getDefaultCurrency,
} from '@/lib/config';

describe('Config', () => {
  describe('config object', () => {
    it('should have correct app name', () => {
      expect(config.appName).toBe('RelancePro Afrique');
    });

    it('should have default currency', () => {
      expect(config.defaultCurrency).toBe('GNF');
    });

    it('should have supported currencies', () => {
      expect(config.currencies).toContain('GNF');
      expect(config.currencies).toContain('XOF');
      expect(config.currencies).toContain('XAF');
      expect(config.currencies).toContain('USD');
      expect(config.currencies).toContain('EUR');
    });

    it('should have pricing for all plans', () => {
      expect(config.pricing).toHaveProperty('starter');
      expect(config.pricing).toHaveProperty('business');
      expect(config.pricing).toHaveProperty('enterprise');
    });

    it('should have increasing prices for plans', () => {
      expect(config.pricing.starter.price).toBeLessThan(config.pricing.business.price);
      expect(config.pricing.business.price).toBeLessThan(config.pricing.enterprise.price);
    });

    it('should have supported countries', () => {
      expect(config.supportedCountries.length).toBeGreaterThan(0);
    });

    it('should have correct structure for countries', () => {
      config.supportedCountries.forEach((country) => {
        expect(country).toHaveProperty('code');
        expect(country).toHaveProperty('name');
        expect(country).toHaveProperty('phoneCode');
        expect(country).toHaveProperty('currency');
      });
    });

    it('should include Guinea as first country', () => {
      expect(config.supportedCountries[0].code).toBe('GN');
      expect(config.supportedCountries[0].name).toBe('Guinée');
    });
  });

  describe('formatCurrencyAmount', () => {
    it('should format GNF currency correctly', () => {
      const result = formatCurrencyAmount(100000, 'GNF');
      expect(result).toContain('100');
      // GNF may be formatted as FG (Franc Guinéen) in fr-GN locale
      expect(result).toMatch(/FG|GNF/);
    });

    it('should format EUR currency correctly', () => {
      const result = formatCurrencyAmount(1000, 'EUR');
      expect(result).toContain('1');
      expect(result).toContain('€');
    });

    it('should format USD currency correctly', () => {
      const result = formatCurrencyAmount(1000, 'USD');
      expect(result).toContain('$');
    });

    it('should use default currency when not specified', () => {
      const result = formatCurrencyAmount(50000);
      // Default is GNF
      expect(result).toMatch(/FG|GNF/);
    });

    it('should handle zero amount', () => {
      const result = formatCurrencyAmount(0, 'GNF');
      expect(result).toContain('0');
    });

    it('should handle large amounts', () => {
      const result = formatCurrencyAmount(1000000000, 'GNF');
      expect(result).toContain('1');
    });

    it('should use minimumFractionDigits 0', () => {
      // GNF doesn't have decimal places
      const result = formatCurrencyAmount(1000, 'GNF');
      expect(result).not.toContain('.00');
    });
  });

  describe('getFormattedPrice', () => {
    it('should format price in GNF (Franc Guinéen)', () => {
      const result = getFormattedPrice(50000);
      // GNF is formatted as "FG" (Franc Guinéen) in fr-GN locale
      expect(result).toContain('50');  // Contains the number
      expect(result).toMatch(/FG|GNF/);  // Contains currency indicator
    });

    it('should handle starter plan price', () => {
      const result = getFormattedPrice(config.pricing.starter.price);
      expect(result).toContain('50');
    });

    it('should handle business plan price', () => {
      const result = getFormattedPrice(config.pricing.business.price);
      expect(result).toContain('150');
    });
  });

  describe('getDefaultCurrency', () => {
    it('should return GNF as default currency', () => {
      expect(getDefaultCurrency()).toBe('GNF');
    });
  });
});
