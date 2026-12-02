import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExternalLink, Info } from 'lucide-react';
import {
  useCategoryAnalyticsQuery,
  useProductAnalyticsQuery,
} from '../../../hooks/useBi';
import { formatCentsBRL, fromCents } from '../../../services/installmentCalculator';
import type { BiDateRange } from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface ProductCategoryAnalyticsProps {
  mode: 'products' | 'categories';
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

export function ProductCategoryAnalytics({
  mode,
  range,
  onChangeRange,
}: ProductCategoryAnalyticsProps) {
  const { data: productRows = [] } = useProductAnalyticsQuery(range);
  const { data: categoryRows = [] } = useCategoryAnalyticsQuery(range);
  const [viewFilter, setViewFilter] = useState<'all' | 'zero_sales' | 'most_profitable'>(
    'all'
  );

  const displayedProducts = [...productRows]
    .filter((p) => {
      if (viewFilter === 'zero_sales') return p.unitsSold === 0;
      if (viewFilter === 'most_profitable') return p.grossProfitCents > 0;
      return true;
    })
    .sort((a, b) =>
      viewFilter === 'most_profitable'
        ? b.grossProfitCents - a.grossProfitCents
        : b.unitsSold - a.unitsSold
    );

  return (
    <div className="space-y-5">
      <ReportFilters range={range} onChange={onChangeRange} />

      {mode === 'products' ? (
        <>
          <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 flex items-start gap-3 text-xs text-stone-700">
            <Info size={17} className="text-brand-800 shrink-0 mt-0.5" />
            <span>
              <strong>Métricas de Navegação (Visualizações e Add-to-Cart):</strong> Nesta etapa frontend não há coletor de eventos de página/funil; esses campos exibem explicitamente <em>Sem telemetria</em> em vez de valores fictícios.
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: `Todos / Mais Vendidos (${productRows.length})` },
                {
                  id: 'most_profitable',
                  label: 'Mais Rentáveis',
                },
                {
                  id: 'zero_sales',
                  label: `Sem Vendas (${productRows.filter((p) => p.unitsSold === 0).length})`,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    setViewFilter(tab.id as 'all' | 'zero_sales' | 'most_profitable')
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    viewFilter === tab.id
                      ? 'bg-brand-900 text-white'
                      : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <ReportExport
              filenameBase={`analise-produtos-${range.startDate}`}
              reportTitle="Análise de Desempenho de Produtos"
              periodLabel={`${range.startDate} até ${range.endDate}`}
              headers={[
                'Produto',
                'Categoria',
                'Vendidos',
                'Faturamento',
                'Custo',
                'Lucro Bruto',
                'Margem %',
                'Estoque',
                'Última Venda',
              ]}
              rows={displayedProducts.map((p) => [
                p.name,
                p.categoryName,
                p.unitsSold,
                formatCentsBRL(p.revenueCents),
                formatCentsBRL(p.costCents),
                formatCentsBRL(p.grossProfitCents),
                `${p.marginPercent}%`,
                p.stockQuantity,
                p.lastSoldDate || '—',
              ])}
            />
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">Produto</th>
                    <th className="px-4 py-3">Categoria</th>
                    <th className="px-4 py-3">Vendidos</th>
                    <th className="px-4 py-3">Faturamento</th>
                    <th className="px-4 py-3">Custo</th>
                    <th className="px-4 py-3">Lucro Bruto</th>
                    <th className="px-4 py-3">Margem</th>
                    <th className="px-4 py-3">Estoque</th>
                    <th className="px-4 py-3">Última Venda</th>
                    <th className="px-4 py-3">Visualizações / Cart</th>
                    <th className="px-4 py-3 text-right">Cadastro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {displayedProducts.map((p) => (
                    <tr key={p.productId}>
                      <td className="px-4 py-3 font-bold text-stone-900">
                        {p.name}
                        <span className="block text-[10px] font-mono text-stone-400">
                          {p.sku}
                        </span>
                      </td>
                      <td className="px-4 py-3">{p.categoryName}</td>
                      <td className="px-4 py-3 font-bold">{p.unitsSold}</td>
                      <td className="px-4 py-3">{formatCentsBRL(p.revenueCents)}</td>
                      <td className="px-4 py-3 text-stone-500">
                        {formatCentsBRL(p.costCents)}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-emerald-700">
                        {formatCentsBRL(p.grossProfitCents)}
                      </td>
                      <td className="px-4 py-3 font-bold">{p.marginPercent}%</td>
                      <td className="px-4 py-3">{p.stockQuantity} un.</td>
                      <td className="px-4 py-3 font-mono">{p.lastSoldDate || '—'}</td>
                      <td className="px-4 py-3 text-stone-400">Sem telemetria</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to="/admin/produtos"
                          className="inline-flex items-center gap-1 text-brand-900 font-bold hover:underline"
                        >
                          Abrir <ExternalLink size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-extrabold text-stone-900">
                Desempenho Comparativo por Categoria & Subcategorias
              </h3>
              <ReportExport
                filenameBase={`analise-categorias-${range.startDate}`}
                reportTitle="Análise de Desempenho por Categoria"
                periodLabel={`${range.startDate} até ${range.endDate}`}
                headers={[
                  'Categoria',
                  'Vendidos',
                  'Pedidos',
                  'Faturamento',
                  'Part. %',
                  'Lucro Bruto',
                  'Margem Média %',
                ]}
                rows={categoryRows.map((c) => [
                  c.categoryName,
                  c.unitsSold,
                  c.ordersCount,
                  formatCentsBRL(c.revenueCents),
                  `${c.sharePercent}%`,
                  formatCentsBRL(c.grossProfitCents),
                  `${c.avgMarginPercent}%`,
                ])}
              />
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryRows.map((c) => ({
                    name: c.categoryName,
                    faturamento: fromCents(c.revenueCents),
                    lucro: fromCents(c.grossProfitCents),
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="faturamento" name="Faturamento (R$)" fill="#103b24" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="lucro" name="Lucro Bruto (R$)" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">Categoria & Subcategorias</th>
                    <th className="px-4 py-3">Vendidos</th>
                    <th className="px-4 py-3">Pedidos</th>
                    <th className="px-4 py-3">Faturamento</th>
                    <th className="px-4 py-3">Part. %</th>
                    <th className="px-4 py-3">Lucro Bruto</th>
                    <th className="px-4 py-3">Margem Média</th>
                    <th className="px-4 py-3">Crescimento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {categoryRows.map((c) => (
                    <tr key={c.categoryId}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-stone-900">{c.categoryName}</p>
                        <p className="text-[10px] text-stone-400">
                          {c.subcategories.join(' • ') || 'Sem subcategorias'}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-bold">{c.unitsSold}</td>
                      <td className="px-4 py-3">{c.ordersCount}</td>
                      <td className="px-4 py-3 font-bold">{formatCentsBRL(c.revenueCents)}</td>
                      <td className="px-4 py-3">{c.sharePercent}%</td>
                      <td className="px-4 py-3 font-extrabold text-emerald-700">
                        {formatCentsBRL(c.grossProfitCents)}
                      </td>
                      <td className="px-4 py-3 font-bold">{c.avgMarginPercent}%</td>
                      <td className="px-4 py-3 text-stone-500">
                        {c.growthPercent !== null ? `${c.growthPercent}%` : 'Sem base ant.'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
