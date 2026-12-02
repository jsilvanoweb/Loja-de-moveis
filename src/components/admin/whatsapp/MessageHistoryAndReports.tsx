import { useMemo, useState } from 'react';
import {
  BarChart3,
  History,
  Search,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdminUsersQuery } from '../../../hooks/useSecurity';
import {
  useConversationsQuery,
  useMessageHistoryQuery,
  usePostSaleSurveysQuery,
  useWhatsAppTeamsQuery,
} from '../../../hooks/useWhatsApp';
import { WhatsAppService } from '../../../services/whatsappService';

interface MessageHistoryAndReportsProps {
  mode: 'history' | 'reports';
}

export function MessageHistoryAndReports({ mode }: MessageHistoryAndReportsProps) {
  const { data: history = [] } = useMessageHistoryQuery();
  const { data: teams = [] } = useWhatsAppTeamsQuery();
  const { data: users = [] } = useAdminUsersQuery();
  const { data: conversations = [] } = useConversationsQuery();
  const { data: postSale } = usePostSaleSurveysQuery();

  const [histSearch, setHistSearch] = useState('');
  const [histStatus, setHistStatus] = useState('all');

  const [filterUser, setFilterUser] = useState('all');
  const [filterTeam, setFilterTeam] = useState('all');
  const [startDate, setStartDate] = useState('2026-11-01');
  const [endDate, setEndDate] = useState('2026-12-31');

  const filteredHistory = useMemo(() => {
    const q = histSearch.trim().toLowerCase();
    return history.filter((item) => {
      if (histStatus !== 'all' && item.status !== histStatus) return false;
      if (
        q &&
        !item.customerName.toLowerCase().includes(q) &&
        !item.messagePreview.toLowerCase().includes(q) &&
        !item.responsibleName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [history, histSearch, histStatus]);

  const reportMetrics = useMemo(
    () =>
      WhatsAppService.computeMetrics({
        userId: filterUser,
        teamId: filterTeam,
        startDate,
        endDate,
      }),
    [filterTeam, filterUser, startDate, endDate]
  );

  const byTeamData = useMemo(() => {
    return teams.map((t) => ({
      name: t.name.split(' ')[0],
      atendimentos: conversations.filter((c) => c.teamId === t.id).length,
    }));
  }, [conversations, teams]);

  if (mode === 'history') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Estados Demonstrativos Identificados:</strong> Telefones são exibidos
            parcialmente mascarados e todos os status (<code>Enviado (Demo)</code>,{' '}
            <code>Lido (Demo)</code>, <code>Rascunho</code>) representam registros simulados.
            Estados reais de entrega somente existirão após confirmação dos webhooks oficiais da
            Meta no backend Laravel.
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="text"
              value={histSearch}
              onChange={(e) => setHistSearch(e.target.value)}
              placeholder="Buscar por cliente, mensagem ou responsável..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-stone-200"
            />
          </div>

          <select
            value={histStatus}
            onChange={(e) => setHistStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
          >
            <option value="all">Todos os status</option>
            <option value="Rascunho">Rascunho</option>
            <option value="Aguardando envio">Aguardando envio</option>
            <option value="Enviado (Demo)">Enviado (Demo)</option>
            <option value="Entregue (Demo)">Entregue (Demo)</option>
            <option value="Lido (Demo)">Lido (Demo)</option>
            <option value="Falhou (Demo)">Falhou (Demo)</option>
            <option value="Cancelado">Cancelado</option>
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 flex items-center gap-2">
            <History size={16} className="text-brand-800" />
            <h3 className="text-sm font-bold text-stone-900">
              Histórico de Mensagens ({filteredHistory.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Cliente / Telefone Mascarado</th>
                  <th className="px-4 py-3 font-semibold">Tipo / Modelo</th>
                  <th className="px-4 py-3 font-semibold">Mensagem</th>
                  <th className="px-4 py-3 font-semibold">Data / Responsável</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-stone-900">{item.customerName}</p>
                      <p className="font-mono text-[11px] text-stone-500">
                        {item.maskedPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-brand-900">{item.messageType}</p>
                      {item.templateName && (
                        <p className="font-mono text-[10px] text-stone-500">
                          {item.templateName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-stone-700 max-w-sm">
                      {item.messagePreview}
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      <p className="font-mono text-[11px]">
                        {item.timestamp.replace('T', ' ').slice(0, 16)}
                      </p>
                      <p className="text-[11px]">{item.responsibleName}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'reports'
  const resolutionRate =
    reportMetrics.totalConversations > 0
      ? Math.round(
          (reportMetrics.closedConversations / reportMetrics.totalConversations) * 100
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong>Métricas Demonstrativas Separadas:</strong> Os indicadores de atendimento e
          pesquisa de satisfação refletem apenas registros locais demonstrativos sem misturar dados
          reais de produção.
        </div>
        <Link
          to="/admin/relatorios"
          className="font-bold underline text-amber-950 hover:text-brand-900"
        >
          Integrar com BI (Etapa 15) →
        </Link>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Data inicial</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Data final</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Funcionário</span>
          <select
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
          >
            <option value="all">Todos funcionários</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.displayName}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Equipe</span>
          <select
            value={filterTeam}
            onChange={(e) => setFilterTeam(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
          >
            <option value="all">Todas equipes</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
          <p className="text-stone-500 font-semibold">Conversas recebidas</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">
            {reportMetrics.totalConversations}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
          <p className="text-stone-500 font-semibold">Conversas encerradas</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            {reportMetrics.closedConversations}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
          <p className="text-stone-500 font-semibold">Taxa de resolução</p>
          <p className="text-2xl font-extrabold text-brand-900 mt-1">{resolutionRate}%</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
          <p className="text-stone-500 font-semibold">T.M. 1ª Resposta</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">
            {reportMetrics.avgFirstResponseMinutes} min
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
          <p className="text-stone-500 font-semibold">Pesquisas (Modelos Demo)</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1 flex items-center gap-1">
            <Star size={18} className="fill-amber-400 text-amber-500" />{' '}
            {postSale?.surveys.length ?? 0}
          </p>
        </div>
      </div>

      {/* Gráfico por Equipe */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 size={17} className="text-brand-800" />
          <h3 className="text-sm font-bold text-stone-900">
            Atendimentos por Equipe (Registros Demonstrativos)
          </h3>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byTeamData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="atendimentos" name="Conversas (Demo)" fill="#103b24" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
