import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import {
  MetricsService,
  resolveBiDateRange,
  toFinanceRange,
} from '../../../services/metricsService';
import { FinanceService } from '../../../services/financeService';
import { formatCentsBRL, fromCents } from '../../../services/installmentCalculator';
import type { BiDateRange } from '../../../types/bi';
import { ReportExport } from './ReportExport';

export function PeriodComparison() {
  const [presetMode, setPresetMode] = useState<'month_vs_last' | 'year_vs_last' | '30d_vs_prev' | 'custom'>('month_vs_last');
  const [rangeA, setRangeA] = useState<BiDateRange>(() =>
    resolveBiDateRange('this_month')
  );
  const [rangeB, setRangeB] = useState<BiDateRange>(() =>
    resolveBiDateRange('last_month')
  );

  function applyQuickMode(mode: typeof presetMode) {
    setPresetMode(mode);
    if (mode === 'month_vs_last') {
      setRangeA(resolveBiDateRange('this_month'));
      setRangeB(resolveBiDateRange('last_month'));
    } else if (mode === '30d_vs_prev') {
      const a = resolveBiDateRange('30d');
      setRangeA(a);
      setRangeB(resolveBiDateRange('custom', '2026-10-02', '2026-10-31'));
    } else if (mode === 'year_vs_last') {
      const y = new Date().getFullYear();
      setRangeA(resolveBiDateRange('custom', `${y}-01-01`, `${y}-12-31`));
      setRangeB(resolveBiDateRange('custom', `${y - 1}-01-01`, `${y - 1}-12-31`));
    }
  }

  const execA = MetricsService.getExecutiveDashboard(rangeA, rangeB);
  const finA = FinanceService.getDashboardMetrics(toFinanceRange(rangeA));
  const finB = FinanceService.getDashboardMetrics(toFinanceRange(rangeB));

  const differentDays = rangeA.daysCount !== rangeB.daysCount;

  const rows = [
    {
      label: 'Faturamento Bruto',
      aVal: formatCentsBRL(execA.grossRevenue.currentValue),
      bVal: formatCentsBRL(execA.grossRevenue.previousValue),
      aPerDay: formatCentsBRL(Math.round(execA.grossRevenue.currentValue / rangeA.daysCount)),
      bPerDay: formatCentsBRL(Math.round(execA.grossRevenue.previousValue / rangeB.daysCount)),
      pct: execA.grossRevenue.deltaPercent,
    },
    {
      label: 'Pedidos Válidos',
      aVal: String(execA.totalOrders.currentValue),
      bVal: String(execA.totalOrders.previousValue),
      aPerDay: (execA.totalOrders.currentValue / rangeA.daysCount).toFixed(2),
      bPerDay: (execA.totalOrders.previousValue / rangeB.daysCount).toFixed(2),
      pct: execA.totalOrders.deltaPercent,
    },
    {
      label: 'Ticket Médio',
      aVal: formatCentsBRL(execA.averageTicket.currentValue),
      bVal: formatCentsBRL(execA.averageTicket.previousValue),
      aPerDay: '—',
      bPerDay: '—',
      pct: execA.averageTicket.deltaPercent,
    },
    {
      label: 'Lucro Bruto',
      aVal: formatCentsBRL(finA.grossProfitCents),
      bVal: formatCentsBRL(finB.grossProfitCents),
      aPerDay: formatCentsBRL(Math.round(finA.grossProfitCents / rangeA.daysCount)),
      bPerDay: formatCentsBRL(Math.round(finB.grossProfitCents / rangeB.daysCount)),
      pct:
        finB.grossProfitCents > 0
          ? Number(
              (((finA.grossProfitCents - finB.grossProfitCents) / finB.grossProfitCents) * 100).toFixed(1)
            )
          : null,
    },
    {
      label: 'Despesas do Período',
      aVal: formatCentsBRL(finA.monthExpensesCents),
      bVal: formatCentsBRL(finB.monthExpensesCents),
      aPerDay: formatCentsBRL(Math.round(finA.monthExpensesCents / rangeA.daysCount)),
      bPerDay: formatCentsBRL(Math.round(finB.monthExpensesCents / rangeB.daysCount)),
      pct:
        finB.monthExpensesCents > 0
          ? Number(
              (((finA.monthExpensesCents - finB.monthExpensesCents) / finB.monthExpensesCents) * 100).toFixed(1)
            )
          : null,
    },
  ];

  const chartData = [
    {
      metric: 'Faturamento',
      periodoA: fromCents(execA.grossRevenue.currentValue),
      periodoB: fromCents(execA.grossRevenue.previousValue),
    },
    {
      metric: 'Lucro Bruto',
      periodoA: fromCents(finA.grossProfitCents),
      periodoB: fromCents(finB.grossProfitCents),
    },
    {
      metric: 'Despesas',
      periodoA: fromCents(finA.monthExpensesCents),
      periodoB: fromCents(finB.monthExpensesCents),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'month_vs_last', label: 'Este mês × Mês anterior' },
              { id: '30d_vs_prev', label: 'Últimos 30d × 30d anteriores' },
              { id: 'year_vs_last', label: 'Este ano × Ano anterior' },
              { id: 'custom', label: 'Personalizado' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => applyQuickMode(b.id as typeof presetMode)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  presetMode === b.id
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-700'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <ReportExport
            filenameBase="comparativo-periodos"
            reportTitle="Comparação Entre Períodos"
            periodLabel={`Período A (${rangeA.startDate}..${rangeA.endDate}) vs Período B (${rangeB.startDate}..${rangeB.endDate})`}
            headers={['Indicador', 'Período A', 'Período B', 'A (Média/dia)', 'B (Média/dia)', 'Variação']}
            rows={rows.map((r) => [
              r.label,
              r.aVal,
              r.bVal,
              r.aPerDay,
              r.bPerDay,
              r.pct !== null ? `${r.pct}%` : 'Sem base ant.',
            ])}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2 border-t border-stone-100">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-brand-900">
              Período A ({rangeA.daysCount} dias):
            </span>
            <input
              type="date"
              value={rangeA.startDate}
              onChange={(e) => {
                setPresetMode('custom');
                setRangeA(resolveBiDateRange('custom', e.target.value, rangeA.endDate));
              }}
              className="h-8 px-2 rounded-lg border border-stone-200"
            />
            <span>a</span>
            <input
              type="date"
              value={rangeA.endDate}
              onChange={(e) => {
                setPresetMode('custom');
                setRangeA(resolveBiDateRange('custom', rangeA.startDate, e.target.value));
              }}
              className="h-8 px-2 rounded-lg border border-stone-200"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="font-extrabold text-stone-600">
              Período B ({rangeB.daysCount} dias):
            </span>
            <input
              type="date"
              value={rangeB.startDate}
              onChange={(e) => {
                setPresetMode('custom');
                setRangeB(resolveBiDateRange('custom', e.target.value, rangeB.endDate));
              }}
              className="h-8 px-2 rounded-lg border border-stone-200"
            />
            <span>a</span>
            <input
              type="date"
              value={rangeB.endDate}
              onChange={(e) => {
                setPresetMode('custom');
                setRangeB(resolveBiDateRange('custom', rangeB.startDate, e.target.value));
              }}
              className="h-8 px-2 rounded-lg border border-stone-200"
            />
          </div>
        </div>
      </div>

      {differentDays && (
        <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 flex items-center gap-2.5 text-xs text-sky-950">
          <Info size={16} className="text-sky-700 shrink-0" />
          <span>
            Os períodos comparados possuem durações diferentes ({rangeA.daysCount} dias vs. {rangeB.daysCount} dias). Consulte as colunas de <strong>Média Diária</strong> para comparação justa sem distorção de calendário.
          </span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
        <h4 className="text-sm font-extrabold text-stone-900 mb-3">
          Comparativo Visual (R$)
        </h4>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="periodoA" name="Período A" fill="#103b24" radius={[6, 6, 0, 0]} />
              <Bar dataKey="periodoB" name="Período B" fill="#94a3b8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
            <tr>
              <th className="px-4 py-3">Indicador</th>
              <th className="px-4 py-3">Período A</th>
              <th className="px-4 py-3">Período B</th>
              <th className="px-4 py-3">Média/dia A</th>
              <th className="px-4 py-3">Média/dia B</th>
              <th className="px-4 py-3 text-right">Variação (%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((r) => (
              <tr key={r.label}>
                <td className="px-4 py-3 font-bold text-stone-900">{r.label}</td>
                <td className="px-4 py-3 font-extrabold text-brand-900">{r.aVal}</td>
                <td className="px-4 py-3 text-stone-600">{r.bVal}</td>
                <td className="px-4 py-3 text-stone-600">{r.aPerDay}</td>
                <td className="px-4 py-3 text-stone-500">{r.bPerDay}</td>
                <td className="px-4 py-3 text-right font-bold">
                  {r.pct !== null ? (
                    <span className={r.pct >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                      {r.pct >= 0 ? `+${r.pct}%` : `${r.pct}%`}
                    </span>
                  ) : (
                    <span className="text-stone-400">Sem base anterior</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
