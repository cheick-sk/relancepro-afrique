/**
 * @jest-environment jsdom
 * 
 * Tests for usePermissions hook in src/hooks/use-permissions.ts
 */

import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { renderHook, waitFor, act } from '@testing-library/react';
import { usePermissions } from '@/hooks/use-permissions';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('usePermissions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('should start with loading state', () => {
      mockFetch.mockImplementation(() => new Promise(() => {})); // Never resolves

      const { result } = renderHook(() => usePermissions());

      expect(result.current.isLoading).toBe(true);
      expect(result.current.teamRole).toBeNull();
      expect(result.current.permissions).toEqual([]);
      expect(result.current.error).toBeNull();
    });

    it('should provide all helper functions', () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ user: null }),
      });

      const { result } = renderHook(() => usePermissions());

      expect(typeof result.current.can).toBe('function');
      expect(typeof result.current.isRole).toBe('function');
      expect(typeof result.current.canManage).toBe('function');
      expect(typeof result.current.refresh).toBe('function');
    });
  });

  describe('successful session fetch', () => {
    it('should set teamRole and permissions on successful fetch', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'admin',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.teamRole).toBe('admin');
      expect(result.current.permissions.length).toBeGreaterThan(0);
    });

    it('should handle owner role', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'owner',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isOwner).toBe(true);
      expect(result.current.isAdmin).toBe(false);
    });

    it('should handle admin role', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'admin',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isAdmin).toBe(true);
      expect(result.current.isOwner).toBe(false);
    });

    it('should handle manager role', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'manager',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isManager).toBe(true);
    });

    it('should handle member role', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'member',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Note: isAgent checks for "agent" role, but the role is "member"
      expect(result.current.teamRole).toBe('member');
    });

    it('should handle viewer role', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'viewer',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isViewer).toBe(true);
    });

    it('should handle user without teamRole', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // When teamRole is undefined/null, the hook sets it to the value from session
      expect(result.current.permissions).toEqual([]);
    });
  });

  describe('failed session fetch', () => {
    it('should handle failed fetch', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBe('Failed to fetch session');
    });

    it('should handle network error', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBe('Network error');
    });

    it('should handle unknown error', async () => {
      mockFetch.mockRejectedValue('Unknown error');

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBe('Failed to load permissions');
    });
  });

  describe('can function', () => {
    it('should return true when user has permission (owner)', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'owner',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Owner has all permissions
      expect(result.current.can('view_clients')).toBe(true);
      expect(result.current.can('any_permission')).toBe(true);
    });

    it('should return true for permissions in ROLES_INFO', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'admin',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Admin has manage_clients in ROLES_INFO
      expect(result.current.can('manage_clients')).toBe(true);
      expect(result.current.can('manage_team')).toBe(true);
    });

    it('should return false when user lacks permission', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'viewer',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.can('manage_clients')).toBe(false);
    });

    it('should return false when no team role', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: null,
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.can('view_clients')).toBe(false);
    });
  });

  describe('isRole function', () => {
    it('should return true when role matches', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'admin',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isRole('admin')).toBe(true);
      expect(result.current.isRole('owner')).toBe(false);
    });

    it('should return false when no team role', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: null,
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isRole('admin')).toBe(false);
    });
  });

  describe('canManage function', () => {
    it('owner can manage all roles except owner', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'owner',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.canManage('admin')).toBe(true);
      expect(result.current.canManage('manager')).toBe(true);
      expect(result.current.canManage('agent')).toBe(true);
      expect(result.current.canManage('viewer')).toBe(true);
      expect(result.current.canManage('owner')).toBe(false);
    });

    it('admin can manage manager, agent, viewer', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'admin',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.canManage('manager')).toBe(true);
      expect(result.current.canManage('agent')).toBe(true);
      expect(result.current.canManage('viewer')).toBe(true);
      expect(result.current.canManage('owner')).toBe(false);
      expect(result.current.canManage('admin')).toBe(false);
    });

    it('manager cannot manage anyone', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: {
              id: 'user-1',
              teamRole: 'manager',
            },
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.canManage('agent')).toBe(false);
      expect(result.current.canManage('viewer')).toBe(false);
    });

    it('should return false when no team role', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            user: null,
          }),
      });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.canManage('admin')).toBe(false);
    });
  });

  describe('refresh function', () => {
    it('should refetch permissions', async () => {
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              user: {
                id: 'user-1',
                teamRole: 'viewer',
              },
            }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () =>
            Promise.resolve({
              user: {
                id: 'user-1',
                teamRole: 'admin',
              },
            }),
        });

      const { result } = renderHook(() => usePermissions());

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.teamRole).toBe('viewer');

      await act(async () => {
        await result.current.refresh();
      });

      await waitFor(() => {
        expect(result.current.teamRole).toBe('admin');
      });
    });
  });
});
