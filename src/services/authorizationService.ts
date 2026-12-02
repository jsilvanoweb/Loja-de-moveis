import type {
  AdminModuleKey,
  AdminUserRecord,
  PermissionActionKey,
  PermissionKey,
} from '../types/security';
import { PermissionService } from './permissionService';

export const ADMIN_ROUTE_MODULE_MAP: {
  pathPrefix: string;
  module: AdminModuleKey;
  exact?: boolean;
}[] = [
  { pathPrefix: '/admin', module: 'dashboard', exact: true },
  { pathPrefix: '/admin/produtos', module: 'produtos' },
  { pathPrefix: '/admin/categorias', module: 'categorias' },
  { pathPrefix: '/admin/estoque', module: 'estoque' },
  { pathPrefix: '/admin/fornecedores', module: 'fornecedores' },
  { pathPrefix: '/admin/clientes', module: 'clientes' },
  { pathPrefix: '/admin/pedidos', module: 'pedidos' },
  { pathPrefix: '/admin/pagamentos', module: 'pagamentos' },
  { pathPrefix: '/admin/entregas', module: 'entregas' },
  { pathPrefix: '/admin/aparencia', module: 'aparencia' },
  { pathPrefix: '/admin/banners', module: 'aparencia' },
  { pathPrefix: '/admin/promocoes', module: 'promocoes' },
  { pathPrefix: '/admin/financeiro', module: 'financeiro' },
  { pathPrefix: '/admin/relatorios', module: 'relatorios' },
  { pathPrefix: '/admin/usuarios', module: 'usuarios' },
  { pathPrefix: '/admin/configuracoes', module: 'configuracoes' },
  { pathPrefix: '/admin/whatsapp', module: 'whatsapp' },
];

export const AuthorizationService = {
  getEffectivePermissions(user: AdminUserRecord | null): Set<PermissionKey> {
    if (!user || user.status !== 'active') return new Set();

    const role = PermissionService.getRoleById(user.roleId);
    const set = new Set<PermissionKey>(role?.permissions ?? []);

    // Soma permissões extras dos grupos ativos aos quais o usuário pertence
    const groups = PermissionService.getGroups().filter(
      (g) => g.active && user.groupIds.includes(g.id)
    );
    for (const grp of groups) {
      for (const perm of grp.extraPermissions) {
        set.add(perm);
      }
    }

    for (const direct of user.directPermissions) {
      set.add(direct);
    }

    return set;
  },

  hasPermission(user: AdminUserRecord | null, key: PermissionKey): boolean {
    if (!user || user.status !== 'active') return false;
    const role = PermissionService.getRoleById(user.roleId);
    if (role?.isSystemOwner) return true;
    return this.getEffectivePermissions(user).has(key);
  },

  canAccessModule(user: AdminUserRecord | null, module: AdminModuleKey): boolean {
    if (!user || user.status !== 'active') return false;
    const role = PermissionService.getRoleById(user.roleId);
    if (role?.isSystemOwner) return true;

    const perms = this.getEffectivePermissions(user);
    if (perms.has(`${module}.view` as PermissionKey)) return true;
    // Se possuir qualquer permissão granular específica dentro do módulo, libera visualização básica
    for (const p of perms) {
      if (p.startsWith(`${module}.`)) return true;
    }
    return false;
  },

  canPerformAction(
    user: AdminUserRecord | null,
    module: AdminModuleKey,
    action: PermissionActionKey
  ): boolean {
    return this.hasPermission(user, `${module}.${action}` as PermissionKey);
  },

  resolveModuleForPath(pathname: string): AdminModuleKey {
    for (const entry of ADMIN_ROUTE_MODULE_MAP) {
      if (entry.exact && pathname === entry.pathPrefix) return entry.module;
      if (!entry.exact && pathname.startsWith(entry.pathPrefix)) return entry.module;
    }
    return 'dashboard';
  },
};
