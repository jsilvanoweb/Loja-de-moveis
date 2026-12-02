import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Banknote,
  BarChart2,
  Clock,
  CreditCard,
  DollarSign,
  Landmark,
  Package,
  Percent,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { FinanceDashboardMetrics } from '../../../types/finance';

interface FinanceMetricCardsProps {
  metrics?: FinanceDashboardMetrics;
  isLoading?: boolean;
}

export function FinanceMetricCards({ metrics, isLoading }: FinanceMetricCardsProps) {
  if (isLoading || !metrics) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {Array.from({ length: 15 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-2xl bg-white border border-stone-200 animate-pulse"
          />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: 'Saldo Disponível (Contas)',
      value: formatCentsBRL(metrics.availableBalanceCents),
      badge: 'Dinheiro em caixa/contas',
      icon: Landmark,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Faturamento Bruto',
      value: formatCentsBRL(metrics.grossRevenueCents),
      badge: 'Competência do período',
      icon: TrendingUp,
      tone: 'bg-brand-50 text-brand-900',
    },
    {
      label: 'Receita Líquida',
      value: formatCentsBRL(metrics.netRevenueCents),
      badge: 'Após descontos e devoluções',
      icon: DollarSign,
      tone: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Recebimentos do Dia',
      value: formatCentsBRL(metrics.todayReceiptsCents),
      badge: 'Liquidado hoje',
      icon: Banknote,
      tone: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Recebimentos do Mês',
      value: formatCentsBRL(metrics.monthReceiptsCents),
      badge: 'Efetivamente recebido',
      icon: Wallet,
      tone: 'bg-emerald-50 text-emerald-800',
    },
    {
      label: 'Contas a Receber',
      value: formatCentsBRL(metrics.accountsReceivableCents),
      badge: 'Pendente / em liquidação',
      icon: ArrowUpCircle,
      tone: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Contas a Pagar',
      value: formatCentsBRL(metrics.accountsPayableCents),
      badge: 'Obrigações abertas',
      icon: ArrowDownCircle,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Despesas do Mês',
      value: formatCentsBRL(metrics.monthExpensesCents),
      badge: 'Operacionais + taxas',
      icon: Clock,
      tone: 'bg-orange-50 text-orange-700',
    },
    {
      label: 'Despesas Vencidas',
      value: formatCentsBRL(metrics.overdueExpensesCents),
      badge: metrics.overdueExpensesCents > 0 ? 'Atenção imediata' : 'Em dia',
      icon: AlertTriangle,
      tone:
        metrics.overdueExpensesCents > 0
          ? 'bg-red-50 text-red-700'
          : 'bg-stone-100 text-stone-600',
    },
    {
      label: 'Custo Merc. Vendidas (CMV)',
      value: formatCentsBRL(metrics.cogsCents),
      badge: 'Custo histórico preservado',
      icon: Package,
      tone: 'bg-stone-100 text-stone-700',
    },
    {
      label: 'Taxas de Pagamentos',
      value: formatCentsBRL(metrics.paymentFeesCents),
      badge: 'Intermediadores e cartões',
      icon: CreditCard,
      tone: 'bg-rose-50 text-rose-700',
    },
    {
      label: 'Lucro Bruto',
      value: formatCentsBRL(metrics.grossProfitCents),
      badge: 'Receita líquida - CMV',
      icon: BarChart2,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Resultado Operacional',
      value: formatCentsBRL(metrics.operatingResultCents),
      badge:
        metrics.operatingResultCents >= 0 ? 'Superávit gerencial' : 'Déficit gerencial',
      icon: TrendingUp,
      tone:
        metrics.operatingResultCents >= 0
          ? 'bg-brand-50 text-brand-900'
          : 'bg-red-50 text-red-700',
    },
    {
      label: 'Margem de Lucro Bruta',
      value: `${metrics.profitMarginPercent.toFixed(1)}%`,
      badge: 'Lucro bruto / Rec. líquida',
      icon: Percent,
      tone: 'bg-violet-50 text-violet-700',
    },
    {
      label: 'Saldo Projetado',
      value: formatCentsBRL(metrics.projectedBalanceCents),
      badge: 'Disponível + Receber - Pagar',
      icon: Wallet,
      tone:
        metrics.projectedBalanceCents >= 0
          ? 'bg-sky-50 text-sky-700'
          : 'bg-red-50 text-red-700',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-xs flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-bold text-stone-500 leading-tight">
                {card.label}
              </p>
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}
              >
                <Icon size={16} />
              </div>
            </div>
            <div>
              <p className="text-lg font-extrabold text-stone-900 tracking-tight">
                {card.value}
              </p>
              <p className="text-[10px] font-semibold text-stone-400 mt-0.5">
                {card.badge}
              </p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
