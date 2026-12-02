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
import {
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  CheckSquare,
  Lightbulb,
  Target,
} from 'lucide-react';
import {
  useBiMutationHelper,
  useBusinessAlertsQuery,
  useBusinessGoalsQuery,
  useCommercialInsightsQuery,
  useExecutiveDashboardQuery,
  useInventoryAnalyticsQuery,
  usePromotionAnalyticsQuery,
  useDeliveryAnalyticsQuery,
  useSummaryPrefsQuery,
} from '../../../hooks/useBi';
import { useFinanceDashboardMetricsQuery } from '../../../hooks/useFinance';
import { MetricsService, toFinanceRange } from '../../../services/metricsService';
import { ReportService } from '../../../services/reportService';
import { formatCentsBRL, fromCents } from '../../../services/installmentCalculator';
import { useToast } from '../../../contexts/ToastContext';
import type {
  BiDateRange,
  BiSectionTab,
  ComparisonDelta,
} from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface ExecutiveDashboardProps {
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
  onNavigateTab: (tab: BiSectionTab) => void;
}

function DeltaBadge({
  delta,
  isCurrency = true,
}: {
  delta: ComparisonDelta;
  isCurrency?: boolean;
}) {
  if (delta.deltaPercent === null) {
    return (
      <span className="text-[10px] font-semibold text-stone-400">
        Sem base anterior válida p/ % ({isCurrency ? formatCentsBRL(delta.deltaAbs) : delta.deltaAbs})
      </span>
    );
  }
  const positive = delta.deltaPercent >= 0;
  return (
    <span
      className={`text-[11px] font-bold ${
        positive ? 'text-emerald-700' : 'text-rose-700'
      }`}
    >
      {positive ? '+' : ''}
      {delta.deltaPercent}% ({positive ? '+' : ''}
      {isCurrency ? formatCentsBRL(delta.deltaAbs) : delta.deltaAbs}) vs. anterior
    </span>
  );
}

const OWNER_CARDS_META = [
  { key: 'sold', label: 'Quanto vendeu' },
  { key: 'received', label: 'Quanto recebeu' },
  { key: 'spent', label: 'Quanto gastou' },
  { key: 'profit', label: 'Quanto lucrou' },
  { key: 'top_products', label: 'Mais vendidos' },
  { key: 'restock', label: 'Reposição' },
  { key: 'customers', label: 'Clientes' },
  { key: 'pending_orders', label: 'Pedidos pendentes' },
  { key: 'deliveries', label: 'Entregas' },
  { key: 'campaigns', label: 'Campanhas' },
  { key: 'alerts', label: 'Alertas prioritários' },
];

