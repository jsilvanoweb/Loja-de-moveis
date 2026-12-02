import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  DollarSign,
  Grid,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ADMIN_MODULE_LABELS,
  PERMISSION_CATALOG,
  PERMISSION_MATRIX_ACTIONS,
} from '../../../data/securitySeed';
import {
  useAccessRolesQuery,
  useSecurityMutationHelper,
} from '../../../hooks/useSecurity';
import { PermissionService } from '../../../services/permissionService';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import type {
  AccessRoleProfile,
  AdminModuleKey,
  PermissionKey,
} from '../../../types/security';

interface RolePermissionStudioProps {
  mode: 'profiles' | 'permissions';
}

export function RolePermissionStudio({ mode }: RolePermissionStudioProps) {
  const { showToast } = useToast();
  const mutate = useSecurityMutationHelper();
  const { currentUser } = useAdminAuthentication();
  const { data: roles = [] } = useAccessRolesQuery();

  const [selectedRoleId, setSelectedRoleId] = useState(
    roles[3]?.id ?? roles[0]?.id ?? 'role-seller'
  );
  const [subView, setSubView] = useState<'granular' | 'matrix' | 'financial'>(
    'matrix'
  );

  // Criar perfil personalizado
  const [newRoleOpen, setNewRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const selectedRole =
    roles.find((r) => r.id === selectedRoleId) ?? roles[0];
  const dangerousAlerts = PermissionService.detectDangerousCombinations();
  const modulesList = Object.keys(ADMIN_MODULE_LABELS) as AdminModuleKey[];

  async function handleTogglePermission(permKey: PermissionKey) {
    if (!selectedRole) return;
    try {
      await mutate.mutateAsync(() =>
        PermissionService.togglePermissionOnRole(
          selectedRole.id,
          permKey,
          currentUser?.fullName
        )
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bloqueado.', 'error');
    }
  }

  async function handleModuleBulk(mod: AdminModuleKey, enabled: boolean) {
    if (!selectedRole) return;
    try {
      await mutate.mutateAsync(() =>
        PermissionService.setModulePermissionsOnRole(
          selectedRole.id,
          mod,
          enabled,
          currentUser?.fullName
        )
      );
      showToast(
        enabled
          ? `Todas permissões de ${ADMIN_MODULE_LABELS[mod]} habilitadas.`
          : `Permissões de ${ADMIN_MODULE_LABELS[mod]} removidas.`,
        'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Operação protegida.', 'error');
    }
  }

  async function handleCreateRole(e: FormEvent) {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    const created: AccessRoleProfile = {
      id: `role-${Date.now()}`,
      slug: newRoleName.trim().toLowerCase().replace(/\s+/g, '-'),
      name: newRoleName.trim().toUpperCase(),
      description: newRoleDesc.trim() || 'Perfil personalizado',
      badgeColor: '#0284c7',
      isEditable: true,
      permissions: ['dashboard.view'],
      createdAt: new Date().toISOString().slice(0, 10),
    };
    await mutate.mutateAsync(() =>
      PermissionService.saveRole(created, currentUser?.fullName)
    );
    setSelectedRoleId(created.id);
    setNewRoleName('');
    setNewRoleDesc('');
    setNewRoleOpen(false);
    showToast(`Perfil "${created.name}" criado!`, 'success');
  }

  const financialSpecialPerms = PERMISSION_CATALOG.filter(
    (p) => p.module === 'financeiro' && p.key.includes('_') === false && !['view', 'create', 'edit', 'delete', 'approve', 'export', 'print', 'configure'].includes(p.key.split('.')[1])
  ).concat(
    PERMISSION_CATALOG.filter(
      (p) => p.key === 'financeiro.operating_result' || p.key === 'financeiro.cash_close'
    )
  );

  return (
    <div className="space-y-6">
      {/* Alertas de Combinações Perigosas */}
      {dangerousAlerts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <p className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
            <AlertTriangle size={16} className="text-amber-700" />
            Alertas de Combinações Sensíveis na Matriz RBAC
          </p>
          {dangerousAlerts.map((al, i) => (
            <p key={`${al.roleId}-${i}`} className="text-xs text-amber-900">
              • <strong>{al.roleName}:</strong> {al.description}
            </p>
          ))}
        </div>
      )}

      {/* Seletor de Perfis */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <ShieldCheck size={17} className="text-brand-800" />
              Perfis de Acesso Configuráveis ({roles.length})
            </h3>
            <p className="text-xs text-stone-500">
              Todos os perfis podem ser ajustados ou expandidos; o perfil PROPRIETÁRIO preserva proteção contra remoção do gerenciamento administrativo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewRoleOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={14} /> Novo Perfil Personalizado
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {roles.map((r) => {
            const active = selectedRole?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedRoleId(r.id)}
                className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'border-brand-900 bg-brand-50 ring-2 ring-brand-700/15'
                    : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-stone-900">{r.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-[10px] font-bold">
                    {r.permissions.length} perm.
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 mt-1 line-clamp-2">
                  {r.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {mode === 'permissions' && selectedRole && (
        <div className="space-y-4">
          {/* Abas internas: Matriz, Granular por Categoria, Controle Financeiro */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSubView('matrix')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  subView === 'matrix'
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-700'
                }`}
              >
                <Grid size={14} /> Matriz de Permissões ({selectedRole.name})
              </button>
              <button
                type="button"
                onClick={() => setSubView('granular')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  subView === 'granular'
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-700'
                }`}
              >
                Permissões Detalhadas por Módulo
              </button>
              <button
                type="button"
                onClick={() => setSubView('financial')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  subView === 'financial'
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-700'
                }`}
              >
                <DollarSign size={14} /> Controle Financeiro Granular
              </button>
            </div>
          </div>

          {subView === 'matrix' && (
            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                    <tr>
                      <th className="px-4 py-3">Módulo</th>
                      {PERMISSION_MATRIX_ACTIONS.map((act) => (
                        <th key={act.key} className="px-3 py-3 text-center">
                          {act.label}
                        </th>
                      ))}
                      <th className="px-4 py-3 text-right">Categoria</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {modulesList.map((mod) => (
                      <tr key={mod}>
                        <td className="px-4 py-3 font-bold text-stone-900">
                          {ADMIN_MODULE_LABELS[mod]}
                        </td>
                        {PERMISSION_MATRIX_ACTIONS.map((act) => {
                          const key = `${mod}.${act.key}` as PermissionKey;
                          const checked = selectedRole.permissions.includes(key);
                          return (
                            <td key={key} className="px-3 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleTogglePermission(key)}
                                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                                  checked
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-stone-100 text-stone-400 hover:bg-stone-200'
                                }`}
                                title={`${checked ? 'Sim' : 'Não'} — ${ADMIN_MODULE_LABELS[mod]} (${act.label})`}
                              >
                                {checked ? <Check size={14} /> : '—'}
                              </button>
                            </td>
                          );
                        })}
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                          <button
                            type="button"
                            onClick={() => handleModuleBulk(mod, true)}
                            className="px-2 py-1 rounded bg-brand-50 text-brand-900 text-[10px] font-bold cursor-pointer"
                          >
                            Todas
                          </button>
                          <button
                            type="button"
                            onClick={() => handleModuleBulk(mod, false)}
                            className="px-2 py-1 rounded bg-stone-100 text-stone-600 text-[10px] font-bold cursor-pointer"
                          >
                            Limpar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subView === 'granular' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {modulesList.map((mod) => {
                const modItems = PERMISSION_CATALOG.filter((p) => p.module === mod);
                return (
                  <div
                    key={mod}
                    className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                      <h4 className="text-xs font-extrabold text-stone-900">
                        {ADMIN_MODULE_LABELS[mod]}
                      </h4>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handleModuleBulk(mod, true)}
                          className="text-[10px] font-bold text-brand-900 hover:underline cursor-pointer"
                        >
                          Tudo
                        </button>
                        <span className="text-stone-300">|</span>
                        <button
                          type="button"
                          onClick={() => handleModuleBulk(mod, false)}
                          className="text-[10px] font-bold text-stone-500 hover:underline cursor-pointer"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {modItems.map((perm) => {
                        const checked = selectedRole.permissions.includes(perm.key);
                        return (
                          <label
                            key={perm.key}
                            className="flex items-center justify-between gap-2 text-xs py-1 cursor-pointer"
                          >
                            <span className="text-stone-700">{perm.label}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleTogglePermission(perm.key)}
                              className="accent-brand-900"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {subView === 'financial' && (
            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs">
              <div>
                <h4 className="text-sm font-extrabold text-stone-900">
                  Controle Granular de Acesso ao Financeiro — {selectedRole.name}
                </h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  Permite liberar consulta de faturamento ou vendas sem expor custos de mercadorias (CMV), margens de lucro ou configurações financeiras. No Laravel, cada endpoint validará a Policy correspondente.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {financialSpecialPerms.map((perm) => {
                  const checked = selectedRole.permissions.includes(perm.key);
                  return (
                    <label
                      key={perm.key}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer ${
                        checked
                          ? 'border-brand-700 bg-brand-50/50'
                          : 'border-stone-200 bg-stone-50'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-extrabold text-stone-900">
                          {perm.label}
                        </p>
                        <p className="text-[11px] text-stone-500">{perm.description}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleTogglePermission(perm.key)}
                        className="accent-brand-900 w-4 h-4"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {newRoleOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateRole}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Novo Perfil de Acesso
              </h4>
              <button type="button" onClick={() => setNewRoleOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <input
                type="text"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="Nome do perfil (ex: SUPERVISOR LOJA) *"
                className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
                required
              />
              <textarea
                rows={2}
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                placeholder="Descrição das responsabilidades"
                className="w-full p-3 rounded-xl border border-stone-200"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewRoleOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Criar Perfil
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
