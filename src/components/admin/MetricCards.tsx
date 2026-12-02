import {
  AlertTriangle,
  Clock,
  DollarSign,
  Minus,
  Package,
  Receipt,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type { AdminMetricCard, AdminMetricIconKey } from '../../types/admin';

interface MetricCardsProps {
  metrics: AdminMetricCard[];
  isLoading?: boolean;
}

const METRIC_ICONS: Record<AdminMetricIconKey, typeof DollarSign> = {
  salesToday: DollarSign,
  monthlyRevenue: Wallet,
  ordersReceived: ShoppingBag,
  ordersPending: Clock,
  totalCustomers: Users,
  totalProducts: Package,
  lowStock: AlertTriangle,
  averageTicket: Receipt,
};

export function MetricCards({ metrics, isLoading = false }: MetricCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-stone-200/80 p-5 animate-pulse space-y-3"
          >
            <div className="flex justify-between">
              <div className="h-3 w-28 bg-stone-200 rounded" />
              <div className="h-9 w-9 bg-stone-100 rounded-xl" />
            </div>
            <div className="h-7 w-32 bg-stone-200 rounded" />
            <div className="h-3 w-24 bg-stone-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <section aria-label="Indicadores principais">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((card) => {
          const Icon = METRIC_ICONS[card.icon];
          const isWarning = Boolean(card.highlightWarning);

          const trendStyles =
            card.trend === 'up'
              ? 'bg-emerald-50 text-emerald-700'
              : card.trend === 'down'
                ? isWarning
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-rose-50 text-rose-700'
                : 'bg-stone-100 text-stone-600';

          const TrendIcon =
            card.trend === 'up'
              ? TrendingUp
              : card.trend === 'down'
                ? TrendingDown
                : Minus;

          return (
            <article
              key={card.id}
              className={`bg-white rounded-2xl border p-5 shadow-xs hover:shadow-md transition-shadow ${
                isWarning ? 'border-amber-300/80' : 'border-stone-200/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-stone-500">{card.label}</p>
                  <p className="mt-2 text-2xl font-extrabold text-stone-900 tracking-tight">
                    {card.value}
                  </p>
                </div>

                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isWarning
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-brand-50 text-brand-900 border border-brand-100'
                  }`}
                >
                  <Icon size={19} />
                </div>
              </div>

              <div className="mt-3.5 flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${trendStyles}`}
                >
                  <TrendIcon size={12} />
                  <span>{card.changePercent}</span>
                </span>
                <span className="text-[11px] text-stone-400">{card.helperText}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