export function ExecutiveDashboard({
  range,
  onChangeRange,
  onNavigateTab,
}: ExecutiveDashboardProps) {
  const { showToast } = useToast();
  const mutate = useBiMutationHelper();
  const { data: exec } = useExecutiveDashboardQuery(range);
  const { data: fin } = useFinanceDashboardMetricsQuery(toFinanceRange(range));
  const { data: goalsData } = useBusinessGoalsQuery(range);
  const { data: alerts = [] } = useBusinessAlertsQuery(range);
  const { data: insights = [] } = useCommercialInsightsQuery(range);
  const { data: inv } = useInventoryAnalyticsQuery();
  const { data: deliv } = useDeliveryAnalyticsQuery(range);
  const { data: promo } = usePromotionAnalyticsQuery(range);
  const { data: summaryPrefs } = useSummaryPrefsQuery();

  const [viewMode, setViewMode] = useState<'executive' | 'owner_summary' | 'goals'>(
    'executive'
  );
  const [customizeSummary, setCustomizeSummary] = useState(false);

  const [revGoalReais, setRevGoalReais] = useState('');
  const [ordersGoal, setOrdersGoal] = useState('');
  const [profitGoalReais, setProfitGoalReais] = useState('');

  if (!exec) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-stone-200 text-center text-xs text-stone-500">
        Calculando indicadores executivos...
      </div>
    );
  }

  const visibleKeys = new Set(summaryPrefs?.visibleCardKeys ?? OWNER_CARDS_META.map((c) => c.key));

  async function toggleOwnerCard(key: string) {
    const next = visibleKeys.has(key)
      ? Array.from(visibleKeys).filter((k) => k !== key)
      : [...Array.from(visibleKeys), key];
    await mutate.mutateAsync(() =>
      ReportService.saveSummaryPrefs({ visibleCardKeys: next })
    );
  }

  async function handleSaveGoals(e: FormEvent) {
    e.preventDefault();
    if (!goalsData) return;
    await mutate.mutateAsync(() =>
      MetricsService.saveGoals({
        ...goalsData.config,
        revenueGoalCents: revGoalReais
          ? Math.round(Number(revGoalReais) * 100)
          : goalsData.config.revenueGoalCents,
        ordersGoalCount: ordersGoal
          ? Number(ordersGoal)
          : goalsData.config.ordersGoalCount,
        profitGoalCents: profitGoalReais
          ? Math.round(Number(profitGoalReais) * 100)
          : goalsData.config.profitGoalCents,
      })
    );
    showToast('Metas empresariais atualizadas!', 'success');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('executive')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              viewMode === 'executive'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            Dashboard Executivo
          </button>
          <button
            type="button"
            onClick={() => setViewMode('owner_summary')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              viewMode === 'owner_summary'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            <Briefcase size={14} /> Resumo do Negócio (Proprietário)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('goals')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              viewMode === 'goals'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            <Target size={14} /> Central de Metas ({goalsData?.progress.length ?? 0})
          </button>
        </div>

        <ReportExport
          filenameBase={`dashboard-executivo-${range.startDate}`}
          reportTitle="Dashboard Executivo — Visão Consolidada"
          periodLabel={`${range.startDate} até ${range.endDate}`}
          summaryPairs={[
            { label: 'Faturamento Bruto', value: formatCentsBRL(exec.grossRevenue.currentValue) },
            { label: 'Receita Líquida', value: formatCentsBRL(exec.netRevenue.currentValue) },
            { label: 'Lucro Bruto', value: formatCentsBRL(exec.grossProfit.currentValue) },
            { label: 'Pedidos Válidos', value: String(exec.totalOrders.currentValue) },
          ]}
          headers={['Produto Top', 'SKU', 'Unidades', 'Faturamento']}
          rows={exec.topProducts.map((p) => [
            p.name,
            p.sku,
            p.units,
            formatCentsBRL(p.revenueCents),
          ])}
        />
      </div>

      <ReportFilters range={range} onChange={onChangeRange} />

      {viewMode === 'owner_summary' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-stone-900">
                Resumo do Negócio — Visão Rápida do Proprietário
              </h3>
              <p className="text-xs text-stone-500">
                Dados consolidados diretamente dos módulos financeiros, vendas, estoque e logística.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCustomizeSummary((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
            >
              <CheckSquare size={14} /> Escolher indicadores
            </button>
          </div>

          {customizeSummary && (
            <div className="bg-stone-50 rounded-2xl border border-stone-200 p-4 flex flex-wrap gap-2">
              {OWNER_CARDS_META.map((c) => (
                <label
                  key={c.key}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={visibleKeys.has(c.key)}
                    onChange={() => toggleOwnerCard(c.key)}
                    className="accent-brand-900"
                  />
                  {c.label}
                </label>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleKeys.has('sold') && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
                <p className="text-xs font-bold text-stone-500">Quanto a loja vendeu</p>
                <p className="text-xl font-extrabold text-stone-900 mt-1">
                  {formatCentsBRL(exec.grossRevenue.currentValue)}
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  {exec.totalOrders.currentValue} pedidos válidos
                </p>
              </div>
            )}
            {visibleKeys.has('received') && fin && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
                <p className="text-xs font-bold text-stone-500">Quanto recebeu em conta</p>
                <p className="text-xl font-extrabold text-emerald-700 mt-1">
                  {formatCentsBRL(fin.monthReceiptsCents)}
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Saldo disponível: {formatCentsBRL(fin.availableBalanceCents)}
                </p>
              </div>
            )}
            {visibleKeys.has('spent') && fin && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
                <p className="text-xs font-bold text-stone-500">Quanto gastou no mês</p>
                <p className="text-xl font-extrabold text-rose-700 mt-1">
                  {formatCentsBRL(fin.monthExpensesCents)}
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  A pagar aberto: {formatCentsBRL(fin.accountsPayableCents)}
                </p>
              </div>
            )}
            {visibleKeys.has('profit') && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
                <p className="text-xs font-bold text-stone-500">Lucro Bruto Gerencial</p>
                <p className="text-xl font-extrabold text-brand-900 mt-1">
                  {formatCentsBRL(exec.grossProfit.currentValue)}
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Margem bruta: {exec.profitMarginPercent.toFixed(1)}%
                </p>
              </div>
            )}
            {visibleKeys.has('top_products') && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
                <p className="text-xs font-bold text-stone-500">Produto mais vendido</p>
                <p className="text-sm font-extrabold text-stone-900 mt-1 truncate">
                  {exec.topProducts[0]?.name ?? 'Sem vendas no período'}
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  {exec.topProducts[0]?.units ?? 0} unidade(s)
                </p>
              </div>
            )}
            {visibleKeys.has('restock') && inv && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
                <p className="text-xs font-bold text-stone-500">Reposição de estoque</p>
                <p className="text-xl font-extrabold text-amber-700 mt-1">
                  {inv.lowStockCount + inv.outOfStockCount} SKUs
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  {inv.outOfStockCount} esgotados • {inv.lowStockCount} baixos
                </p>
              </div>
            )}
            {visibleKeys.has('customers') && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
                <p className="text-xs font-bold text-stone-500">Clientes no período</p>
                <p className="text-xl font-extrabold text-stone-900 mt-1">
                  {exec.newCustomersCount} novos • {exec.recurringCustomersCount} recorrentes
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  Ticket médio: {formatCentsBRL(exec.averageTicket.currentValue)}
                </p>
              </div>
            )}
            {visibleKeys.has('deliveries') && deliv && (
              <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
                <p className="text-xs font-bold text-stone-500">Situação das entregas</p>
                <p className="text-xl font-extrabold text-stone-900 mt-1">
                  {deliv.delivered}/{deliv.total} entregues
                </p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  {deliv.delayed} atrasada(s) • {promo?.activeCampaignsCount ?? 0} camp. ativas
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'goals' && goalsData && (
        <div className="space-y-5">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950">
            <strong>Transparência sobre Projeções:</strong> Os percentuais e projeções lineares abaixo são referências matemáticas baseadas no ritmo atual de vendas, não constituindo garantia de resultado futuro.
          </div>

          <form
            onSubmit={handleSaveGoals}
            className="bg-white rounded-2xl border border-stone-200 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
          >
            <div>
              <label className="block font-bold mb-1">Meta Faturamento (R$)</label>
              <input
                type="number"
                placeholder={String(goalsData.config.revenueGoalCents / 100)}
                value={revGoalReais}
                onChange={(e) => setRevGoalReais(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Meta Pedidos (Qtd)</label>
              <input
                type="number"
                placeholder={String(goalsData.config.ordersGoalCount)}
                value={ordersGoal}
                onChange={(e) => setOrdersGoal(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Meta Lucro Bruto (R$)</label>
              <input
                type="number"
                placeholder={String(goalsData.config.profitGoalCents / 100)}
                value={profitGoalReais}
                onChange={(e) => setProfitGoalReais(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full h-9 rounded-xl bg-brand-900 text-white font-bold cursor-pointer"
              >
                Atualizar Metas
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {goalsData.progress.map((g) => (
              <div
                key={g.key}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2.5 shadow-xs"
              >
                <div className="flex justify-between items-center text-xs">
                  <span className="font-extrabold text-stone-900">{g.label}</span>
                  <span className="font-extrabold text-brand-900">{g.percentAchieved}%</span>
                </div>
                <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-900 rounded-full"
                    style={{ width: `${Math.min(100, g.percentAchieved)}%` }}
                  />
                </div>
                <div className="text-[11px] text-stone-600 space-y-0.5">
                  <p>
                    Atual: <strong>{g.currentDisplay}</strong> / Meta: {g.targetDisplay}
                  </p>
                  <p className="text-stone-400">
                    Diferença: {g.differenceDisplay} • {g.linearProjectionDisplay}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'executive' && (
        <>
          {/* Cards Executivos com Variação Comparativa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5 shadow-xs">
              <p className="text-xs font-bold text-stone-500">Faturamento Bruto</p>
              <p className="text-xl font-extrabold text-stone-900">
                {formatCentsBRL(exec.grossRevenue.currentValue)}
              </p>
              <DeltaBadge delta={exec.grossRevenue} />
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5 shadow-xs">
              <p className="text-xs font-bold text-stone-500">Receita Líquida</p>
              <p className="text-xl font-extrabold text-brand-900">
                {formatCentsBRL(exec.netRevenue.currentValue)}
              </p>
              <DeltaBadge delta={exec.netRevenue} />
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5 shadow-xs">
              <p className="text-xs font-bold text-stone-500">Total de Pedidos Válidos</p>
              <p className="text-xl font-extrabold text-stone-900">
                {exec.totalOrders.currentValue} pedidos ({exec.unitsSold.currentValue} un.)
              </p>
              <DeltaBadge delta={exec.totalOrders} isCurrency={false} />
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5 shadow-xs">
              <p className="text-xs font-bold text-stone-500">Ticket Médio dos Pedidos</p>
              <p className="text-xl font-extrabold text-stone-900">
                {formatCentsBRL(exec.averageTicket.currentValue)}
              </p>
              <DeltaBadge delta={exec.averageTicket} />
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5 shadow-xs">
              <p className="text-xs font-bold text-stone-500">Lucro Bruto</p>
              <p className="text-xl font-extrabold text-emerald-700">
                {formatCentsBRL(exec.grossProfit.currentValue)}
              </p>
              <DeltaBadge delta={exec.grossProfit} />
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5 shadow-xs">
              <p className="text-xs font-bold text-stone-500">Resultado Operacional</p>
              <p className="text-xl font-extrabold text-stone-900">
                {formatCentsBRL(exec.operatingResult.currentValue)}
              </p>
              <DeltaBadge delta={exec.operatingResult} />
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5 shadow-xs">
              <p className="text-xs font-bold text-stone-500">Margem Bruta / Cancelamento</p>
              <p className="text-xl font-extrabold text-stone-900">
                {exec.profitMarginPercent.toFixed(1)}% / {exec.cancellationRatePercent}%
              </p>
              <p className="text-[11px] text-stone-400">
                Novos: {exec.newCustomersCount} • Recorrentes: {exec.recurringCustomersCount}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-1.5 shadow-xs">
              <p className="text-xs font-bold text-stone-500">Taxa de Conversão Web</p>
              <p className="text-base font-extrabold text-stone-600 mt-1">
                {exec.conversionRatePercent !== null
                  ? `${exec.conversionRatePercent}%`
                  : 'Requer telemetria GA/Sessões'}
              </p>
              <p className="text-[10px] text-stone-400">
                Não simulada sem dados reais de tráfego.
              </p>
            </div>
          </div>

          {/* Gráfico Top Produtos + Alertas e Oportunidades */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
              <h4 className="text-sm font-extrabold text-stone-900 mb-3">
                Produtos Mais Vendidos (Faturamento no Período)
              </h4>
              {exec.topProducts.length === 0 ? (
                <p className="text-xs text-stone-400 py-12 text-center">
                  Sem vendas válidas no período selecionado.
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={exec.topProducts.map((p) => ({
                        name: p.name.slice(0, 18),
                        faturamento: fromCents(p.revenueCents),
                      }))}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="faturamento" name="Faturamento (R$)" fill="#103b24" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
              <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-600" />
                Alertas & Pontos de Atenção ({alerts.length})
              </h4>
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {alerts.slice(0, 5).map((al) => (
                  <button
                    key={al.id}
                    type="button"
                    onClick={() => onNavigateTab(al.targetTab)}
                    className="w-full text-left p-3 rounded-xl border border-stone-200 hover:border-brand-700 bg-stone-50/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold text-stone-900">{al.indicator}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          al.priority === 'Alta'
                            ? 'bg-red-100 text-red-800'
                            : al.priority === 'Média'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {al.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-700 mt-1">
                      <strong>Fato:</strong> {al.calculatedFact}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5 flex items-center justify-between">
                      <span>
                        <strong>Sugestão:</strong> {al.suggestedAnalysis}
                      </span>
                      <ArrowUpRight size={13} className="shrink-0" />
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Inteligência Comercial */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
            <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
              <Lightbulb size={16} className="text-gold-500" />
              Oportunidades Comerciais Detectadas no Histórico
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {insights.map((ins) => (
                <div
                  key={ins.id}
                  className="p-4 rounded-xl border border-stone-200 bg-stone-50 space-y-1.5 text-xs"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                    {ins.category}
                  </span>
                  <p className="font-extrabold text-stone-900">{ins.title}</p>
                  <p className="text-stone-600">{ins.evidence}</p>
                  <p className="text-stone-500 pt-1 border-t border-stone-200/60">
                    {ins.recommendation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
