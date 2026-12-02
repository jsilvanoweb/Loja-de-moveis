import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  FileSearch,
  KeyRound,
  LayoutDashboard,
  Lock,
  MonitorSmartphone,
  ShieldCheck,
  Sliders,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { DepartmentGroupsManagement } from '../../../components/admin/security/DepartmentGroupsManagement';
import { RolePermissionStudio } from '../../../components/admin/security/RolePermissionStudio';
import { SecuritySettingsApprovals } from '../../../components/admin/security/SecuritySettingsApprovals';
import { SessionActivityAudit } from '../../../components/admin/security/SessionActivityAudit';
import { UserManagement } from '../../../components/admin/security/UserManagement';
import { UsersDashboard } from '../../../components/admin/security/UsersDashboard';
import type { SecuritySectionTab } from '../../../types/security';

const SECURITY_TABS: Array<{
  id: SecuritySectionTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'users', label: 'Usuários', icon: Users },
  { id: 'create-user', label: 'Cadastrar usuário', icon: UserPlus },
  { id: 'roles-departments', label: 'Cargos e funções', icon: Briefcase },
  { id: 'groups', label: 'Grupos de usuários', icon: UsersRound },
  { id: 'access-profiles', label: 'Perfis de acesso', icon: ShieldCheck },
  { id: 'permissions', label: 'Permissões', icon: Sliders },
  { id: 'sessions', label: 'Sessões e dispositivos', icon: MonitorSmartphone },
  { id: 'activities', label: 'Histórico de atividades', icon: Activity },
  { id: 'audit', label: 'Auditoria', icon: FileSearch },
  { id: 'security-settings', label: 'Configurações de segurança', icon: Lock },
];

export function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser, switchDemoOperator, allDemoUsers } = useAdminAuthentication();
  const isOwner = currentUser?.roleId === 'role-owner';

  const initialTab = (searchParams.get('aba') as SecuritySectionTab) || 'overview';
  const [activeTab, setActiveTab] = useState<SecuritySectionTab>(
    SECURITY_TABS.some((t) => t.id === initialTab) ? initialTab : 'overview'
  );

  useEffect(() => {
    const paramTab = searchParams.get('aba') as SecuritySectionTab | null;
    if (paramTab && SECURITY_TABS.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab);
    } else if (!paramTab) {
      setActiveTab('overview');
    }
  }, [searchParams]);

  const handleSelectTab = (tab: SecuritySectionTab) => {
    setActiveTab(tab);
    setSearchParams({ aba: tab });
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Módulo */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-900/10 text-brand-900 text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck size={13} /> Central de Segurança e Governança (RBAC)
            </div>
            <h1 className="text-2xl font-serif font-bold text-stone-900">
              Usuários, Permissões e Segurança Administrativa
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-3xl">
              Gerencie operadores internos, cargos, departamentos, perfis de acesso granulares,
              controles financeiros, sessões demonstrativas, histórico de atividades e auditoria
              imutável preparada para <strong>Laravel Sanctum + MySQL 8.4</strong>.
            </p>
          </div>

          {/* Seletor rápido de operador demonstrativo ativo */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-stone-50 p-3 rounded-2xl border border-stone-200">
            <div className="text-xs">
              <p className="text-stone-500 font-medium flex items-center gap-1">
                <UserCheck size={13} className="text-brand-800" />
                Operador Ativo (Simulação RBAC)
              </p>
              <p className="font-bold text-stone-900">
                {currentUser ? `${currentUser.displayName} — ${currentUser.roleName}` : 'Nenhum'}
                {isOwner ? ' (Protegido)' : ''}
              </p>
            </div>
            <select
              aria-label="Alternar operador demonstrativo"
              value={currentUser?.id ?? ''}
              onChange={(e) => {
                if (e.target.value) switchDemoOperator(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-800"
            >
              {allDemoUsers
                .filter((u) => u.status === 'active')
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName} ({u.roleName})
                  </option>
                ))}
            </select>
            <Link
              to="/admin/login"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-brand-900/20 bg-white text-brand-900 hover:bg-brand-900 hover:text-white text-xs font-semibold transition-colors"
            >
              <KeyRound size={13} /> Tela de Login
            </Link>
          </div>
        </div>

        {/* Submenus Horizontais */}
        <div className="mt-5 pt-4 border-t border-stone-100 flex items-center gap-1.5 overflow-x-auto pb-1">
          {SECURITY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-brand-900 text-white shadow-xs'
                    : 'bg-stone-100/80 text-stone-700 hover:bg-stone-200/80'
                }`}
              >
                <Icon size={14} className={active ? 'text-gold-400' : 'text-stone-500'} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo da Aba Selecionada */}
      {activeTab === 'overview' && <UsersDashboard onNavigateTab={handleSelectTab} />}

      {activeTab === 'users' && (
        <UserManagement
          initialView="list"
          onFinishCreate={() => handleSelectTab('users')}
        />
      )}

      {activeTab === 'create-user' && (
        <UserManagement
          initialView="create"
          onFinishCreate={() => handleSelectTab('users')}
        />
      )}

      {activeTab === 'roles-departments' && (
        <DepartmentGroupsManagement mode="departments" />
      )}

      {activeTab === 'groups' && <DepartmentGroupsManagement mode="groups" />}

      {activeTab === 'access-profiles' && <RolePermissionStudio mode="profiles" />}

      {activeTab === 'permissions' && <RolePermissionStudio mode="permissions" />}

      {activeTab === 'sessions' && <SessionActivityAudit mode="sessions" />}

      {activeTab === 'activities' && <SessionActivityAudit mode="activities" />}

      {activeTab === 'audit' && <SessionActivityAudit mode="audit" />}

      {activeTab === 'security-settings' && <SecuritySettingsApprovals />}
    </div>
  );
}
