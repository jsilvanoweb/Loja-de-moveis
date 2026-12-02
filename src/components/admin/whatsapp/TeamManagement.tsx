import { useState, type FormEvent } from 'react';
import { Lock, Plus, ShieldCheck, Users } from 'lucide-react';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import { useAdminUsersQuery } from '../../../hooks/useSecurity';
import {
  useWhatsAppMutationHelper,
  useWhatsAppTeamsQuery,
} from '../../../hooks/useWhatsApp';
import { ConversationService } from '../../../services/conversationService';
import type { SupportTeam } from '../../../types/whatsapp';

export function TeamManagement() {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useWhatsAppMutationHelper();

  const { data: teams = [] } = useWhatsAppTeamsQuery();
  const { data: staffUsers = [] } = useAdminUsersQuery();

  const [name, setName] = useState('');
  const [departmentName, setDepartmentName] = useState('');
  const [description, setDescription] = useState('');
  const [hoursSummary, setHoursSummary] = useState('Seg a Sex 09h-18h');
  const [restricted, setRestricted] = useState(false);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const handleCreateTeam = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !departmentName.trim()) return;
    const team: SupportTeam = {
      id: `team-${Date.now()}`,
      name: name.trim(),
      departmentName: departmentName.trim(),
      description: description.trim() || 'Equipe configurada na Central de Atendimento.',
      leaderUserId: staffUsers[0]?.id ?? 'usr-owner',
      memberUserIds: staffUsers[0]?.id ? [staffUsers[0].id] : [],
      serviceHoursSummary: hoursSummary,
      queueMode: 'manual',
      restrictedAccess: restricted,
      active: true,
    };
    mut.mutate(() => ConversationService.upsertTeam(team, actorName), {
      onSuccess: () => {
        setName('');
        setDepartmentName('');
        setDescription('');
        showToast(`Equipe "${team.name}" criada com sucesso.`, 'success');
      },
    });
  };

  const toggleMember = (team: SupportTeam, userId: string) => {
    const exists = team.memberUserIds.includes(userId);
    const nextMembers = exists
      ? team.memberUserIds.filter((id) => id !== userId)
      : [...team.memberUserIds, userId];

    mut.mutate(() =>
      ConversationService.upsertTeam(
        { ...team, memberUserIds: nextMembers },
        actorName
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950 flex items-start gap-2.5">
        <ShieldCheck size={17} className="shrink-0 mt-0.5 text-brand-800" />
        <div>
          <strong>Integração Direta com Usuários da Etapa 16:</strong> As equipes reutilizam os
          usuários já cadastrados em <strong>Usuários e Permissões</strong> — nenhum cadastro de
          funcionário é duplicado. Equipes marcadas como restritas protegem filas sensíveis (como
          Financeiro).
        </div>
      </div>

      {/* Formulário Nova Equipe */}
      <form
        onSubmit={handleCreateTeam}
        className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs"
      >
        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
          <Plus size={16} className="text-brand-800" />
          Criar Nova Equipe de Atendimento
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Nome da equipe (ex.: Orçamentos)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200"
          />
          <input
            type="text"
            required
            placeholder="Departamento (ex.: Comercial)"
            value={departmentName}
            onChange={(e) => setDepartmentName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200"
          />
          <input
            type="text"
            placeholder="Horário da equipe"
            value={hoursSummary}
            onChange={(e) => setHoursSummary(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200"
          />
          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
            <input
              type="checkbox"
              checked={restricted}
              onChange={(e) => setRestricted(e.target.checked)}
              className="rounded border-stone-300 text-brand-900"
            />
            <span className="font-semibold">Acesso restrito a membros/admins</span>
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Descrição das atribuições..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-stone-200"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-brand-900 text-white font-semibold hover:bg-brand-800 cursor-pointer"
          >
            Salvar Equipe
          </button>
        </div>
      </form>

      {/* Lista de Equipes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {teams.map((team) => (
          <div
            key={team.id}
            className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Users size={15} className="text-brand-800" />
                  <h4 className="text-sm font-bold text-stone-900">{team.name}</h4>
                  {team.restrictedAccess && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                      <Lock size={10} /> Restrita
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Depto: <strong>{team.departmentName}</strong> • {team.serviceHoursSummary}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  mut.mutate(() =>
                    ConversationService.upsertTeam(
                      { ...team, active: !team.active },
                      actorName
                    )
                  )
                }
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  team.active
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-200 text-stone-600'
                }`}
              >
                {team.active ? 'Ativa' : 'Pausada'}
              </button>
            </div>

            <p className="text-stone-600">{team.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-stone-600">Responsável</span>
                <select
                  value={team.leaderUserId}
                  onChange={(e) =>
                    mut.mutate(() =>
                      ConversationService.upsertTeam(
                        { ...team, leaderUserId: e.target.value },
                        actorName
                      )
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white"
                >
                  {staffUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} ({u.roleName})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-stone-600">Modo da fila</span>
                <select
                  value={team.queueMode}
                  onChange={(e) =>
                    mut.mutate(() =>
                      ConversationService.upsertTeam(
                        {
                          ...team,
                          queueMode: e.target.value as SupportTeam['queueMode'],
                        },
                        actorName
                      )
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white"
                >
                  <option value="manual">Atribuição Manual</option>
                  <option value="priority_queue">Fila por Prioridade</option>
                  <option value="round_robin_future">Round-Robin (Laravel futuro)</option>
                </select>
              </label>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-stone-100">
              <p className="text-[11px] font-bold text-stone-700">
                Funcionários Vinculados ({team.memberUserIds.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {staffUsers.map((u) => {
                  const member = team.memberUserIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleMember(team, u.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        member
                          ? 'bg-brand-900 text-white'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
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
  );
}
