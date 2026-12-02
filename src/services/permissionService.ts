import {
  ALL_PERMISSION_KEYS,
  INITIAL_ACCESS_ROLES,
  INITIAL_USER_GROUPS,
  PERMISSION_CATALOG,
} from '../data/securitySeed';
import type {
  AccessRoleProfile,
  AdminModuleKey,
  DangerousPermissionAlert,
  PermissionKey,
  UserGroupRecord,
} from '../types/security';
import { AuditService, emitSecurityUpdated } from './auditService';

const ROLES_KEY = 'meular_demo_sec_roles_v1';
const GROUPS_KEY = 'meular_demo_sec_groups_v1';

function readRoles(): AccessRoleProfile[] {
  try {
    const raw = localStorage.getItem(ROLES_KEY);
    if (!raw) {
      const cloned = structuredClone(INITIAL_ACCESS_ROLES);
      localStorage.setItem(ROLES_KEY, JSON.stringify(cloned));
      return cloned;
    }
    return JSON.parse(raw) as AccessRoleProfile[];
  } catch {
    return structuredClone(INITIAL_ACCESS_ROLES);
  }
}

function writeRoles(list: AccessRoleProfile[]) {
  try {
    localStorage.setItem(ROLES_KEY, JSON.stringify(list));
  } catch {
    // noop
  }
  emitSecurityUpdated();
}

function readGroups(): UserGroupRecord[] {
  try {
    const raw = localStorage.getItem(GROUPS_KEY);
    if (!raw) {
      const cloned = structuredClone(INITIAL_USER_GROUPS);
      localStorage.setItem(GROUPS_KEY, JSON.stringify(cloned));
      return cloned;
    }
    return JSON.parse(raw) as UserGroupRecord[];
  } catch {
    return structuredClone(INITIAL_USER_GROUPS);
  }
}

function writeGroups(list: UserGroupRecord[]) {
  try {
    localStorage.setItem(GROUPS_KEY, JSON.stringify(list));
  } catch {
    // noop
  }
  emitSecurityUpdated();
}

const OWNER_REQUIRED_KEYS: PermissionKey[] = [
  'dashboard.view',
  'usuarios.view',
  'usuarios.create',
  'usuarios.edit',
  'usuarios.configure',
  'usuarios.roles',
  'usuarios.permissions',
];

