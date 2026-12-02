import { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Filter,
  Laptop,
  Lock,
  LogOut,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ADMIN_MODULE_LABELS } from '../../../data/securitySeed';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  useAdminActivitiesQuery,
  useAdminUsersQuery,
  useDemoSessionsQuery,
  useImmutableAuditsQuery,
  useLoginAttemptsQuery,
  useSecurityMutationHelper,
} from '../../../hooks/useSecurity';
import { UserService } from '../../../services/userService';
import type { AdminModuleKey, ImmutableAuditRecord } from '../../../types/security';

interface SessionActivityAuditProps {
  mode: 'sessions' | 'activities' | 'audit';
}

const OPERATION_LABELS: Record<ImmutableAuditRecord['operationType'], string> = {
  PRICE_CHANGE: 'Alteração de Preço',
  STOCK_ADJUST: 'Ajuste de Estoque',
  PAYMENT_UPDATE: 'Atualização de Pagamento',
  REFUND: 'Estorno Financeiro',
  EXPENSE_UPDATE: 'Movimentação de Despesa',
  FINANCIAL_ACCOUNT: 'Conta / Fechamento Financeiro',
  PERMISSION_CHANGE: 'Alteração de Permissão',
  USER_STATUS: 'Status / Bloqueio de Usuário',
  STORE_SETTINGS: 'Configuração / Aparência',
};

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  return iso.replace('T', ' ').slice(0, 16);
}

