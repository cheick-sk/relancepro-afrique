/**
 * Tests for permissions definitions in src/lib/auth/permissions.ts
 */

import {
  PERMISSIONS_INFO,
  CATEGORY_LABELS,
  PERMISSION_MATRIX,
  PERMISSIONS_BY_CATEGORY,
  getRolePermissions,
  PermissionCategory,
} from '@/lib/auth/permissions';

describe('PERMISSIONS_INFO', () => {
  it('should define all required permissions', () => {
    expect(PERMISSIONS_INFO).toHaveProperty('view_clients');
    expect(PERMISSIONS_INFO).toHaveProperty('manage_clients');
    expect(PERMISSIONS_INFO).toHaveProperty('view_debts');
    expect(PERMISSIONS_INFO).toHaveProperty('manage_debts');
    expect(PERMISSIONS_INFO).toHaveProperty('send_reminders');
    expect(PERMISSIONS_INFO).toHaveProperty('manage_reminders');
    expect(PERMISSIONS_INFO).toHaveProperty('view_analytics');
    expect(PERMISSIONS_INFO).toHaveProperty('export_analytics');
    expect(PERMISSIONS_INFO).toHaveProperty('view_settings');
    expect(PERMISSIONS_INFO).toHaveProperty('manage_settings');
    expect(PERMISSIONS_INFO).toHaveProperty('view_team');
    expect(PERMISSIONS_INFO).toHaveProperty('manage_team');
  });

  it('should have name and description for each permission', () => {
    Object.entries(PERMISSIONS_INFO).forEach(([key, info]) => {
      expect(info).toHaveProperty('name');
      expect(info).toHaveProperty('description');
      expect(typeof info.name).toBe('string');
      expect(typeof info.description).toBe('string');
    });
  });

  it('should have category for each permission', () => {
    Object.entries(PERMISSIONS_INFO).forEach(([key, info]) => {
      expect(info).toHaveProperty('category');
      expect(['clients', 'debts', 'reminders', 'analytics', 'settings', 'team']).toContain(
        info.category
      );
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

  it('should have French labels', () => {
    expect(CATEGORY_LABELS.clients).toBe('Clients');
    expect(CATEGORY_LABELS.debts).toBe('Créances');
    expect(CATEGORY_LABELS.reminders).toBe('Relances');
    expect(CATEGORY_LABELS.analytics).toBe('Analyses');
    expect(CATEGORY_LABELS.settings).toBe('Paramètres');
    expect(CATEGORY_LABELS.team).toBe('Équipe');
  });
});

describe('PERMISSION_MATRIX', () => {
  it('should define permissions for all roles', () => {
    expect(PERMISSION_MATRIX).toHaveProperty('owner');
    expect(PERMISSION_MATRIX).toHaveProperty('admin');
    expect(PERMISSION_MATRIX).toHaveProperty('manager');
    expect(PERMISSION_MATRIX).toHaveProperty('member');
    expect(PERMISSION_MATRIX).toHaveProperty('viewer');
  });

  it('should give owner all permissions', () => {
    expect(PERMISSION_MATRIX.owner).toContain('all');
  });

  it('should give admin most permissions', () => {
    expect(PERMISSION_MATRIX.admin).toContain('manage_clients');
    expect(PERMISSION_MATRIX.admin).toContain('manage_debts');
    expect(PERMISSION_MATRIX.admin).toContain('manage_team');
    expect(PERMISSION_MATRIX.admin).toContain('manage_settings');
  });

  it('should give manager limited permissions', () => {
    expect(PERMISSION_MATRIX.manager).toContain('manage_clients');
    expect(PERMISSION_MATRIX.manager).toContain('manage_debts');
    expect(PERMISSION_MATRIX.manager).toContain('send_reminders');
    expect(PERMISSION_MATRIX.manager).not.toContain('manage_team');
    expect(PERMISSION_MATRIX.manager).not.toContain('manage_settings');
  });

  it('should give member minimal permissions', () => {
    expect(PERMISSION_MATRIX.member).toContain('view_clients');
    expect(PERMISSION_MATRIX.member).toContain('view_debts');
    expect(PERMISSION_MATRIX.member).toContain('send_reminders');
    expect(PERMISSION_MATRIX.member).not.toContain('manage_clients');
    expect(PERMISSION_MATRIX.member).not.toContain('manage_team');
  });

  it('should give viewer read-only permissions', () => {
    expect(PERMISSION_MATRIX.viewer).toContain('view_clients');
    expect(PERMISSION_MATRIX.viewer).toContain('view_debts');
    expect(PERMISSION_MATRIX.viewer).toContain('view_analytics');
    expect(PERMISSION_MATRIX.viewer).not.toContain('manage_clients');
    expect(PERMISSION_MATRIX.viewer).not.toContain('send_reminders');
  });

  it('should have permission arrays for each role', () => {
    Object.entries(PERMISSION_MATRIX).forEach(([role, permissions]) => {
      expect(Array.isArray(permissions)).toBe(true);
    });
  });
});

describe('PERMISSIONS_BY_CATEGORY', () => {
  it('should group permissions by category', () => {
    expect(PERMISSIONS_BY_CATEGORY.clients).toContain('view_clients');
    expect(PERMISSIONS_BY_CATEGORY.clients).toContain('manage_clients');

    expect(PERMISSIONS_BY_CATEGORY.debts).toContain('view_debts');
    expect(PERMISSIONS_BY_CATEGORY.debts).toContain('manage_debts');

    expect(PERMISSIONS_BY_CATEGORY.reminders).toContain('send_reminders');
    expect(PERMISSIONS_BY_CATEGORY.reminders).toContain('manage_reminders');

    expect(PERMISSIONS_BY_CATEGORY.analytics).toContain('view_analytics');
    expect(PERMISSIONS_BY_CATEGORY.analytics).toContain('export_analytics');

    expect(PERMISSIONS_BY_CATEGORY.settings).toContain('view_settings');
    expect(PERMISSIONS_BY_CATEGORY.settings).toContain('manage_settings');

    expect(PERMISSIONS_BY_CATEGORY.team).toContain('view_team');
    expect(PERMISSIONS_BY_CATEGORY.team).toContain('manage_team');
  });

  it('should have two permissions per category', () => {
    Object.entries(PERMISSIONS_BY_CATEGORY).forEach(([category, permissions]) => {
      expect(permissions).toHaveLength(2);
    });
  });
});

describe('getRolePermissions', () => {
  it('should return permissions for valid roles', () => {
    expect(getRolePermissions('owner')).toEqual(['all']);
    expect(getRolePermissions('admin').length).toBeGreaterThan(0);
    expect(getRolePermissions('manager').length).toBeGreaterThan(0);
    expect(getRolePermissions('member').length).toBeGreaterThan(0);
    expect(getRolePermissions('viewer').length).toBeGreaterThan(0);
  });

  it('should return empty array for unknown role', () => {
    expect(getRolePermissions('unknown')).toEqual([]);
    expect(getRolePermissions('')).toEqual([]);
  });

  it('should return correct permissions for admin', () => {
    const adminPerms = getRolePermissions('admin');
    expect(adminPerms).toContain('view_clients');
    expect(adminPerms).toContain('manage_clients');
    expect(adminPerms).toContain('view_debts');
    expect(adminPerms).toContain('manage_debts');
  });

  it('should return correct permissions for viewer', () => {
    const viewerPerms = getRolePermissions('viewer');
    expect(viewerPerms).toContain('view_clients');
    expect(viewerPerms).toContain('view_debts');
    expect(viewerPerms).not.toContain('manage_clients');
  });
});
