import {
  CalendarClock,
  CheckCircle2,
  DollarSign,
  Flame,
  Megaphone,
  ShoppingBag,
  Tag,
  TicketPercent,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { PromotionDashboardMetrics } from '../../../types/promotion';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface PromotionsDashboardProps {
  metrics: PromotionDashboardMetrics;
}

export function PromotionsDashboard({ metrics }: PromotionsDashboardProps) {
  const cards = [
    {
      id: 'total-camp',
      label: 'Campanhas cadastradas',
      value: String(metrics.totalCampaigns),
      helper: 'Base promocional',
      icon: Megaphone,
      tone: 'bg-brand-50 text-brand-900',
    },
    {
      id: 'active-camp',
      label: 'Campanhas ativas',
      value: String(metrics.activeCampaigns),
      helper: 'Dentro do período atual',
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'sched-camp',
      label: 'Campanhas programadas',
      value: String(metrics.scheduledCampaigns),
      helper: 'Aguardando data de início',
      icon: CalendarClock,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      id: 'ended-camp',
      label: 'Campanhas encerradas',
      value: String(metrics.endedCampaigns),
      helper: 'Finalizadas ou canceladas',
      icon: XCircle,
      tone: 'bg-stone-100 text-stone-700',
    },
    {
      id: 'coupons-avail',
      label: 'Cupons disponíveis',
      value: String(metrics.availableCoupons),
      helper: 'Ativos para aplicação',
      icon: TicketPercent,
      tone: 'bg-amber-50 text-amber-800',
    },
    {
      id: 'coupons-used',
      label: 'Cupons utilizados',
      value: String(metrics.totalCouponUsages),
      helper: 'Aplicações confirmadas',
      icon: Tag,
      tone: 'bg-indigo-50 text-indigo-700',
    },
    {
      id: 'total-disc',
      label: 'Descontos concedidos',
      value: formatCentsBRL(metrics.totalDiscountsGrantedCents),
      helper: 'Economia acumulada aos clientes',
      icon: TrendingUp,
      tone: 'bg-rose-50 text-rose-700',
    },
    {
      id: 'promo-orders',
      label: 'Pedidos com promoções',
      value: String(metrics.ordersWithPromotionsCount),
      helper: `Ticket médio: ${formatCentsBRL(metrics.promoAverageTicketCents)}`,
      icon: ShoppingBag,
      tone: 'bg-emerald-50 text-emerald-800',
    },
    {
      id: 'assoc-rev',
      label: 'Faturamento associado',
      value: formatCentsBRL(metrics.associatedRevenueCents),
      helper: `Incremental est.: ${formatCentsBRL(metrics.estimatedIncrementalRevenueCents)}`,
      icon: DollarSign,
      tone: 'bg-gold-500/15 text-brand-950',
    },
    {
      id: 'prod-promo',
      label: 'Produtos em promoção',
      value: String(metrics.productsOnPromotionCount),
      helper: 'Ofertas + Relâmpago + Catálogo',
      icon: Flame,
      tone: 'bg-amber-100 text-amber-900',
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 mb-1">
            Utilização e Descontos por Cupom
          </h3>
          <p className="text-[11px] text-stone-400 mb-4">
            Descontos concedidos (R$) e usos confirmados (Demo)
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.couponsPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v, name) =>
                    name === 'Desconto (R$)'
                      ? formatCurrencyBRL(Number(v ?? 0))
                      : v
                  }
                />
                <Bar
                  dataKey="discountReais"
                  name="Desconto (R$)"
                  fill="#1b4332"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 mb-1">
            Desempenho das Campanhas (Faturamento Associado)
          </h3>
          <p className="text-[11px] text-stone-400 mb-4">
            Pedidos válidos vinculados às campanhas demonstrativas
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.campaignsPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v) => formatCurrencyBRL(Number(v ?? 0))}
                />
                <Bar
                  dataKey="revenueReais"
                  name="Faturamento Associado"
                  fill="#d4a373"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
