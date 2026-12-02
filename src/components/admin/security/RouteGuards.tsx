import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldAlert, UserCheck } from 'lucide-react';
import {
  useAdminAuthentication,
  useAdminAuthorization,
} from '../../../contexts/AuthSecurityContext';
import { AuthorizationService } from '../../../services/authorizationService';
import { ADMIN_MODULE_LABELS } from '../../../data/securitySeed';
import type { AdminModuleKey, PermissionKey } from '../../../types/security';

export function AccessDeniedPage({
  requiredModule,
  requiredPermission,
}: {
  requiredModule?: AdminModuleKey;
  requiredPermission?: PermissionKey;
}) {
  const { currentUser, switchDemoOperator, allDemoUsers } = useAdminAuthentication();
  const owner = allDemoUsers.find((u) => u.roleId === 'role-owner');

  return (
    <div className="max-w-xl mx-auto my-10 bg-white rounded-3xl border border-red-200 p-8 text-center space-y-4 shadow-sm">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 text-red-700 flex items-center justify-center">
        <ShieldAlert size={28} />
      </div>

      <h2 className="text-xl font-extrabold text-stone-900">
        Acesso Restrito (Simulação RBAC)
      </h2>

      <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
        {currentUser ? (
          <>
            O operador ativo <strong>{currentUser.displayName}</strong> ({currentUser.roleName}) não possui autorização para acessar{' '}
            <strong>
              {requiredModule
                ? ADMIN_MODULE_LABELS[requiredModule]
                : requiredPermission || 'este recurso'}
            </strong>
            .
          </>
        ) : (
          'Nenhuma sessão demonstrativa ativa no momento. Faça login para acessar o painel.'
        )}
      </p>

      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900">
        Nota: Na arquitetura definitiva, todas as permissões serão obrigatoriamente validadas no servidor Laravel + Policies/Gates.
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50"
        >
          <ArrowLeft size={14} /> Voltar ao Dashboard
        </Link>
        {!currentUser && (
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold"
          >
            <Lock size={14} /> Ir para Login Admin
          </Link>
        )}
        {owner && currentUser?.id !== owner.id && (
          <button
            type="button"
            onClick={() => switchDemoOperator(owner.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
          >
            <UserCheck size={14} /> Alternar para Proprietário (Demo)
          </button>
        )}
      </div>
    </div>
  );
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { isAuthenticated } = useAdminAuthentication();
  const { canAccessModule } = useAdminAuthorization();

  if (!isAuthenticated) {
    return <AccessDeniedPage />;
  }

  const moduleKey = AuthorizationService.resolveModuleForPath(location.pathname);
  if (!canAccessModule(moduleKey)) {
    return <AccessDeniedPage requiredModule={moduleKey} />;
  }

  return <>{children}</>;
}

export function PermissionGuard({
  permission,
  fallback = null,
  children,
}: {
  permission: PermissionKey;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const { hasPermission } = useAdminAuthorization();
  if (!hasPermission(permission)) return <>{fallback}</>;
  return <>{children}</>;
}

export function RoleGuard({
  allowedRoleIds,
  fallback = null,
  children,
}: {
  allowedRoleIds: string[];
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const { currentUser } = useAdminAuthentication();
  if (!currentUser || !allowedRoleIds.includes(currentUser.roleId)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
