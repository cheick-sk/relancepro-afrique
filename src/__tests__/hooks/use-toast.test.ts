/**
 * @jest-environment jsdom
 * 
 * Tests for useToast hook in src/hooks/use-toast.ts
 */

import { renderHook, act } from '@testing-library/react';
import { useToast } from '@/hooks/use-toast';

describe('useToast', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('initial state', () => {
    it('should start with empty toasts array', () => {
      const { result } = renderHook(() => useToast());

      expect(result.current.toasts).toHaveLength(0);
    });

    it('should provide toast function', () => {
      const { result } = renderHook(() => useToast());

      expect(result.current.toast).toBeDefined();
      expect(typeof result.current.toast).toBe('function');
    });

    it('should provide dismiss function', () => {
      const { result } = renderHook(() => useToast());

      expect(result.current.dismiss).toBeDefined();
      expect(typeof result.current.dismiss).toBe('function');
    });
  });

  describe('toast function', () => {
    it('should add a toast to the array', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ title: 'Test Toast' });
      });

      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0].title).toBe('Test Toast');
    });

    it('should generate unique id for each toast', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ title: 'Toast 1' });
        result.current.toast({ title: 'Toast 2' });
      });

      expect(result.current.toasts[0].id).not.toBe(result.current.toasts[1].id);
    });

    it('should return the toast id', () => {
      const { result } = renderHook(() => useToast());

      let toastId: string | undefined;
      act(() => {
        toastId = result.current.toast({ title: 'Test' });
      });

      expect(typeof toastId).toBe('string');
      expect(result.current.toasts[0].id).toBe(toastId);
    });

    it('should accept title', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ title: 'My Title' });
      });

      expect(result.current.toasts[0].title).toBe('My Title');
    });

    it('should accept description', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ description: 'My Description' });
      });

      expect(result.current.toasts[0].description).toBe('My Description');
    });

    it('should accept type', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ type: 'success' });
      });

      expect(result.current.toasts[0].type).toBe('success');
    });

    it('should support all toast types', () => {
      const types = ['default', 'success', 'error', 'warning'] as const;
      const { result } = renderHook(() => useToast());

      types.forEach((type) => {
        act(() => {
          result.current.toast({ type });
        });
      });

      expect(result.current.toasts).toHaveLength(4);
    });

    it('should auto-dismiss after 5 seconds', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ title: 'Test' });
      });

      expect(result.current.toasts).toHaveLength(1);

      act(() => {
        jest.advanceTimersByTime(5000);
      });

      expect(result.current.toasts).toHaveLength(0);
    });
  });

  describe('dismiss function', () => {
    it('should remove toast by id', () => {
      const { result } = renderHook(() => useToast());

      let toastId: string = '';
      act(() => {
        toastId = result.current.toast({ title: 'Test' }) || '';
      });

      expect(result.current.toasts).toHaveLength(1);

      act(() => {
        result.current.dismiss(toastId);
      });

      expect(result.current.toasts).toHaveLength(0);
    });

    it('should not remove other toasts', () => {
      const { result } = renderHook(() => useToast());

      let id1: string = '';
      let id2: string = '';

      act(() => {
        id1 = result.current.toast({ title: 'Toast 1' }) || '';
        id2 = result.current.toast({ title: 'Toast 2' }) || '';
      });

      expect(result.current.toasts).toHaveLength(2);

      act(() => {
        result.current.dismiss(id1);
      });

      expect(result.current.toasts).toHaveLength(1);
      expect(result.current.toasts[0].id).toBe(id2);
    });

    it('should handle dismissing non-existent toast id', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ title: 'Test' });
      });

      expect(result.current.toasts).toHaveLength(1);

      act(() => {
        result.current.dismiss('non-existent-id');
      });

      expect(result.current.toasts).toHaveLength(1);
    });
  });

  describe('multiple toasts', () => {
    it('should handle multiple toasts', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ title: 'First' });
        result.current.toast({ title: 'Second' });
        result.current.toast({ title: 'Third' });
      });

      expect(result.current.toasts).toHaveLength(3);
    });

    it('should maintain toast order', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ title: 'First' });
        result.current.toast({ title: 'Second' });
        result.current.toast({ title: 'Third' });
      });

      expect(result.current.toasts[0].title).toBe('First');
      expect(result.current.toasts[1].title).toBe('Second');
      expect(result.current.toasts[2].title).toBe('Third');
    });

    it('should dismiss correct toast from middle', () => {
      const { result } = renderHook(() => useToast());

      let ids: string[] = [];
      act(() => {
        ids.push(result.current.toast({ title: 'First' }) || '');
        ids.push(result.current.toast({ title: 'Second' }) || '');
        ids.push(result.current.toast({ title: 'Third' }) || '');
      });

      act(() => {
        result.current.dismiss(ids[1]);
      });

      expect(result.current.toasts).toHaveLength(2);
      expect(result.current.toasts[0].title).toBe('First');
      expect(result.current.toasts[1].title).toBe('Third');
    });
  });

  describe('edge cases', () => {
    it('should handle toast with no options', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({});
      });

      expect(result.current.toasts).toHaveLength(1);
    });

    it('should handle empty options', () => {
      const { result } = renderHook(() => useToast());

      act(() => {
        result.current.toast({ title: undefined, description: undefined, type: undefined });
      });

      expect(result.current.toasts).toHaveLength(1);
    });
  });
});
