import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  CheckCircle2,
  Package,
  XCircle,
} from 'lucide-react';
import type { InventorySummary } from '../../../types/inventory';

interface InventorySummaryCardsProps {
  summary: InventorySummary;
}

export function InventorySummaryCards({ summary }: InventorySummaryCardsProps) {
  const cards = [
    {
      label: 'Produtos Cadastrados',
      value: summary.totalProducts,
      note: 'Itens no catálogo',
      icon: Package,
      tone: 'bg-brand-50 text-brand-900 border-stone-200/80',
    },
    {
      label: 'Unidades Disponíveis',
      value: summary.totalUnits,
      note: 'Soma real sem duplicação',
      icon: Boxes,
      tone: 'bg-brand-50 text-brand-900 border-stone-200/80',
    },
    {
      label: 'Estoque Normal',
      value: summary.normalStockCount,
      note:
        summary.nearMinCount > 0
          ? `+ ${summary.nearMinCount} próximo(s) do mínimo`
          : 'Acima do estoque mínimo',
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    },
    {
      label: 'Estoque Baixo',
      value: summary.lowStockCount,
      note: 'Abaixo ou igual ao mínimo',
      icon: AlertTriangle,
      tone: 'bg-amber-50 text-amber-700 border-amber-200/80',
    },
    {
      label: 'Sem Estoque',
      value: summary.outOfStockCount,
      note: 'Produtos esgotados',
      icon: XCircle,
      tone: 'bg-rose-50 text-rose-700 border-rose-200/80',
    },
    {
      label: 'Movimentações',
      value: summary.totalMovements,
      note: 'Entradas, saídas e ajustes',
      icon: ArrowLeftRight,
      tone: 'bg-stone-100 text-stone-700 border-stone-200/80',
    },
  ];

  return (
    <section
      aria-label="Indicadores de estoque"
      className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-stone-500 leading-snug">
                {card.label}
              </p>
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}
              >
                <Icon size={16} />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-stone-900 mt-2">{card.value}</p>
            <p className="text-[11px] text-stone-400 mt-1 leading-snug">{card.note}</p>
          </article>
        );
      })}
    </section>
  );
}
