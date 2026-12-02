import {
  DollarSign,
  Receipt,
  Repeat,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import type { CustomerDashboardMetrics } from '../../../types/customer';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface CustomerDashboardCardsProps {
  metrics: CustomerDashboardMetrics;
}

export function CustomerDashboardCards({ metrics }: CustomerDashboardCardsProps) {
  const cards = [
    {
      label: 'Total de Clientes',
      value: String(metrics.totalCustomers),
      note: 'Base cadastral demonstrativa',
      icon: Users,
      tone: 'bg-brand-50 text-brand-900',
    },
    {
      label: 'Novos no Mês',
      value: String(metrics.newThisMonth),
      note: 'Cadastros recentes',
      icon: UserPlus,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Clientes Ativos',
      value: String(metrics.activeCustomers),
      note: 'Cadastros habilitados',
      icon: UserCheck,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Clientes Inativos',
      value: String(metrics.inactiveCustomers),
      note: 'Cadastros pausados',
      icon: UserX,
      tone: 'bg-stone-100 text-stone-600',
    },
    {
      label: 'Clientes Recorrentes',
      value: String(metrics.recurringCustomers),
      note: 'Mais de 1 pedido (demo)',
      icon: Repeat,
      tone: 'bg-brand-50 text-brand-900',
    },
    {
      label: 'Sem Compras Ainda',
      value: String(metrics.withoutPurchases),
      note: 'Potenciais compradores',
      icon: UserMinus,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Ticket Médio (Demo)',
      value: formatCurrencyBRL(metrics.averageTicket),
      note: 'Valor demonstrativo por comprador',
      icon: Receipt,
      tone: 'bg-amber-50 text-amber-800',
    },
    {
      label: 'Total de Vendas (Demo)',
      value: formatCurrencyBRL(metrics.totalSales),
      note: 'Simulado até módulo Pedidos',
      icon: DollarSign,
      tone: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <section
      aria-label="Indicadores de clientes"
      className="grid grid-cols-2 md:grid-cols-4 gap-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className="bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-stone-500">{card.label}</p>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}
              >
                <Icon size={17} />
              </div>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-stone-900 mt-2">
              {card.value}
            </p>
            <p className="text-[11px] text-stone-400 mt-1">{card.note}</p>
          </article>
        );
      })}
    </section>
  );
}