export const PermissionService = {
  getRoles(): AccessRoleProfile[] {
    return readRoles();
  },

  getRoleById(id: string): AccessRoleProfile | undefined {
    return readRoles().find((r) => r.id === id);
  },

  saveRole(
    role: AccessRoleProfile,
    actorName = 'Ana Paula Silva (Demo)'
  ): AccessRoleProfile {
    const list = readRoles();
    let finalPermissions = Array.from(new Set(role.permissions));

    // Garante que o Proprietário jamais perca acesso administrativo de gerenciamento do sistema
    if (role.isSystemOwner) {
      for (const reqKey of OWNER_REQUIRED_KEYS) {
        if (!finalPermissions.includes(reqKey)) {
          finalPermissions.push(reqKey);
        }
      }
    }

    const updated: AccessRoleProfile = { ...role, permissions: finalPermissions };
    const existing = list.find((r) => r.id === updated.id);
    const next = existing
      ? list.map((r) => (r.id === updated.id ? updated : r))
      : [...list, updated];

    writeRoles(next);
    AuditService.appendImmutableAudit({
      actorId: 'usr-owner',
      actorName,
      module: 'usuarios',
      operationType: 'PERMISSION_CHANGE',
      previousValue: existing
        ? `${existing.name}: ${existing.permissions.length} permissões`
        : 'Novo perfil',
      newValue: `${updated.name}: ${updated.permissions.length} permissões`,
      reason: 'Atualização de perfil de acesso administrativo.',
    });
    AuditService.logActivity({
      userId: 'usr-owner',
      userName: actorName,
      activityType: 'Alteração de Permissões',
      module: 'usuarios',
      description: `Perfil "${updated.name}" salvo (${updated.permissions.length} permissões).`,
      targetRecordId: updated.id,
      outcome: 'Sucesso',
    });
    return updated;
  },

  togglePermissionOnRole(
    roleId: string,
    permissionKey: PermissionKey,
    actorName = 'Ana Paula Silva (Demo)'
  ): AccessRoleProfile {
    const role = this.getRoleById(roleId);
    if (!role) throw new Error('Perfil de acesso não encontrado.');

    if (role.isSystemOwner && OWNER_REQUIRED_KEYS.includes(permissionKey)) {
      throw new Error(
        'O perfil PROPRIETÁRIO não pode perder o gerenciamento essencial de usuários e sistema.'
      );
    }

    const has = role.permissions.includes(permissionKey);
    const nextPerms = has
      ? role.permissions.filter((p) => p !== permissionKey)
      : [...role.permissions, permissionKey];

    return this.saveRole({ ...role, permissions: nextPerms }, actorName);
  },

  setModulePermissionsOnRole(
    roleId: string,
    module: AdminModuleKey,
    enabled: boolean,
    actorName = 'Ana Paula Silva (Demo)'
  ): AccessRoleProfile {
    const role = this.getRoleById(roleId);
    if (!role) throw new Error('Perfil de acesso não encontrado.');

    const moduleKeys = PERMISSION_CATALOG.filter((p) => p.module === module).map(
      (p) => p.key
    );

    let nextPerms: PermissionKey[];
    if (enabled) {
      nextPerms = Array.from(new Set([...role.permissions, ...moduleKeys]));
    } else {
      if (role.isSystemOwner && module === 'usuarios') {
        throw new Error(
          'Não é permitido remover todas as permissões de usuários do perfil PROPRIETÁRIO.'
        );
      }
      const removeSet = new Set(moduleKeys);
      nextPerms = role.permissions.filter((p) => !removeSet.has(p));
    }

    return this.saveRole({ ...role, permissions: nextPerms }, actorName);
  },

  detectDangerousCombinations(): DangerousPermissionAlert[] {
    const alerts: DangerousPermissionAlert[] = [];
    for (const role of readRoles()) {
      if (role.isSystemOwner) continue;
      const set = new Set(role.permissions);

      if (set.has('usuarios.permissions') && set.has('financeiro.settings')) {
        alerts.push({
          roleId: role.id,
          roleName: role.name,
          severity: 'high',
          description:
            'Pode alterar matriz de permissões E configurações financeiras (risco de escalonamento de privilégios).',
        });
      }
      if (
        (set.has('pedidos.create') || set.has('pedidos.edit')) &&
        set.has('pedidos.approve') &&
        set.has('pedidos.cancel')
      ) {
        alerts.push({
          roleId: role.id,
          roleName: role.name,
          severity: 'medium',
          description:
            'Concentra criação, aprovação e cancelamento de pedidos sem segregação de funções.',
        });
      }
      if (set.has('estoque.adjust') && set.has('produtos.delete')) {
        alerts.push({
          roleId: role.id,
          roleName: role.name,
          severity: 'medium',
          description: 'Permite ajuste direto de estoque e exclusão de produtos.',
        });
      }
    }
    return alerts;
  },

  getAllKeys(): PermissionKey[] {
    return ALL_PERMISSION_KEYS;
  },

  // === GRUPOS DE USUÁRIOS ===
  getGroups(): UserGroupRecord[] {
    return readGroups();
  },

  saveGroup(group: UserGroupRecord): UserGroupRecord {
    const list = readGroups();
    const exists = list.some((g) => g.id === group.id);
    const next = exists
      ? list.map((g) => (g.id === group.id ? group : g))
      : [...list, group];
    writeGroups(next);
    return group;
  },
};
