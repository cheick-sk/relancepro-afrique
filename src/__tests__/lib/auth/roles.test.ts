/**
 * Tests for role definitions in src/lib/auth/roles.ts
 */

import {
  ROLES_INFO,
  PERMISSION_MATRIX,
  hasPermission,
  canManageRole,
  canAddMember,
  getAssignableRoles,
  getRolePermissions,
  getTeamLimit,
  TEAM_LIMITS_BY_PLAN,
  TeamRole,
} from '@/lib/auth/roles';

describe('ROLES_INFO', () => {
  it('should define all team roles', () => {
    expect(ROLES_INFO).toHaveProperty('owner');
    expect(ROLES_INFO).toHaveProperty('admin');
    expect(ROLES_INFO).toHaveProperty('manager');
    expect(ROLES_INFO).toHaveProperty('member');
    expect(ROLES_INFO).toHaveProperty('viewer');
  });

  it('should have required properties for each role', () => {
    const roles: TeamRole[] = ['owner', 'admin', 'manager', 'member', 'viewer'];

    roles.forEach((role) => {
      expect(ROLES_INFO[role]).toHaveProperty('name');
      expect(ROLES_INFO[role]).toHaveProperty('description');
      expect(ROLES_INFO[role]).toHaveProperty('permissions');
      expect(ROLES_INFO[role]).toHaveProperty('color');
      expect(Array.isArray(ROLES_INFO[role].permissions)).toBe(true);
    });
  });

  it('should have French names for roles', () => {
    expect(ROLES_INFO.owner.name).toBe('Propriétaire');
    expect(ROLES_INFO.admin.name).toBe('Administrateur');
    expect(ROLES_INFO.manager.name).toBe('Gestionnaire');
    expect(ROLES_INFO.member.name).toBe('Membre');
    expect(ROLES_INFO.viewer.name).toBe('Observateur');
  });

  it('should have correct colors for roles', () => {
    expect(ROLES_INFO.owner.color).toBe('bg-purple-500');
    expect(ROLES_INFO.admin.color).toBe('bg-blue-500');
    expect(ROLES_INFO.manager.color).toBe('bg-green-500');
    expect(ROLES_INFO.member.color).toBe('bg-yellow-500');
    expect(ROLES_INFO.viewer.color).toBe('bg-gray-500');
  });
});

describe('PERMISSION_MATRIX', () => {
  it('should have owner with all permissions', () => {
    expect(PERMISSION_MATRIX.owner).toContain('all');
  });

  it('should have admin with all regular permissions', () => {
    expect(PERMISSION_MATRIX.admin).toHaveLength(12);
  });

  it('should have manager with limited permissions', () => {
    expect(PERMISSION_MATRIX.manager).toHaveLength(7);
  });

  it('should have member with basic permissions', () => {
    expect(PERMISSION_MATRIX.member).toHaveLength(4);
  });

  it('should have viewer with read-only permissions', () => {
    expect(PERMISSION_MATRIX.viewer).toHaveLength(3);
  });
});

describe('hasPermission', () => {
  describe('owner role', () => {
    it('should return true for any permission', () => {
      expect(hasPermission('owner', 'view_clients')).toBe(true);
      expect(hasPermission('owner', 'manage_clients')).toBe(true);
      expect(hasPermission('owner', 'any_permission')).toBe(true);
    });
  });

  describe('admin role', () => {
    it('should return true for allowed permissions', () => {
      expect(hasPermission('admin', 'manage_clients')).toBe(true);
      expect(hasPermission('admin', 'manage_debts')).toBe(true);
      expect(hasPermission('admin', 'manage_team')).toBe(true);
      expect(hasPermission('admin', 'manage_settings')).toBe(true);
    });

    it('should return false for unknown permissions', () => {
      expect(hasPermission('admin', 'unknown_permission')).toBe(false);
    });

    it('should return false for view permissions not in ROLES_INFO', () => {
      expect(hasPermission('admin', 'view_clients')).toBe(false);
    });
  });

  describe('manager role', () => {
    it('should return true for allowed permissions', () => {
      expect(hasPermission('manager', 'manage_clients')).toBe(true);
      expect(hasPermission('manager', 'manage_debts')).toBe(true);
      expect(hasPermission('manager', 'send_reminders')).toBe(true);
    });

    it('should return false for restricted permissions', () => {
      expect(hasPermission('manager', 'manage_team')).toBe(false);
      expect(hasPermission('manager', 'manage_settings')).toBe(false);
    });
  });

  describe('member role', () => {
    it('should return true for allowed permissions', () => {
      expect(hasPermission('member', 'view_clients')).toBe(true);
      expect(hasPermission('member', 'view_debts')).toBe(true);
      expect(hasPermission('member', 'send_reminders')).toBe(true);
    });

    it('should return false for restricted permissions', () => {
      expect(hasPermission('member', 'manage_clients')).toBe(false);
      expect(hasPermission('member', 'manage_team')).toBe(false);
    });
  });

  describe('viewer role', () => {
    it('should return true for view permissions', () => {
      expect(hasPermission('viewer', 'view_clients')).toBe(true);
      expect(hasPermission('viewer', 'view_debts')).toBe(true);
    });

    it('should return false for manage permissions', () => {
      expect(hasPermission('viewer', 'manage_clients')).toBe(false);
      expect(hasPermission('viewer', 'send_reminders')).toBe(false);
    });

    it('should return false for view_analytics (not in ROLES_INFO)', () => {
      expect(hasPermission('viewer', 'view_analytics')).toBe(false);
    });
  });
});

