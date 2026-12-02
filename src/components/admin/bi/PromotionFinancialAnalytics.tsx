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
import { usePromotionAnalyticsQuery } from '../../../hooks/useBi';
import {
  useDreQuery,
  useFinanceChartsQuery,
  useFinanceDashboardMetricsQuery,
} from '../../../hooks/useFinance';
import { toFinanceRange } from '../../../services/metricsService';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { BiDateRange } from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface PromotionFinancialAnalyticsProps {
  mode: 'promotions' | 'financial';
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

export function PromotionFinancialAnalytics({
  mode,
  range,
  onChangeRange,
}: PromotionFinancialAnalyticsProps) {
  const [regime, setRegime] = useState<'competencia' | 'caixa'>('competencia');

  const { data: promoData } = usePromotionAnalyticsQuery(range);
  const finRange = toFinanceRange(range);
  const { data: finMetrics } = useFinanceDashboardMetricsQuery(finRange);
  const { data: dreLines = [] } = useDreQuery(finRange, regime);
  const { data: finCharts } = useFinanceChartsQuery(finRange);

  return (
    <div className="space-y-5">
      <ReportFilters range={range} onChange={onChangeRange} />

      {mode === 'promotions' && promoData ? (
        <>
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-950">
            <Info size={17} className="text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Metodologia Promocional:</strong> Os indicadores comparam pedidos com e sem descontos no período sem afirmar relação causal direta isolada de outros fatores comerciais.
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            {[
              { label: 'Campanhas Ativas / Cupons Ativos', val: `${promoData.activeCampaignsCount} / ${promoData.couponsActiveCount}` },
              { label: 'Cupons Utilizados (Histórico)', val: String(promoData.couponsUsedCount) },
              { label: 'Pedidos c/ Desconto vs. Regulares', val: `${promoData.discountedOrdersCount} / ${promoData.regularOrdersCount}` },
              { label: 'Descontos Concedidos', val: formatCentsBRL(promoData.totalDiscountsCents) },
              { label: 'Ticket Médio (Promo vs. Regular)', val: `${formatCentsBRL(promoData.promoAvgTicketCents)} / ${formatCentsBRL(promoData.regularAvgTicketCents)}` },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
              >
                <p className="text-[11px] font-bold text-stone-500">{k.label}</p>
                <p className="text-base font-extrabold text-stone-900 mt-1">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-stone-900">
                Campanhas Promocionais Monitoradas ({promoData.campaignsList.length})
              </h4>
              <ReportExport
                filenameBase={`analise-promocoes-${range.startDate}`}
                reportTitle="Análise de Desempenho de Promoções"
                periodLabel={`${range.startDate} até ${range.endDate}`}
                headers={['Campanha', 'Status', 'Desconto (%)', 'Início', 'Fim']}
                rows={promoData.campaignsList.map((c) => [
                  c.name,
                  c.status,
                  `${c.discountPercent}%`,
                  c.startDateTime.slice(0, 10),
                  c.endDateTime.slice(0, 10),
                ])}
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">Campanha</th>
                    <th className="px-4 py-3">Título Comercial</th>
                    <th className="px-4 py-3">Vigência</th>
                    <th className="px-4 py-3">Prioridade</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {promoData.campaignsList.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-bold text-stone-900">{c.name}</td>
                      <td className="px-4 py-3 text-stone-600">{c.commercialTitle}</td>
                      <td className="px-4 py-3 font-mono">
                        {c.startDateTime.slice(0, 10)} → {c.endDateTime.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3">{c.priority}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-900 text-[10px] font-bold">
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        finMetrics && (
          <>
            <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRegime('competencia')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${regime === 'competencia'
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-700'
                    }`}
                >
                  Visão Competência
                </button>
                <button
                  type="button"
                  onClick={() => setRegime('caixa')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${regime === 'caixa'
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-700'
                    }`}
                >
                  Visão Caixa
                </button>
              </div>
              <ReportExport
                filenameBase={`bi-financeiro-${regime}-${range.startDate}`}
                reportTitle={`Análise Financeira BI (${regime})`}
                periodLabel={`${range.startDate} até ${range.endDate}`}
                headers={['Conta Gerencial', 'Valor', '% Receita Líq.']}
                rows={dreLines.map((l) => [
                  l.label,
                  formatCentsBRL(l.amountCents),
                  `${l.percentOfNetRevenue}%`,
                ])}
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
              {[
                { label: 'Saldo Disponível Contas', val: formatCentsBRL(finMetrics.availableBalanceCents) },
                { label: 'Contas a Pagar / Receber', val: `${formatCentsBRL(finMetrics.accountsPayableCents)} / ${formatCentsBRL(finMetrics.accountsReceivableCents)}` },
                { label: 'Lucro Bruto', val: formatCentsBRL(finMetrics.grossProfitCents) },
                { label: 'Resultado Operacional', val: formatCentsBRL(finMetrics.operatingResultCents) },
                { label: 'Margem Bruta', val: `${finMetrics.profitMarginPercent.toFixed(1)}%` },
              ].map((k) => (
                <div
                  key={k.label}
                  className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
                >
                  <p className="text-[11px] font-bold text-stone-500">{k.label}</p>
                  <p className="text-base font-extrabold text-stone-900 mt-1">{k.val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
                <h4 className="text-sm font-extrabold text-stone-900 mb-3">
                  Receitas vs. Despesas (Módulo Financeiro)
                </h4>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={finCharts?.revenueVsExpense ?? []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="receitas" name="Receitas (R$)" fill="#103b24" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="despesas" name="Despesas (R$)" fill="#e11d48" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                    <tr>
                      <th className="px-4 py-3">DRE Integrado ({regime})</th>
                      <th className="px-4 py-3 text-right">Valor</th>
                      <th className="px-4 py-3 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {dreLines.map((l) => (
                      <tr key={l.code} className={l.isSubtotal ? 'bg-brand-50/50 font-bold' : ''}>
                        <td className="px-4 py-2.5">{l.label}</td>
                        <td className="px-4 py-2.5 text-right font-mono">
                          {formatCentsBRL(l.amountCents)}
                        </td>
                        <td className="px-4 py-2.5 text-right">{l.percentOfNetRevenue}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}

