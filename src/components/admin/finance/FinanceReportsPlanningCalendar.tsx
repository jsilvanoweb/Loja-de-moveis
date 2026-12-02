import { useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarDays, Download, Printer, Target, Truck } from 'lucide-react';
import {
  useFinanceDashboardMetricsQuery,
  useFinanceMutationHelper,
  useFinancialBudgetQuery,
  usePayablesQuery,
  useReceivablesQuery,
} from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { ShippingService } from '../../../services/shippingService';
import {
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import { useToast } from '../../../contexts/ToastContext';
import type { FinanceDateRange } from '../../../types/finance';
import {
  exportRowsToCsv,
  openPrintableFinanceDocument,
} from '../../../utils/financePrint';
import { FinancePeriodBar } from './FinancePeriodBar';

interface FinanceReportsPlanningCalendarProps {
  range: FinanceDateRange;
  onChangeRange: (next: FinanceDateRange) => void;
}

export function FinanceReportsPlanningCalendar({
  range,
  onChangeRange,
}: FinanceReportsPlanningCalendarProps) {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: budget } = useFinancialBudgetQuery();
  const { data: metrics } = useFinanceDashboardMetricsQuery(range);
  const { data: payables = [] } = usePayablesQuery();
  const { data: receivables = [] } = useReceivablesQuery();

  const shipments = ShippingService.getShipments();

  const [revGoal, setRevGoal] = useState(
    budget ? String(budget.revenueGoalCents / 100) : '45000'
  );
  const [profitGoal, setProfitGoal] = useState(
    budget ? String(budget.profitGoalCents / 100) : '12000'
  );
  const [expLimit, setExpLimit] = useState(
    budget ? String(budget.expenseLimitCents / 100) : '22000'
  );

  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month'>('month');
  const [selectedEventText, setSelectedEventText] = useState<string | null>(null);

  async function handleSaveBudget(e: FormEvent) {
    e.preventDefault();
    if (!budget) return;
    await mutate.mutateAsync(() =>
      FinanceService.saveBudgetConfig({
        ...budget,
        revenueGoalCents: toCents(Number(revGoal.replace(',', '.'))),
        profitGoalCents: toCents(Number(profitGoal.replace(',', '.'))),
        expenseLimitCents: toCents(Number(expLimit.replace(',', '.'))),
      })
    );
    showToast('Metas e orçamento financeiro atualizados!', 'success');
  }

  const budgetChartData =
    budget && metrics
      ? [
          {
            item: 'Faturamento',
            planejado: fromCents(budget.revenueGoalCents),
            realizado: fromCents(metrics.grossRevenueCents),
          },
          {
            item: 'Lucro Bruto',
            planejado: fromCents(budget.profitGoalCents),
            realizado: fromCents(metrics.grossProfitCents),
          },
          {
            item: 'Despesas',
            planejado: fromCents(budget.expenseLimitCents),
            realizado: fromCents(metrics.monthExpensesCents),
          },
        ]
      : [];

  // Calendário financeiro unificado
  const calendarEvents = [
    ...payables
      .filter((p) => p.status !== 'Cancelada')
      .map((p) => ({
        id: `cal-ap-${p.id}`,
        date: p.dueDate,
        kind: 'Pagar' as const,
        title: p.description,
        amountCents: p.pendingAmountCents || p.originalAmountCents,
        status: p.status,
      })),
    ...receivables
      .filter((r) => r.status !== 'Cancelado' && r.pendingAmountCents > 0)
      .map((r) => ({
        id: `cal-ar-${r.id}`,
        date: r.expectedSettlementDate || r.dueDate,
        kind: 'Receber' as const,
        title: r.description,
        amountCents: r.pendingAmountCents,
        status: r.status,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const today = new Date().toISOString().slice(0, 10);
  const weekLimit = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const visibleCalendarEvents = calendarEvents.filter((ev) => {
    if (calendarView === 'day') return ev.date === today;
    if (calendarView === 'week') return ev.date >= today && ev.date <= weekLimit;
    return true;
  });

  // Resultado Logístico por Pedido
  const logisticsRows = shipments.map((s) => {
    const costCents = s.carrierCostCents + s.ownDeliveryCostCents + s.assemblyCostCents + s.additionalCostCents;
    const netFreightResult = s.freightChargedCents - costCents;
    return {
      orderNumber: s.orderNumber,
      deliveryCode: s.deliveryCode,
      carrier: s.carrierName || s.methodName,
      charged: s.freightChargedCents,
      cost: costCents,
      result: netFreightResult,
      status: s.status,
    };
  });

  return (
    <div className="space-y-6">
      <FinancePeriodBar range={range} onChange={onChangeRange} />

      {/* Planejamento & Metas */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Target size={17} className="text-brand-800" />
              Planejamento Financeiro & Orçamento Mensal
            </h3>
            <p className="text-xs text-stone-500">
              Compare metas planejadas versus realizado no período com fuso America/Sao_Paulo.
            </p>
          </div>
          {metrics && (
            <button
              type="button"
              onClick={() =>
                openPrintableFinanceDocument({
                  title: 'Resumo Executivo Financeiro',
                  subtitle: `Período ${range.startDate} até ${range.endDate}`,
                  summaryPairs: [
                    { label: 'Saldo Disponível', value: formatCentsBRL(metrics.availableBalanceCents) },
                    { label: 'Faturamento Bruto', value: formatCentsBRL(metrics.grossRevenueCents) },
                    { label: 'Lucro Bruto', value: formatCentsBRL(metrics.grossProfitCents) },
                    { label: 'Resultado Operacional', value: formatCentsBRL(metrics.operatingResultCents) },
                    { label: 'Contas a Receber', value: formatCentsBRL(metrics.accountsReceivableCents) },
                    { label: 'Contas a Pagar', value: formatCentsBRL(metrics.accountsPayableCents) },
                  ],
                  tableHeaders: ['Indicador', 'Planejado', 'Realizado'],
                  tableRows: budgetChartData.map((b) => [
                    b.item,
                    `R$ ${b.planejado.toFixed(2)}`,
                    `R$ ${b.realizado.toFixed(2)}`,
                  ]),
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
            >
              <Printer size={14} /> Imprimir Resumo Financeiro
            </button>
          )}
        </div>

        <form onSubmit={handleSaveBudget} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Meta Faturamento (R$)</label>
            <input
              type="number"
              value={revGoal}
              onChange={(e) => setRevGoal(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Meta Lucro Bruto (R$)</label>
            <input
              type="number"
              value={profitGoal}
              onChange={(e) => setProfitGoal(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Limite Despesas (R$)</label>
            <input
              type="number"
              value={expLimit}
              onChange={(e) => setExpLimit(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full h-9 rounded-xl bg-stone-900 text-white font-bold cursor-pointer"
            >
              Salvar Metas
            </button>
          </div>
        </form>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={budgetChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="item" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="planejado" name="Planejado (R$)" fill="#94a3b8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="realizado" name="Realizado (R$)" fill="#103b24" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Calendário Financeiro */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <CalendarDays size={17} className="text-brand-800" />
            Calendário Financeiro de Vencimentos & Repasses
          </h3>
          <div className="flex items-center gap-1.5">
            {(['day', 'week', 'month'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setCalendarView(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  calendarView === v
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-700'
                }`}
              >
                {v === 'day' ? 'Hoje' : v === 'week' ? 'Semana' : 'Todos / Mês'}
              </button>
            ))}
          </div>
        </div>

        {selectedEventText && (
          <div className="p-3 rounded-xl bg-brand-50 border border-brand-200 text-xs font-semibold text-brand-950">
            Detalhe selecionado: {selectedEventText}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleCalendarEvents.length === 0 ? (
            <p className="text-xs text-stone-400 col-span-full py-4 text-center">
              Nenhum vencimento ou repasse previsto na janela selecionada.
            </p>
          ) : (
            visibleCalendarEvents.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() =>
                  setSelectedEventText(
                    `${ev.date} • [${ev.kind}] ${ev.title} — ${formatCentsBRL(ev.amountCents)} (${ev.status})`
                  )
                }
                className="text-left p-3.5 rounded-xl border border-stone-200 hover:border-brand-700 bg-stone-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-bold text-stone-500">{ev.date}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      ev.kind === 'Receber'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {ev.kind}
                  </span>
                </div>
                <p className="text-xs font-bold text-stone-900 mt-1 truncate">{ev.title}</p>
                <p className="text-sm font-extrabold text-stone-900 mt-1">
                  {formatCentsBRL(ev.amountCents)}
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Relatório Logístico Financeiro por Pedido */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <Truck size={16} className="text-brand-800" />
            Resultado Logístico por Pedido & Transportadora ({logisticsRows.length})
          </h4>
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                'relatorio-logistico-financeiro.csv',
                ['Pedido', 'Entrega', 'Transportadora/Método', 'Frete Cobrado', 'Custo Estimado', 'Resultado Frete'],
                logisticsRows.map((l) => [
                  l.orderNumber,
                  l.deliveryCode,
                  l.carrier,
                  formatCentsBRL(l.charged),
                  formatCentsBRL(l.cost),
                  formatCentsBRL(l.result),
                ])
              )
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
          >
            <Download size={13} /> CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Pedido</th>
                <th className="px-4 py-3">Entrega</th>
                <th className="px-4 py-3">Modalidade / Transportadora</th>
                <th className="px-4 py-3">Frete Cobrado</th>
                <th className="px-4 py-3">Custos Est. (Frete + Montagem)</th>
                <th className="px-4 py-3">Resultado Logístico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {logisticsRows.map((l) => (
                <tr key={l.deliveryCode}>
                  <td className="px-4 py-3 font-mono font-bold text-brand-900">
                    {l.orderNumber}
                  </td>
                  <td className="px-4 py-3 font-mono">{l.deliveryCode}</td>
                  <td className="px-4 py-3">{l.carrier}</td>
                  <td className="px-4 py-3 text-emerald-700 font-bold">
                    {formatCentsBRL(l.charged)}
                  </td>
                  <td className="px-4 py-3 text-rose-700">
                    -{formatCentsBRL(l.cost)}
                  </td>
                  <td
                    className={`px-4 py-3 font-extrabold ${
                      l.result >= 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {formatCentsBRL(l.result)}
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
