import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Percent,
  RotateCcw,
  TrendingUp,
  XCircle,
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
import type { PaymentDashboardMetrics } from '../../../types/payment';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface PaymentsDashboardProps {
  metrics: PaymentDashboardMetrics;
}

export function PaymentsDashboard({ metrics }: PaymentsDashboardProps) {
  const cards = [
    {
      id: 'total-received',
      label: 'Total recebido (bruto)',
      value: formatCentsBRL(metrics.totalGrossReceivedCents),
      helper: `${metrics.totalReceivedCount} transações recebidas`,
      icon: DollarSign,
      tone: 'bg-brand-50 text-brand-900',
    },
    {
      id: 'today-received',
      label: 'Recebidos hoje',
      value: formatCentsBRL(metrics.todayReceivedCents),
      helper: `${metrics.todayCount} pagamento(s) hoje`,
      icon: CalendarClock,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      id: 'month-received',
      label: 'Recebidos no mês',
      value: formatCentsBRL(metrics.monthReceivedCents),
      helper: `${metrics.monthCount} pagamento(s) no mês`,
      icon: TrendingUp,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'pending',
      label: 'Pendentes / Aguardando',
      value: String(metrics.pendingCount),
      helper: formatCentsBRL(metrics.pendingCents),
      icon: Clock,
      tone: 'bg-amber-50 text-amber-800',
    },
    {
      id: 'approved',
      label: 'Pagamentos aprovados',
      value: String(metrics.approvedCount),
      helper: formatCentsBRL(metrics.approvedCents),
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'refused',
      label: 'Pagamentos recusados',
      value: String(metrics.refusedCount),
      helper: 'Tentativas não autorizadas',
      icon: XCircle,
      tone: 'bg-rose-50 text-rose-700',
    },
    {
      id: 'cancelled',
      label: 'Cancelados / Expirados',
      value: String(metrics.cancelledCount),
      helper: 'Encerrados sem captura',
      icon: Ban,
      tone: 'bg-stone-100 text-stone-700',
    },
    {
      id: 'refunded',
      label: 'Reembolsados',
      value: String(metrics.refundedCount),
      helper: formatCentsBRL(metrics.refundedCents),
      icon: RotateCcw,
      tone: 'bg-purple-50 text-purple-800',
    },
    {
      id: 'fees',
      label: 'Total de taxas estimadas',
      value: formatCentsBRL(metrics.totalFeesCents),
      helper: 'Custos de intermediação',
      icon: Percent,
      tone: 'bg-orange-50 text-orange-800',
    },
    {
      id: 'net',
      label: 'Valor líquido recebido',
      value: formatCentsBRL(metrics.totalNetReceivedCents),
      helper: 'Líquido após taxas e estornos',
      icon: CreditCard,
      tone: 'bg-gold-500/15 text-brand-950',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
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
        {/* Gráfico Bruto x Líquido */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 mb-1">
            Recebimentos por Data (Bruto x Líquido)
          </h3>
          <p className="text-[11px] text-stone-400 mb-4">
            Valores demonstrativos em reais (R$)
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v) => formatCurrencyBRL(Number(v ?? 0))}
                />
                <Bar dataKey="bruto" name="Bruto" fill="#1b4332" radius={[4, 4, 0, 0]} />
                <Bar dataKey="liquido" name="Líquido" fill="#d4a373" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico por Forma de Pagamento */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 mb-1">
            Volume por Forma de Pagamento
          </h3>
          <p className="text-[11px] text-stone-400 mb-4">
            Distribuição dos valores aprovados
          </p>
          <div className="h-56 w-full">
            {metrics.byMethod.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-stone-400">
                Sem pagamentos aprovados ainda.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.byMethod} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="method"
                    width={110}
                    tick={{ fontSize: 10 }}
                  />
                  <Tooltip
                    formatter={(v) => formatCurrencyBRL(Number(v ?? 0))}
                  />
                  <Bar
                    dataKey="amountReais"
                    name="Valor"
                    fill="#2d6a4f"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Gráfico por Situação */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 mb-1">
            Situação das Transações
          </h3>
          <p className="text-[11px] text-stone-400 mb-2">
            Quantidade por estado atual
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.byStatus}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={38}
                  outerRadius={66}
                  paddingAngle={2}
                >
                  {metrics.byStatus.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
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
