import { AlertTriangle, ArrowRight, Info } from 'lucide-react';
import {
  useFinanceChartsQuery,
  useFinanceDashboardMetricsQuery,
  useFinancialAlertsQuery,
} from '../../../hooks/useFinance';
import type { FinanceDateRange, FinanceSectionTab } from '../../../types/finance';
import { FinancePeriodBar } from './FinancePeriodBar';
import { FinanceMetricCards } from './FinanceMetricCards';
import { CashFlowChart } from './CashFlowChart';

interface FinanceDashboardProps {
  range: FinanceDateRange;
  onChangeRange: (next: FinanceDateRange) => void;
  onNavigateTab: (tab: FinanceSectionTab) => void;
}

export function FinanceDashboard({
  range,
  onChangeRange,
  onNavigateTab,
}: FinanceDashboardProps) {
  const { data: metrics, isLoading: loadingMetrics } =
    useFinanceDashboardMetricsQuery(range);
  const { data: charts, isLoading: loadingCharts } =
    useFinanceChartsQuery(range);
  const { data: alerts = [] } = useFinancialAlertsQuery();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 flex items-start gap-3">
        <Info size={18} className="text-brand-800 shrink-0 mt-0.5" />
        <p className="text-xs text-stone-700 leading-relaxed">
          <strong>Distinção Gerencial:</strong> <strong>Faturamento Bruto</strong> reflete pedidos/competência no período; <strong>Lucro Bruto</strong> deduz descontos, devoluções e o CMV histórico; <strong>Dinheiro Recebido / Saldo Disponível</strong> considera apenas valores efetivamente liquidados em conta (recebimentos em cartão aguardando liquidação não entram no saldo disponível).
        </p>
      </div>

      <FinancePeriodBar range={range} onChange={onChangeRange} />

      <FinanceMetricCards metrics={metrics} isLoading={loadingMetrics} />

      {/* Alertas Financeiros */}
      {alerts.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-600" />
              Alertas Financeiros Prioritários ({alerts.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {alerts.map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => onNavigateTab(al.actionTab)}
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                  al.severity === 'critical'
                    ? 'bg-red-50 border-red-200 text-red-900 hover:bg-red-100/70'
                    : al.severity === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100/70'
                      : 'bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-100/70'
                }`}
              >
                <div>
                  <p className="text-xs font-extrabold">{al.title}</p>
                  <p className="text-[11px] opacity-85 mt-0.5">{al.description}</p>
                </div>
                <ArrowRight size={14} className="shrink-0 mt-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      <CashFlowChart charts={charts} isLoading={loadingCharts} />
    </div>
  );
}