describe('canManageRole', () => {
  it('should follow role hierarchy', () => {
    // Owner can manage everyone below
    expect(canManageRole('owner', 'admin')).toBe(true);
    expect(canManageRole('owner', 'manager')).toBe(true);
    expect(canManageRole('owner', 'member')).toBe(true);
    expect(canManageRole('owner', 'viewer')).toBe(true);

    // Admin can manage below roles
    expect(canManageRole('admin', 'manager')).toBe(true);
    expect(canManageRole('admin', 'member')).toBe(true);
    expect(canManageRole('admin', 'viewer')).toBe(true);

    // Cannot manage same level or above
    expect(canManageRole('admin', 'owner')).toBe(false);
    expect(canManageRole('admin', 'admin')).toBe(false);

    // Manager can manage below
    expect(canManageRole('manager', 'member')).toBe(true);
    expect(canManageRole('manager', 'viewer')).toBe(true);
    expect(canManageRole('manager', 'admin')).toBe(false);
  });

  it('should not allow managing owner', () => {
    expect(canManageRole('admin', 'owner')).toBe(false);
    expect(canManageRole('manager', 'owner')).toBe(false);
    expect(canManageRole('member', 'owner')).toBe(false);
    expect(canManageRole('viewer', 'owner')).toBe(false);
    expect(canManageRole('owner', 'owner')).toBe(false);
  });

  it('should not allow viewer to manage anyone', () => {
    expect(canManageRole('viewer', 'owner')).toBe(false);
    expect(canManageRole('viewer', 'admin')).toBe(false);
    expect(canManageRole('viewer', 'manager')).toBe(false);
    expect(canManageRole('viewer', 'member')).toBe(false);
  });
});

describe('canAddMember', () => {
  it('should return true for owner', () => {
    expect(canAddMember('owner')).toBe(true);
  });

  it('should return true for admin', () => {
    expect(canAddMember('admin')).toBe(true);
  });

  it('should return false for manager', () => {
    expect(canAddMember('manager')).toBe(false);
  });

  it('should return false for member', () => {
    expect(canAddMember('member')).toBe(false);
  });

  it('should return false for viewer', () => {
    expect(canAddMember('viewer')).toBe(false);
  });
});

describe('getAssignableRoles', () => {
  it('should return all roles except owner for owner', () => {
    const roles = getAssignableRoles('owner');

    expect(roles).toContain('admin');
    expect(roles).toContain('manager');
    expect(roles).toContain('member');
    expect(roles).toContain('viewer');
    expect(roles).not.toContain('owner');
  });

  it('should return manager, member, viewer for admin', () => {
    const roles = getAssignableRoles('admin');

    expect(roles).toContain('manager');
    expect(roles).toContain('member');
    expect(roles).toContain('viewer');
    expect(roles).not.toContain('owner');
    expect(roles).not.toContain('admin');
  });

  it('should return empty array for manager', () => {
    const roles = getAssignableRoles('manager');
    expect(roles).toEqual([]);
  });

  it('should return empty array for member', () => {
    const roles = getAssignableRoles('member');
    expect(roles).toEqual([]);
  });

  it('should return empty array for viewer', () => {
    const roles = getAssignableRoles('viewer');
    expect(roles).toEqual([]);
  });
});

describe('getRolePermissions', () => {
  it('should return permissions from ROLES_INFO', () => {
    expect(getRolePermissions('owner')).toEqual(['all']);
    expect(getRolePermissions('admin')).toEqual(
      expect.arrayContaining(['manage_team', 'manage_settings'])
    );
  });

  it('should return empty array for invalid role', () => {
    expect(getRolePermissions('invalid' as TeamRole)).toEqual([]);
  });
});

describe('TEAM_LIMITS_BY_PLAN', () => {
  it('should define limits for all plans', () => {
    expect(TEAM_LIMITS_BY_PLAN).toHaveProperty('starter');
    expect(TEAM_LIMITS_BY_PLAN).toHaveProperty('business');
    expect(TEAM_LIMITS_BY_PLAN).toHaveProperty('enterprise');
  });

  it('should have correct starter limits', () => {
    expect(TEAM_LIMITS_BY_PLAN.starter.maxMembers).toBe(1);
    expect(TEAM_LIMITS_BY_PLAN.starter.maxClients).toBe(10);
    expect(TEAM_LIMITS_BY_PLAN.starter.maxDebts).toBe(50);
  });

  it('should have correct business limits', () => {
    expect(TEAM_LIMITS_BY_PLAN.business.maxMembers).toBe(5);
    expect(TEAM_LIMITS_BY_PLAN.business.maxClients).toBe(100);
    expect(TEAM_LIMITS_BY_PLAN.business.maxDebts).toBe(500);
  });

  it('should have unlimited (-1) for enterprise', () => {
    expect(TEAM_LIMITS_BY_PLAN.enterprise.maxMembers).toBe(-1);
    expect(TEAM_LIMITS_BY_PLAN.enterprise.maxClients).toBe(-1);
    expect(TEAM_LIMITS_BY_PLAN.enterprise.maxDebts).toBe(-1);
  });
});

describe('getTeamLimit', () => {
  it('should return limits for valid plans', () => {
    expect(getTeamLimit('starter')).toEqual(TEAM_LIMITS_BY_PLAN.starter);
    expect(getTeamLimit('business')).toEqual(TEAM_LIMITS_BY_PLAN.business);
    expect(getTeamLimit('enterprise')).toEqual(TEAM_LIMITS_BY_PLAN.enterprise);
  });

  it('should return starter limits for unknown plan', () => {
    expect(getTeamLimit('unknown')).toEqual(TEAM_LIMITS_BY_PLAN.starter);
  });

  it('should return starter limits for empty string', () => {
    expect(getTeamLimit('')).toEqual(TEAM_LIMITS_BY_PLAN.starter);
  });
});
