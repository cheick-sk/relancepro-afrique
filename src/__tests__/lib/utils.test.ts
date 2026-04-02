/**
 * Tests for utility functions
 */
import { cn } from '@/lib/utils';

describe('Utils', () => {
  describe('cn (className merge utility)', () => {
    it('should merge class names correctly', () => {
      const result = cn('foo', 'bar');
      expect(result).toBe('foo bar');
    });

    it('should handle conditional classes', () => {
      const result = cn('base', true && 'included', false && 'excluded');
      expect(result).toBe('base included');
    });

    it('should merge Tailwind classes correctly', () => {
      // twMerge should deduplicate conflicting classes
      const result = cn('px-2 py-1', 'px-4');
      expect(result).toContain('py-1');
      expect(result).toContain('px-4');
      expect(result).not.toContain('px-2');
    });

    it('should handle undefined values', () => {
      const result = cn('foo', undefined, 'bar');
      expect(result).toBe('foo bar');
    });

    it('should handle null values', () => {
      const result = cn('foo', null, 'bar');
      expect(result).toBe('foo bar');
    });

    it('should handle empty strings', () => {
      const result = cn('foo', '', 'bar');
      expect(result).toBe('foo bar');
    });

    it('should handle arrays of classes', () => {
      const result = cn(['foo', 'bar'], 'baz');
      expect(result).toBe('foo bar baz');
    });

    it('should handle objects with boolean values', () => {
      const result = cn({
        active: true,
        disabled: false,
        primary: true,
      });
      expect(result).toContain('active');
      expect(result).toContain('primary');
      expect(result).not.toContain('disabled');
    });

    it('should handle complex Tailwind conflicts', () => {
      const result = cn('text-red-500', 'text-blue-500');
      // Last one wins
      expect(result).toBe('text-blue-500');
    });

    it('should handle no arguments', () => {
      const result = cn();
      expect(result).toBe('');
    });
  });
});
