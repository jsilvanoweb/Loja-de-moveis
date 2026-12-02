import { useState, type FormEvent } from 'react';
import { Briefcase, Building2, Plus, Users } from 'lucide-react';
import {
  useAccessRolesQuery,
  useAdminUsersQuery,
  useDepartmentsQuery,
  useJobPositionsQuery,
  useSecurityMutationHelper,
  useUserGroupsQuery,
} from '../../../hooks/useSecurity';
import { PermissionService } from '../../../services/permissionService';
import { UserService } from '../../../services/userService';
import { useToast } from '../../../contexts/ToastContext';

interface DepartmentGroupsManagementProps {
  mode: 'departments' | 'groups';
}

export function DepartmentGroupsManagement({
  mode,
}: DepartmentGroupsManagementProps) {
  const { showToast } = useToast();
  const mutate = useSecurityMutationHelper();
  const { data: departments = [] } = useDepartmentsQuery();
  const { data: jobs = [] } = useJobPositionsQuery();
  const { data: groups = [] } = useUserGroupsQuery();
  const { data: roles = [] } = useAccessRolesQuery();
  const { data: users = [] } = useAdminUsersQuery();

  const [depName, setDepName] = useState('');
  const [depDesc, setDepDesc] = useState('');

  const [jobTitle, setJobTitle] = useState('');
  const [jobDepId, setJobDepId] = useState(departments[0]?.id ?? 'dep-admin');

  const [grpName, setGrpName] = useState('');
  const [grpDesc, setGrpDesc] = useState('');
  const [grpRoleId, setGrpRoleId] = useState(roles[3]?.id ?? 'role-seller');

  async function handleCreateDep(e: FormEvent) {
    e.preventDefault();
    if (!depName.trim()) return;
    await mutate.mutateAsync(() =>
      UserService.saveDepartment({
        id: `dep-${Date.now()}`,
        name: depName.trim(),
        description: depDesc.trim() || 'Departamento operacional',
        active: true,
      })
    );
    setDepName('');
    setDepDesc('');
    showToast('Departamento cadastrado!', 'success');
  }

  async function handleCreateJob(e: FormEvent) {
    e.preventDefault();
    if (!jobTitle.trim()) return;
    const dep = departments.find((d) => d.id === jobDepId);
    await mutate.mutateAsync(() =>
      UserService.saveJobPosition({
        id: `job-${Date.now()}`,
        title: jobTitle.trim(),
        departmentId: jobDepId,
        departmentName: dep?.name ?? 'Geral',
        active: true,
      })
    );
    setJobTitle('');
    showToast('Cargo cadastrado!', 'success');
  }

  async function handleCreateGroup(e: FormEvent) {
    e.preventDefault();
    if (!grpName.trim()) return;
    await mutate.mutateAsync(() =>
      PermissionService.saveGroup({
        id: `grp-${Date.now()}`,
        name: grpName.trim(),
        description: grpDesc.trim() || 'Grupo operacional',
        defaultRoleId: grpRoleId,
        memberUserIds: [],
        extraPermissions: [],
        active: true,
      })
    );
    setGrpName('');
    setGrpDesc('');
    showToast('Grupo de usuários criado!', 'success');
  }

  async function toggleMemberInGroup(groupId: string, userId: string) {
    const grp = groups.find((g) => g.id === groupId);
    const user = users.find((u) => u.id === userId);
    if (!grp || !user) return;

    const exists = grp.memberUserIds.includes(userId);
    const nextMembers = exists
      ? grp.memberUserIds.filter((id) => id !== userId)
      : [...grp.memberUserIds, userId];

    const nextUserGroups = exists
      ? user.groupIds.filter((id) => id !== groupId)
      : Array.from(new Set([...user.groupIds, groupId]));

    await mutate.mutateAsync(() => {
      PermissionService.saveGroup({ ...grp, memberUserIds: nextMembers });
      UserService.upsertUser({ ...user, groupIds: nextUserGroups });
    });
  }

  return (
    <div className="space-y-6">
      {mode === 'departments' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Departamentos */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Building2 size={17} className="text-brand-800" />
              Departamentos ({departments.length})
            </h3>
            <form onSubmit={handleCreateDep} className="flex gap-2 text-xs">
              <input
                type="text"
                value={depName}
                onChange={(e) => setDepName(e.target.value)}
                placeholder="Novo departamento..."
                className="flex-1 h-9 px-3 rounded-xl border border-stone-200"
                required
              />
              <button
                type="submit"
                className="px-3.5 h-9 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Adicionar
              </button>
            </form>
            <div className="space-y-2">
              {departments.map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-stone-900">{d.name}</p>
                    <p className="text-[11px] text-stone-500">{d.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      mutate.mutate(() =>
                        UserService.saveDepartment({ ...d, active: !d.active })
                      )
                    }
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      d.active
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-stone-200 text-stone-500'
                    }`}
                  >
                    {d.active ? 'Ativo' : 'Inativo'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Cargos e Funções */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Briefcase size={17} className="text-brand-800" />
              Cargos e Funções ({jobs.length})
            </h3>
            <form onSubmit={handleCreateJob} className="flex flex-wrap gap-2 text-xs">
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Nome do cargo..."
                className="flex-1 h-9 px-3 rounded-xl border border-stone-200"
                required
              />
              <select
                value={jobDepId}
                onChange={(e) => setJobDepId(e.target.value)}
                className="h-9 px-2.5 rounded-xl border border-stone-200"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3.5 h-9 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Criar
              </button>
            </form>
            <div className="space-y-2">
              {jobs.map((j) => (
                <div
                  key={j.id}
                  className="p-3 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-stone-900">{j.title}</p>
                    <p className="text-[11px] text-stone-500">
                      Departamento: {j.departmentName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      mutate.mutate(() =>
                        UserService.saveJobPosition({ ...j, active: !j.active })
                      )
                    }
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      j.active
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-stone-200 text-stone-500'
                    }`}
                  >
                    {j.active ? 'Ativo' : 'Inativo'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateGroup}
            className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs"
          >
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Users size={17} className="text-brand-800" />
              Grupos de Usuários & Equipes ({groups.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                value={grpName}
                onChange={(e) => setGrpName(e.target.value)}
                placeholder="Nome do grupo *"
                className="h-10 px-3 rounded-xl border border-stone-200 font-bold"
                required
              />
              <input
                type="text"
                value={grpDesc}
                onChange={(e) => setGrpDesc(e.target.value)}
                placeholder="Descrição"
                className="h-10 px-3 rounded-xl border border-stone-200"
              />
              <select
                value={grpRoleId}
                onChange={(e) => setGrpRoleId(e.target.value)}
                className="h-10 px-3 rounded-xl border border-stone-200"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    Perfil padrão: {r.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-10 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Criar Grupo
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((grp) => (
              <div
                key={grp.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-extrabold text-stone-900">{grp.name}</h4>
                    <p className="text-xs text-stone-500">{grp.description}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-900 text-[10px] font-bold">
                    {grp.memberUserIds.length} integrante(s)
                  </span>
                </div>
                <div className="pt-2 border-t border-stone-100">
                  <p className="text-[11px] font-bold text-stone-500 mb-2">
                    Integrantes (um usuário pode participar de múltiplos grupos):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {users.map((u) => {
                      const inGroup = grp.memberUserIds.includes(u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => toggleMemberInGroup(grp.id, u.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            inGroup
                              ? 'bg-brand-900 text-white'
                              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                          }`}
                        >
                          {inGroup ? '✓ ' : '+ '}
                          {u.displayName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
