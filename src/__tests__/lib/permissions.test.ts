/**
 * Tests for permission system
 */
import {
  PERMISSIONS_INFO,
  CATEGORY_LABELS,
  PERMISSION_MATRIX,
  PERMISSIONS_BY_CATEGORY,
  getRolePermissions,
  PermissionCategory,
} from '@/lib/auth/permissions';

describe('Permissions System', () => {
  describe('PERMISSIONS_INFO', () => {
    it('should have all required permission keys', () => {
      const expectedPermissions = [
        'view_clients',
        'manage_clients',
        'view_debts',
        'manage_debts',
        'send_reminders',
        'manage_reminders',
        'view_analytics',
        'export_analytics',
        'view_settings',
        'manage_settings',
        'view_team',
        'manage_team',
      ];

      expectedPermissions.forEach((permission) => {
        expect(PERMISSIONS_INFO).toHaveProperty(permission);
      });
    });

    it('should have correct structure for each permission', () => {
      Object.entries(PERMISSIONS_INFO).forEach(([key, info]) => {
        expect(info).toHaveProperty('name');
        expect(info).toHaveProperty('description');
        expect(info).toHaveProperty('category');
        expect(typeof info.name).toBe('string');
        expect(typeof info.description).toBe('string');
        expect(['clients', 'debts', 'reminders', 'analytics', 'settings', 'team']).toContain(info.category);
      });
    });
  });

  describe('CATEGORY_LABELS', () => {
    it('should have labels for all categories', () => {
      const categories: PermissionCategory[] = [
        'clients',
        'debts',
        'reminders',
        'analytics',
        'settings',
        'team',
      ];

      categories.forEach((category) => {
        expect(CATEGORY_LABELS).toHaveProperty(category);
        expect(typeof CATEGORY_LABELS[category]).toBe('string');
      });
    });
  });

  describe('PERMISSION_MATRIX', () => {
    it('should have owner with all permissions', () => {
      expect(PERMISSION_MATRIX.owner).toEqual(['all']);
    });

    it('should have admin with most permissions', () => {
      const adminPermissions = PERMISSION_MATRIX.admin;
      expect(adminPermissions.length).toBe(12);
      expect(adminPermissions).toContain('manage_team');
      expect(adminPermissions).toContain('manage_settings');
    });

    it('should have viewer with read-only permissions', () => {
      const viewerPermissions = PERMISSION_MATRIX.viewer;
      expect(viewerPermissions).toContain('view_clients');
      expect(viewerPermissions).toContain('view_debts');
      expect(viewerPermissions).toContain('view_analytics');
      expect(viewerPermissions).not.toContain('manage_clients');
      expect(viewerPermissions).not.toContain('send_reminders');
    });

    it('should have increasing permissions from viewer to admin', () => {
      const viewerCount = PERMISSION_MATRIX.viewer.length;
      const memberCount = PERMISSION_MATRIX.member.length;
      const managerCount = PERMISSION_MATRIX.manager.length;
      const adminCount = PERMISSION_MATRIX.admin.length;

      expect(viewerCount).toBeLessThan(memberCount);
      expect(memberCount).toBeLessThan(managerCount);
      expect(managerCount).toBeLessThan(adminCount);
    });
  });

  describe('PERMISSIONS_BY_CATEGORY', () => {
    it('should group permissions correctly by category', () => {
      // Clients category
      expect(PERMISSIONS_BY_CATEGORY.clients).toContain('view_clients');
      expect(PERMISSIONS_BY_CATEGORY.clients).toContain('manage_clients');
      expect(PERMISSIONS_BY_CATEGORY.clients).toHaveLength(2);

      // Debts category
      expect(PERMISSIONS_BY_CATEGORY.debts).toContain('view_debts');
      expect(PERMISSIONS_BY_CATEGORY.debts).toContain('manage_debts');
      expect(PERMISSIONS_BY_CATEGORY.debts).toHaveLength(2);

      // Team category
      expect(PERMISSIONS_BY_CATEGORY.team).toContain('view_team');
      expect(PERMISSIONS_BY_CATEGORY.team).toContain('manage_team');
      expect(PERMISSIONS_BY_CATEGORY.team).toHaveLength(2);
    });
  });

  describe('getRolePermissions', () => {
    it('should return correct permissions for owner', () => {
      const permissions = getRolePermissions('owner');
      expect(permissions).toEqual(['all']);
    });

    it('should return correct permissions for admin', () => {
      const permissions = getRolePermissions('admin');
      expect(permissions.length).toBe(12);
    });

    it('should return correct permissions for manager', () => {
      const permissions = getRolePermissions('manager');
      expect(permissions).toContain('manage_clients');
      expect(permissions).toContain('manage_debts');
      expect(permissions).not.toContain('manage_team');
    });

    it('should return correct permissions for member', () => {
      const permissions = getRolePermissions('member');
      expect(permissions).toContain('send_reminders');
      expect(permissions).not.toContain('manage_reminders');
    });

    it('should return correct permissions for viewer', () => {
      const permissions = getRolePermissions('viewer');
      expect(permissions).toContain('view_clients');
      expect(permissions).not.toContain('manage_clients');
    });

    it('should return empty array for unknown role', () => {
      const permissions = getRolePermissions('unknown');
      expect(permissions).toEqual([]);
    });
  });
});
