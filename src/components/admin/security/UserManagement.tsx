import { useState, type FormEvent } from 'react';
import {
  Ban,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import {
  useAccessRolesQuery,
  useAdminUsersQuery,
  useDepartmentsQuery,
  useJobPositionsQuery,
  useSecurityMutationHelper,
  useUserGroupsQuery,
} from '../../../hooks/useSecurity';
import { UserService } from '../../../services/userService';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import type { AdminUserRecord, AdminUserStatus } from '../../../types/security';

interface UserManagementProps {
  initialView: 'list' | 'create';
  onFinishCreate?: () => void;
}

export function UserManagement({
  initialView,
  onFinishCreate,
}: UserManagementProps) {
  const { showToast } = useToast();
  const mutate = useSecurityMutationHelper();
  const { currentUser } = useAdminAuthentication();
  const { data: users = [] } = useAdminUsersQuery();
  const { data: roles = [] } = useAccessRolesQuery();
  const { data: departments = [] } = useDepartmentsQuery();
  const { data: jobs = [] } = useJobPositionsQuery();
  const { data: groups = [] } = useUserGroupsQuery();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [profileUser, setProfileUser] = useState<AdminUserRecord | null>(null);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [showForm, setShowForm] = useState(initialView === 'create');

  // Campos do formulário (sem senhas!)
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState('');
  const [jobTitleId, setJobTitleId] = useState(jobs[0]?.id ?? 'job-seller');
  const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? 'dep-vendas');
  const [roleId, setRoleId] = useState(roles[3]?.id ?? 'role-seller');
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [status, setStatus] = useState<AdminUserStatus>('active');
  const [notes, setNotes] = useState('');

  function startEdit(u: AdminUserRecord) {
    setEditingId(u.id);
    setFullName(u.fullName);
    setDisplayName(u.displayName);
    setEmail(u.email);
    setPhone(u.phone);
    setAvatar(u.avatar ?? '');
    setJobTitleId(u.jobTitleId);
    setDepartmentId(u.departmentId);
    setRoleId(u.roleId);
    setSelectedGroups(u.groupIds);
    setStatus(u.status);
    setNotes(u.notes);
    setShowForm(true);
  }

  function resetForm() {
    setEditingId(undefined);
    setFullName('');
    setDisplayName('');
    setEmail('');
    setPhone('');
    setAvatar('');
    setSelectedGroups([]);
    setStatus('active');
    setNotes('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const dep = departments.find((d) => d.id === departmentId);
    const job = jobs.find((j) => j.id === jobTitleId);
    const role = roles.find((r) => r.id === roleId);

    try {
      await mutate.mutateAsync(() =>
        UserService.upsertUser(
          {
            id: editingId,
            fullName: fullName.trim(),
            displayName: displayName.trim() || fullName.trim().split(' ')[0],
            email: email.trim(),
            phone: phone.trim(),
            avatar: avatar.trim() || undefined,
            jobTitleId,
            jobTitleName: job?.title ?? 'Colaborador',
            departmentId,
            departmentName: dep?.name ?? 'Geral',
            groupIds: selectedGroups,
            roleId,
            roleName: role?.name ?? 'VENDEDOR',
            directPermissions: [],
            status,
            notes: notes.trim(),
          },
          currentUser?.fullName
        )
      );
      showToast(
        editingId ? 'Usuário atualizado!' : 'Usuário demonstrativo cadastrado!',
        'success'
      );
      resetForm();
      setShowForm(false);
      onFinishCreate?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao salvar usuário.', 'error');
    }
  }

  async function handleChangeStatus(u: AdminUserRecord, nextStatus: AdminUserStatus) {
    try {
      await mutate.mutateAsync(() =>
        UserService.setUserStatus(u.id, nextStatus, currentUser?.fullName)
      );
      showToast(`Status de "${u.displayName}" alterado para ${nextStatus}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Operação bloqueada.', 'error');
    }
  }

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.roleId !== roleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.departmentName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div>
              <h3 className="text-base font-extrabold text-stone-900">
                {editingId ? 'Editar Usuário Administrativo' : 'Cadastrar Novo Usuário (Demo)'}
              </h3>
              <p className="text-xs text-stone-500">
                Senhas reais não são criadas no frontend; na etapa Laravel o convite enviará definição segura de senha.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="p-1.5 rounded-lg hover:bg-stone-100"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
            <div>
              <label className="block font-bold mb-1">Nome Completo *</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 font-semibold"
                required
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Nome de Exibição</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">E-mail (Único) *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
                required
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Telefone / Ramal</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Departamento</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Cargo / Função</label>
              <select
                value={jobTitleId}
                onChange={(e) => setJobTitleId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Perfil de Acesso</label>
              <select
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Situação</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AdminUserStatus)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
              >
                <option value="active">Ativo</option>
                <option value="invited">Convite Pendente</option>
                <option value="inactive">Inativo</option>
                <option value="blocked">Bloqueado</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Grupos Vinculados</label>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {groups.map((g) => (
                  <label
                    key={g.id}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-100 text-[11px] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedGroups.includes(g.id)}
                      onChange={() =>
                        setSelectedGroups((prev) =>
                          prev.includes(g.id)
                            ? prev.filter((id) => id !== g.id)
                            : [...prev, g.id]
                        )
                      }
                      className="accent-brand-900"
                    />
                    {g.name}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Observações Internas</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
            >
              {editingId ? 'Salvar Alterações' : 'Cadastrar Usuário'}
            </button>
          </div>
        </form>
      )}

      {/* Barra de listagem */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar usuário ou e-mail..."
            className="h-9 px-3 rounded-xl border border-stone-200 w-56"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-stone-200 font-semibold"
          >
            <option value="all">Todos perfis</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
        >
          <Plus size={14} /> Cadastrar Usuário
        </button>
      </div>

      {/* Tabela de Usuários */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Usuário</th>
                <th className="px-4 py-3">Cargo / Departamento</th>
                <th className="px-4 py-3">Perfil</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Último Acesso</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">{u.fullName}</p>
                    <p className="text-[11px] text-stone-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-stone-800">{u.jobTitleName}</p>
                    <p className="text-[10px] text-stone-400">{u.departmentName}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-900 text-[10px] font-extrabold">
                      {u.roleName}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.status === 'active'
                          ? 'bg-emerald-100 text-emerald-700'
                          : u.status === 'blocked'
                            ? 'bg-red-100 text-red-700'
                            : u.status === 'invited'
                              ? 'bg-sky-100 text-sky-700'
                              : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {u.status === 'active'
                        ? 'Ativo'
                        : u.status === 'blocked'
                          ? 'Bloqueado'
                          : u.status === 'invited'
                            ? 'Convite'
                            : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-stone-500">
                    {u.lastAccessAt ? u.lastAccessAt.slice(0, 10) : 'Nunca acessou'}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    <button
                      type="button"
                      onClick={() => setProfileUser(u)}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-600 cursor-pointer"
                      title="Visualizar perfil"
                    >
                      <Eye size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(u)}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-700 cursor-pointer"
                      title="Editar usuário"
                    >
                      <Edit3 size={13} />
                    </button>
                    {u.status === 'blocked' ? (
                      <button
                        type="button"
                        onClick={() => handleChangeStatus(u, 'active')}
                        className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 cursor-pointer"
                        title="Desbloquear acesso"
                      >
                        <Unlock size={13} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleChangeStatus(u, 'blocked')}
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 cursor-pointer"
                        title="Bloquear acesso"
                      >
                        <Ban size={13} />
                      </button>
                    )}
                    {u.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => handleChangeStatus(u, 'active')}
                        className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 cursor-pointer"
                        title="Ativar usuário"
                      >
                        <CheckCircle2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Perfil do Usuário */}
      {profileUser && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
                <UserCheck size={17} className="text-brand-800" />
                Perfil do Operador
              </h4>
              <button type="button" onClick={() => setProfileUser(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="text-xs space-y-1.5">
              <p><strong>Nome:</strong> {profileUser.fullName}</p>
              <p><strong>E-mail:</strong> {profileUser.email}</p>
              <p><strong>Telefone:</strong> {profileUser.phone || '—'}</p>
              <p><strong>Cargo:</strong> {profileUser.jobTitleName} ({profileUser.departmentName})</p>
              <p><strong>Perfil RBAC:</strong> {profileUser.roleName}</p>
              <p><strong>Cadastrado em:</strong> {profileUser.createdAt}</p>
              <p><strong>Observações:</strong> {profileUser.notes || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
