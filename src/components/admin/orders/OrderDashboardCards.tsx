import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  ShoppingBag,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import type { OrderDashboardMetrics, OrderStatus } from '../../../types/order';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface OrderDashboardCardsProps {
  metrics: OrderDashboardMetrics;
  activeStatusFilter: OrderStatus | 'ALL';
  onFilterStatus?: (status: OrderStatus | 'ALL') => void;
}

export function OrderDashboardCards({
  metrics,
  activeStatusFilter,
  onFilterStatus,
}: OrderDashboardCardsProps) {
  const cards: {
    id: string;
    label: string;
    value: string;
    helper: string;
    icon: typeof ShoppingBag;
    tone: string;
    filterValue?: OrderStatus | 'ALL';
  }[] = [
    {
      id: 'total',
      label: 'Total de pedidos',
      value: String(metrics.totalOrders),
      helper: 'Base completa registrada',
      icon: ShoppingBag,
      tone: 'bg-brand-50 text-brand-900',
      filterValue: 'ALL',
    },
    {
      id: 'today',
      label: 'Pedidos de hoje',
      value: String(metrics.todayOrders),
      helper: 'Entradas na data atual',
      icon: CalendarClock,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      id: 'awaiting',
      label: 'Aguardando pagamento',
      value: String(metrics.awaitingPayment),
      helper: 'Com reserva de estoque',
      icon: Clock,
      tone: 'bg-amber-50 text-amber-800',
      filterValue: 'Aguardando pagamento',
    },
    {
      id: 'confirmed',
      label: 'Confirmados',
      value: String(metrics.confirmed),
      helper: 'Prontos para separação',
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700',
      filterValue: 'Confirmado',
    },
    {
      id: 'prep',
      label: 'Em preparação',
      value: String(metrics.inPreparation),
      helper: 'Separação / retirada',
      icon: Package,
      tone: 'bg-indigo-50 text-indigo-700',
      filterValue: 'Em preparação',
    },
    {
      id: 'shipped',
      label: 'Enviados',
      value: String(metrics.shippedOrTransit),
      helper: 'Enviados ou em transporte',
      icon: Truck,
      tone: 'bg-orange-50 text-orange-800',
      filterValue: 'Enviado',
    },
    {
      id: 'delivered',
      label: 'Entregues',
      value: String(metrics.delivered),
      helper: 'Concluídos ao cliente',
      icon: CheckCircle2,
      tone: 'bg-brand-50 text-brand-900',
      filterValue: 'Entregue',
    },
    {
      id: 'cancelled',
      label: 'Cancelados',
      value: String(metrics.cancelled),
      helper: 'Excluídos da receita',
      icon: Ban,
      tone: 'bg-rose-50 text-rose-700',
      filterValue: 'Cancelado',
    },
    {
      id: 'sales',
      label: 'Valor total das vendas',
      value: formatCurrencyBRL(metrics.totalSalesValue),
      helper: 'Soma de pedidos válidos',
      icon: DollarSign,
      tone: 'bg-gold-500/15 text-brand-950',
    },
    {
      id: 'ticket',
      label: 'Ticket médio',
      value: formatCurrencyBRL(metrics.averageTicket),
      helper: 'Média por pedido ativo',
      icon: TrendingUp,
      tone: 'bg-emerald-50 text-emerald-800',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {cards.map((card) => {
          const Icon = card.icon;
          const isClickable = Boolean(onFilterStatus && card.filterValue);
          const isSelected =
            card.filterValue !== undefined &&
            activeStatusFilter === card.filterValue &&
            card.filterValue !== 'ALL';

          return (
            <div
              key={card.id}
              onClick={
                isClickable && card.filterValue
                  ? () => onFilterStatus?.(card.filterValue!)
                  : undefined
              }
              role={isClickable ? 'button' : undefined}
              tabIndex={isClickable ? 0 : undefined}
              onKeyDown={(e) => {
                if (
                  isClickable &&
                  card.filterValue &&
                  (e.key === 'Enter' || e.key === ' ')
                ) {
                  e.preventDefault();
                  onFilterStatus?.(card.filterValue);
                }
              }}
              className={`bg-white rounded-2xl border p-4 shadow-xs transition-all ${
                isSelected
                  ? 'border-brand-900 ring-2 ring-brand-900/15'
                  : 'border-stone-200/80'
              } ${isClickable ? 'cursor-pointer hover:border-brand-700/50 hover:shadow-sm' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 truncate">
                    {card.label}
                  </p>
                  <p className="text-xl font-extrabold text-brand-950 mt-1 tracking-tight">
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

      {/* Canais de Venda */}
      <div className="bg-white rounded-2xl border border-stone-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-brand-950">
          <Wallet className="w-4 h-4 text-gold-600" />
          <span>Vendas por canal (pedidos válidos):</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {metrics.byOrigin.map((item) => (
            <span
              key={item.origin}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cream-50 border border-stone-200 text-xs text-stone-700"
            >
              <span className="font-semibold text-brand-900">{item.origin}:</span>
              <span>{item.count}</span>
              <span className="text-stone-400">•</span>
              <span className="font-bold text-brand-950">
                {formatCurrencyBRL(item.total)}
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
