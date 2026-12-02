import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Inbox,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  ShoppingBag,
  ShoppingCart,
  Timer,
  Users,
} from 'lucide-react';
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
import {
  useConversationsQuery,
  useWhatsAppMetricsQuery,
} from '../../../hooks/useWhatsApp';
import type { WhatsAppSectionTab } from '../../../types/whatsapp';

interface WhatsAppDashboardProps {
  onNavigateTab: (tab: WhatsAppSectionTab) => void;
}

export function WhatsAppDashboard({ onNavigateTab }: WhatsAppDashboardProps) {
  const { data: metrics } = useWhatsAppMetricsQuery();
  const { data: conversations = [] } = useConversationsQuery();

  if (!metrics) return null;

  const cards = [
    { label: 'Total de conversas', value: metrics.totalConversations, icon: MessagesSquare, tone: 'text-brand-900' },
    { label: 'Conversas abertas', value: metrics.openConversations, icon: MessageSquare, tone: 'text-emerald-700' },
    { label: 'Aguardando atendimento', value: metrics.waitingAttendance, icon: Inbox, tone: 'text-amber-700' },
    { label: 'Em andamento', value: metrics.inProgress, icon: MessageCircle, tone: 'text-sky-700' },
    { label: 'Encerradas / Resolvidas', value: metrics.closedConversations, icon: CheckCircle2, tone: 'text-stone-700' },
    { label: 'Mensagens recebidas (Demo)', value: metrics.receivedMessagesDemo, icon: MessageSquare, tone: 'text-brand-800' },
    { label: 'Mensagens enviadas (Demo)', value: metrics.sentMessagesDemo, icon: MessageCircle, tone: 'text-emerald-800' },
    { label: 'Clientes atendidos', value: metrics.customersServed, icon: Users, tone: 'text-stone-900' },
    { label: 'Tempo médio 1ª resposta', value: `${metrics.avgFirstResponseMinutes} min`, icon: Timer, tone: 'text-brand-900' },
    { label: 'Tempo médio de atendimento', value: `${metrics.avgHandlingMinutes} min`, icon: Clock, tone: 'text-stone-800' },
    { label: 'Conversas sem resposta', value: metrics.unansweredConversations, icon: Inbox, tone: 'text-rose-700' },
    { label: 'Pedidos vinculados (Demo)', value: metrics.ordersOriginatedDemo, icon: ShoppingBag, tone: 'text-brand-900' },
    { label: 'Carrinhos recuperados (Demo)', value: metrics.cartsRecoveredDemo, icon: ShoppingCart, tone: 'text-emerald-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950">
        <strong>Ambiente Demonstrativo de WhatsApp e Atendimento:</strong> Os números, conversas
        e históricos exibidos abaixo são dados de simulação local para validação da interface e dos
        fluxos operacionais. Nenhuma mensagem real é enviada nem há conexão ativa com a Meta sem o
        backend Laravel API.
      </div>

      {/* Grade dos 13 indicadores */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-semibold text-stone-500">{c.label}</p>
                <p className={`text-2xl font-extrabold mt-1 ${c.tone}`}>{c.value}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center shrink-0">
                <Icon size={18} className={c.tone} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Gráfico de Movimentação */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Movimentação de Mensagens por Dia (Registros Demonstrativos)
              </h3>
              <p className="text-xs text-stone-500">
                Comparativo entre mensagens recebidas, enviadas (demo) e conversas concluídas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-900 hover:underline cursor-pointer"
            >
              Ver Relatórios <ArrowRight size={13} />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="recebidas" name="Recebidas (Demo)" fill="#103b24" radius={[6, 6, 0, 0]} />
                <Bar dataKey="enviadas" name="Enviadas (Demo)" fill="#25d366" radius={[6, 6, 0, 0]} />
                <Bar dataKey="encerradas" name="Encerradas" fill="#e5b528" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fila rápida e atalhos */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900">
              Conversas Recentes ({conversations.length})
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('conversations')}
              className="text-xs font-bold text-brand-900 hover:underline cursor-pointer"
            >
              Abrir Central →
            </button>
          </div>

          <div className="space-y-2.5">
            {conversations.slice(0, 4).map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => onNavigateTab('conversations')}
                className="w-full text-left p-3 rounded-xl border border-stone-200 hover:bg-stone-50 transition-colors cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-900 truncate">
                    {conv.customerName}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-brand-900/10 text-brand-900 text-[10px] font-bold">
                    {conv.status}
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 truncate">{conv.lastMessagePreview}</p>
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-stone-100 grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => onNavigateTab('cart-recovery')}
              className="p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 font-semibold text-stone-800 text-left cursor-pointer"
            >
              Recuperação de Carrinhos →
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('automations')}
              className="p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 font-semibold text-stone-800 text-left cursor-pointer"
            >
              Automações Visuais →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
