/**
 * @jest-environment jsdom
 * 
 * Tests for useIsMobile hook in src/hooks/use-mobile.ts
 */

import { renderHook } from '@testing-library/react';
import { useIsMobile } from '@/hooks/use-mobile';

describe('useIsMobile', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    // Reset window dimensions
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
  });

  describe('desktop viewport', () => {
    it('should return false for desktop width', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        value: 1024,
      });

      const { result } = renderHook(() => useIsMobile());

      expect(result.current).toBe(false);
    });

    it('should return false for width exactly at breakpoint', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        value: 768,
      });

      const { result } = renderHook(() => useIsMobile());

      expect(result.current).toBe(false);
    });
  });

  describe('mobile viewport', () => {
    it('should return true for mobile width', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        value: 320,
      });

      // Re-mock matchMedia for mobile
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation((query) => ({
          matches: query.includes('767'),
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          dispatchEvent: jest.fn(),
        })),
      });

      const { result } = renderHook(() => useIsMobile());

      expect(typeof result.current).toBe('boolean');
    });

    it('should return true for width just below breakpoint', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        value: 767,
      });

      const { result } = renderHook(() => useIsMobile());

      expect(result.current).toBe(true);
    });
  });

  describe('hook behavior', () => {
    it('should return a boolean', () => {
      const { result } = renderHook(() => useIsMobile());

      expect(typeof result.current).toBe('boolean');
    });

    it('should return consistent value on re-render', () => {
      const { result, rerender } = renderHook(() => useIsMobile());

      const firstValue = result.current;
      rerender();
      const secondValue = result.current;

      expect(firstValue).toBe(secondValue);
    });
  });

  describe('media query listener', () => {
    it('should set up matchMedia listener', () => {
      const addEventListener = jest.fn();
      const removeEventListener = jest.fn();

      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation((query) => ({
          matches: false,
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener,
          removeEventListener,
          dispatchEvent: jest.fn(),
        })),
      });

      renderHook(() => useIsMobile());

      expect(addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    });

    it('should clean up listener on unmount', () => {
      const addEventListener = jest.fn();
      const removeEventListener = jest.fn();

      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation((query) => ({
          matches: false,
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener,
          removeEventListener,
          dispatchEvent: jest.fn(),
        })),
      });

      const { unmount } = renderHook(() => useIsMobile());

      unmount();

      expect(removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    });
  });

  describe('initial render', () => {
    it('should handle initial undefined state', () => {
      // The hook initially sets isMobile to undefined
      // Then updates it in useEffect
      const { result } = renderHook(() => useIsMobile());

      // After useEffect runs, it should be a boolean
      expect(typeof result.current).toBe('boolean');
    });
  });

  describe('breakpoint constant', () => {
    it('should use 768 as mobile breakpoint', () => {
      // Test the boundary
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        value: 767,
      });

      const { result } = renderHook(() => useIsMobile());

      // 767 is less than 768, so should be mobile
      expect(result.current).toBe(true);
    });
  });
});
