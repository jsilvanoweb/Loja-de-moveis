import {
  AlertTriangle,
  Ban,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  Timer,
  TrendingUp,
  Truck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { ShippingDashboardMetrics } from '../../../types/shipping';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface ShippingDashboardProps {
  metrics: ShippingDashboardMetrics;
}

export function ShippingDashboard({ metrics }: ShippingDashboardProps) {
  const cards = [
    {
      id: 'total',
      label: 'Total de entregas',
      value: String(metrics.totalDeliveries),
      helper: 'Registros logísticos ativos/históricos',
      icon: Truck,
      tone: 'bg-brand-50 text-brand-900',
    },
    {
      id: 'pending',
      label: 'Pendentes / Aguardando',
      value: String(metrics.pendingCount),
      helper: 'Aguardando preparação ou agenda',
      icon: Clock,
      tone: 'bg-amber-50 text-amber-800',
    },
    {
      id: 'scheduled',
      label: 'Entregas agendadas',
      value: String(metrics.scheduledCount),
      helper: 'Com janela de horário definida',
      icon: CalendarCheck,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      id: 'prep',
      label: 'Em preparação',
      value: String(metrics.inPreparationCount),
      helper: 'Separação / prontas para envio',
      icon: Package,
      tone: 'bg-indigo-50 text-indigo-700',
    },
    {
      id: 'transit',
      label: 'Em transporte',
      value: String(metrics.inTransitCount),
      helper: 'Coletadas, trânsito ou saiu p/ entrega',
      icon: Truck,
      tone: 'bg-orange-50 text-orange-800',
    },
    {
      id: 'delivered',
      label: 'Entregas concluídas',
      value: String(metrics.deliveredCount),
      helper: 'Com comprovação de recebimento',
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'delayed',
      label: 'Entregas atrasadas',
      value: String(metrics.delayedCount),
      helper: 'Previsão vencida sem conclusão',
      icon: AlertTriangle,
      tone: 'bg-rose-50 text-rose-700',
    },
    {
      id: 'cancelled',
      label: 'Canceladas / Devolvidas',
      value: String(metrics.cancelledCount),
      helper: 'Encerradas sem entrega final',
      icon: Ban,
      tone: 'bg-stone-100 text-stone-700',
    },
    {
      id: 'cost',
      label: 'Custo total de entregas',
      value: formatCentsBRL(metrics.totalDeliveryCostCents),
      helper: `Receita frete: ${formatCentsBRL(metrics.totalFreightRevenueCents)}`,
      icon: DollarSign,
      tone: 'bg-gold-500/15 text-brand-950',
    },
    {
      id: 'avg-days',
      label: 'Prazo médio de entrega',
      value: `${metrics.averageDeliveryDays} dia(s)`,
      helper: 'Média das entregas concluídas',
      icon: Timer,
      tone: 'bg-sky-50 text-sky-800',
    },
    {
      id: 'ontime',
      label: 'Taxa no prazo',
      value: `${metrics.onTimeRatePercent}%`,
      helper: 'Entregas dentro da previsão',
      icon: TrendingUp,
      tone: 'bg-emerald-50 text-emerald-800',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3.5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 truncate">
                    {card.label}
                  </p>
                  <p className="text-lg font-extrabold text-brand-950 mt-1 tracking-tight">
                    {card.value}
                  </p>
                </div>
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="text-[11px] text-stone-400 mt-2 truncate">
                {card.helper}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 mb-1">
            Entregas por Período
          </h3>
          <p className="text-[11px] text-stone-400 mb-4">
            Total registradas vs concluídas
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.byPeriod}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="entregas" name="Registradas" fill="#1b4332" radius={[4, 4, 0, 0]} />
                <Bar dataKey="concluidas" name="Concluídas" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 mb-1">
            Receita de Frete x Custo Logístico (Demo)
          </h3>
          <p className="text-[11px] text-stone-400 mb-4">
            Preparação financeira em reais (R$)
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.costVsRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v) => formatCurrencyBRL(Number(v ?? 0))}
                />
                <Bar dataKey="receitaFrete" name="Frete Cobrado" fill="#2d6a4f" radius={[4, 4, 0, 0]} />
                <Bar dataKey="custoLogistico" name="Custo Logístico" fill="#d4a373" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 mb-1">
            Situação Logística
          </h3>
          <p className="text-[11px] text-stone-400 mb-2">Distribuição atual</p>
          <div className="h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.byStatus}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={35}
                  outerRadius={62}
                  paddingAngle={2}
                >
                  {metrics.byStatus.map((e) => (
                    <Cell key={e.status} fill={e.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-center">
            {metrics.byStatus.map((s) => (
              <span
                key={s.status}
                className="inline-flex items-center gap-1 text-[10px] text-stone-600"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                {s.status}: {s.count}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