export function SessionActivityAudit({ mode }: SessionActivityAuditProps) {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useSecurityMutationHelper();

  const { data: users = [] } = useAdminUsersQuery();
  const { data: sessions = [] } = useDemoSessionsQuery();
  const { data: attempts = [] } = useLoginAttemptsQuery();
  const { data: activities = [] } = useAdminActivitiesQuery();
  const { data: audits = [] } = useImmutableAuditsQuery();

  const [sessionFilter, setSessionFilter] = useState<'all' | 'active' | 'terminated'>('all');
  const [activitySearch, setActivitySearch] = useState('');
  const [activityModule, setActivityModule] = useState<string>('all');
  const [activityUser, setActivityUser] = useState<string>('all');
  const [activityOutcome, setActivityOutcome] = useState<string>('all');

  const [auditSearch, setAuditSearch] = useState('');
  const [auditModule, setAuditModule] = useState<string>('all');
  const [auditOp, setAuditOp] = useState<string>('all');

  const actorName = currentUser?.fullName ?? 'Operador Demo';

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) =>
      sessionFilter === 'all' ? true : s.status === sessionFilter
    );
  }, [sessions, sessionFilter]);

  const filteredActivities = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    return activities.filter((act) => {
      if (activityModule !== 'all' && act.module !== activityModule) return false;
      if (activityUser !== 'all' && act.userId !== activityUser) return false;
      if (activityOutcome !== 'all' && act.outcome !== activityOutcome) return false;
      if (
        q &&
        !act.description.toLowerCase().includes(q) &&
        !act.userName.toLowerCase().includes(q) &&
        !act.activityType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activities, activityModule, activityOutcome, activitySearch, activityUser]);

  const filteredAudits = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return audits.filter((aud) => {
      if (auditModule !== 'all' && aud.module !== auditModule) return false;
      if (auditOp !== 'all' && aud.operationType !== auditOp) return false;
      if (
        q &&
        !aud.actorName.toLowerCase().includes(q) &&
        !aud.reason.toLowerCase().includes(q) &&
        !aud.previousValue.toLowerCase().includes(q) &&
        !aud.newValue.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [audits, auditModule, auditOp, auditSearch]);

  const handleTerminateSession = (sessionId: string, label: string) => {
    mut.mutate(
      () => UserService.terminateSession(sessionId, actorName),
      {
        onSuccess: () => {
          showToast(`Sessão demonstrativa ${label} encerrada.`, 'success');
        },
      }
    );
  };

  const handleTerminateAllUserSessions = (userId: string, userName: string) => {
    mut.mutate(
      () => UserService.terminateAllUserSessions(userId, actorName),
      {
        onSuccess: () => {
          showToast(`Todas as sessões demonstrativas de ${userName} foram encerradas.`, 'success');
        },
      }
    );
  };

  if (mode === 'sessions') {
    const activeCount = sessions.filter((s) => s.status === 'active').length;
    const terminatedCount = sessions.filter((s) => s.status !== 'active').length;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 flex items-start gap-2.5">
          <ShieldCheck size={16} className="shrink-0 mt-0.5 text-brand-800" />
          <div>
            <strong>Sessões Demonstrativas (Sem IP / Geolocalização Fictícios):</strong> No frontend
            demonstrativo registramos apenas rótulo de dispositivo, navegador e estado da sessão
            local. Em produção, tokens reais ficam sob responsabilidade do{' '}
            <strong>Laravel Sanctum / Sessions</strong> no servidor.
          </div>
        </div>

        {/* Resumo e Filtros */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSessionFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                sessionFilter === 'all'
                  ? 'bg-brand-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              Todas ({sessions.length})
            </button>
            <button
              type="button"
              onClick={() => setSessionFilter('active')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                sessionFilter === 'active'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              Ativas ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setSessionFilter('terminated')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                sessionFilter === 'terminated'
                  ? 'bg-stone-800 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              Encerradas ({terminatedCount})
            </button>
          </div>
        </div>

        {/* Lista de Sessões */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Sessões Ativas e Histórico de Dispositivos
              </h3>
              <p className="text-xs text-stone-500">
                Encerre acessos individuais ou desconecte todas as sessões de um operador.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Operador</th>
                  <th className="px-4 py-3 font-semibold">Sessão / Token Demo</th>
                  <th className="px-4 py-3 font-semibold">Dispositivo / Navegador</th>
                  <th className="px-4 py-3 font-semibold">Início / Última Atividade</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredSessions.map((session) => (
                  <tr key={session.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-stone-900">{session.userName}</p>
                      <p className="text-[11px] text-stone-500">{session.roleName}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-700">
                      {session.sessionTokenLabel}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-stone-800">
                        <Laptop size={14} className="text-brand-800 shrink-0" />
                        <div>
                          <p className="font-medium">{session.deviceLabel}</p>
                          <p className="text-[11px] text-stone-500">{session.browserLabel}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      <p>Início: {formatDateTime(session.startedAt)}</p>
                      <p className="text-[11px] text-stone-500">
                        Ativa em: {formatDateTime(session.lastActivityAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {session.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 size={12} /> Ativa
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-stone-200 text-stone-700">
                          <XCircle size={12} /> Encerrada
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {session.status === 'active' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleTerminateSession(session.id, session.sessionTokenLabel)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold transition-colors cursor-pointer"
                          >
                            <LogOut size={12} />
                            Encerrar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleTerminateAllUserSessions(session.userId, session.userName)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 font-medium transition-colors cursor-pointer"
                            title="Encerrar todas as sessões deste operador"
                          >
                            Todas do usuário
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-stone-400">Sessão finalizada</span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredSessions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                      Nenhuma sessão encontrada para o filtro selecionado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tentativas de Login */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100">
            <h3 className="text-sm font-bold text-stone-900">
              Registro de Tentativas de Autenticação (Demo)
            </h3>
            <p className="text-xs text-stone-500">
              Eventos de acesso realizados pela tela /admin/login demonstrativa.
            </p>
          </div>
          <div className="divide-y divide-stone-100">
            {attempts.slice(0, 15).map((attempt) => (
              <div
                key={attempt.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  {attempt.success ? (
                    <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  ) : (
                    <ShieldAlert size={15} className="text-rose-600 shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold text-stone-900">{attempt.email}</p>
                    <p className="text-[11px] text-stone-500">{attempt.reason}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      attempt.success
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {attempt.success ? 'Acesso Permitido' : 'Bloqueado / Negado'}
                  </span>
                  <span className="text-[11px] text-stone-500 flex items-center gap-1">
                    <Clock size={12} /> {formatDateTime(attempt.timestamp)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'activities') {
    return (
      <div className="space-y-6">
        <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-700">
            <Filter size={14} className="text-brand-800" />
            Filtros do Histórico Operacional
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                value={activitySearch}
                onChange={(e) => setActivitySearch(e.target.value)}
                placeholder="Buscar descrição ou usuário..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-800/20"
              />
            </div>

            <select
              value={activityUser}
              onChange={(e) => setActivityUser(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
            >
              <option value="all">Todos os usuários</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName}
                </option>
              ))}
            </select>

            <select
              value={activityModule}
              onChange={(e) => setActivityModule(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
            >
              <option value="all">Todos os módulos</option>
              <option value="autenticacao">Autenticação</option>
              {(Object.keys(ADMIN_MODULE_LABELS) as AdminModuleKey[]).map((key) => (
                <option key={key} value={key}>
                  {ADMIN_MODULE_LABELS[key]}
                </option>
              ))}
            </select>

            <select
              value={activityOutcome}
              onChange={(e) => setActivityOutcome(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
            >
              <option value="all">Todos os resultados</option>
              <option value="Sucesso">Sucesso</option>
              <option value="Negado (Demo)">Negado (Demo)</option>
              <option value="Pendente Aprovação">Pendente Aprovação</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                Histórico de Atividades Administrativas ({filteredActivities.length})
              </h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Data / Hora</th>
                  <th className="px-4 py-3 font-semibold">Operador</th>
                  <th className="px-4 py-3 font-semibold">Módulo</th>
                  <th className="px-4 py-3 font-semibold">Ação</th>
                  <th className="px-4 py-3 font-semibold">Descrição</th>
                  <th className="px-4 py-3 font-semibold">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 whitespace-nowrap text-stone-500 font-mono text-[11px]">
                      {formatDateTime(act.timestamp)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-stone-900">{act.userName}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 font-medium">
                        {act.module === 'autenticacao'
                          ? 'Autenticação'
                          : ADMIN_MODULE_LABELS[act.module] ?? act.module}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-stone-800">{act.activityType}</td>
                    <td className="px-4 py-3 text-stone-600 max-w-md">{act.description}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          act.outcome === 'Sucesso'
                            ? 'bg-emerald-100 text-emerald-800'
                            : act.outcome === 'Negado (Demo)'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {act.outcome}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredActivities.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                      Nenhuma atividade corresponde aos filtros informados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'audit' — estritamente somente leitura / append-only
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
        <Lock size={16} className="shrink-0 mt-0.5 text-amber-700" />
        <div>
          <strong>Trilha de Auditoria Imutável (Somente Leitura):</strong> Os registros abaixo
          documentam alterações sensíveis com valores anteriores, novos valores e justificativa.
          Não existem ações de edição ou exclusão neste painel — na API Laravel + MySQL 8.4, esta
          tabela opera em modo <em>append-only</em> protegido no banco.
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            type="text"
            value={auditSearch}
            onChange={(e) => setAuditSearch(e.target.value)}
            placeholder="Buscar ator, motivo, valor anterior ou novo..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-800/20"
          />
        </div>

        <select
          value={auditModule}
          onChange={(e) => setAuditModule(e.target.value)}
          className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
        >
          <option value="all">Todos os módulos</option>
          {(Object.keys(ADMIN_MODULE_LABELS) as AdminModuleKey[]).map((key) => (
            <option key={key} value={key}>
              {ADMIN_MODULE_LABELS[key]}
            </option>
          ))}
        </select>

        <select
          value={auditOp}
          onChange={(e) => setAuditOp(e.target.value)}
          className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
        >
          <option value="all">Todas as operações críticas</option>
          {(Object.keys(OPERATION_LABELS) as ImmutableAuditRecord['operationType'][]).map((op) => (
            <option key={op} value={op}>
              {OPERATION_LABELS[op]}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Registros de Auditoria ({filteredAudits.length})
            </h3>
            <p className="text-xs text-stone-500">
              Rastreamento permanente de alterações de preço, estoque, permissões e financeiro.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-900 text-gold-400 text-[11px] font-bold">
            <Lock size={11} /> Append-Only
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-600 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Timestamp / ID</th>
                <th className="px-4 py-3 font-semibold">Responsável</th>
                <th className="px-4 py-3 font-semibold">Módulo / Operação</th>
                <th className="px-4 py-3 font-semibold">Valor Anterior</th>
                <th className="px-4 py-3 font-semibold">Novo Valor</th>
                <th className="px-4 py-3 font-semibold">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredAudits.map((aud) => (
                <tr key={aud.id} className="hover:bg-stone-50/70">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-mono text-[11px] text-stone-700">
                      {formatDateTime(aud.timestamp)}
                    </p>
                    <p className="font-mono text-[10px] text-stone-400">{aud.id}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-stone-900">{aud.actorName}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-brand-900">
                      {ADMIN_MODULE_LABELS[aud.module] ?? aud.module}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {OPERATION_LABELS[aud.operationType]}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-rose-700 bg-rose-50/30 font-mono text-[11px] max-w-[200px]">
                    {aud.previousValue}
                  </td>
                  <td className="px-4 py-3 text-emerald-800 bg-emerald-50/30 font-mono text-[11px] max-w-[200px]">
                    {aud.newValue}
                  </td>
                  <td className="px-4 py-3 text-stone-700 max-w-xs">{aud.reason}</td>
                </tr>
              ))}
              {filteredAudits.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-500">
                    Nenhum registro de auditoria encontrado para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
