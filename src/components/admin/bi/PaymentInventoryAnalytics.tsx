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
import {
  useInventoryAnalyticsQuery,
  usePaymentAnalyticsQuery,
} from '../../../hooks/useBi';
import { categoryRepository } from '../../../services/categoryRepository';
import { formatCentsBRL, fromCents } from '../../../services/installmentCalculator';
import { supplierRepository } from '../../../services/supplierRepository';
import type { BiDateRange } from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface PaymentInventoryAnalyticsProps {
  mode: 'payments' | 'inventory';
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

export function PaymentInventoryAnalytics({
  mode,
  range,
  onChangeRange,
}: PaymentInventoryAnalyticsProps) {
  const [catFilter, setCatFilter] = useState('');
  const [supFilter, setSupFilter] = useState('');

  const { data: payData } = usePaymentAnalyticsQuery(range);
  const { data: invData } = useInventoryAnalyticsQuery(catFilter, supFilter);

  const categories = categoryRepository.getAll();
  const suppliers = supplierRepository.getAll();

  return (
    <div className="space-y-5">
      {mode === 'payments' && payData ? (
        <>
          <ReportFilters range={range} onChange={onChangeRange} />

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            {[
              { label: 'Aprovados / Pendentes', val: `${payData.approvedCount} / ${payData.pendingCount}` },
              { label: 'Recusados / Cancel. / Reemb.', val: `${payData.refusedCount} / ${payData.cancelledCount} / ${payData.refundedCount}` },
              { label: 'Valor Bruto Aprovado', val: formatCentsBRL(payData.totalGrossCents) },
              { label: 'Taxas Intermediadores', val: `-${formatCentsBRL(payData.totalFeesCents)}` },
              { label: 'Recebido vs. Previsto', val: `${formatCentsBRL(payData.settledCents)} / ${formatCentsBRL(payData.expectedReceivableCents)}` },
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

          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-stone-900">
                Desempenho Comparativo por Modalidade de Pagamento
              </h4>
              <ReportExport
                filenameBase={`analise-pagamentos-${range.startDate}`}
                reportTitle="Análise de Pagamentos e Taxas"
                periodLabel={`${range.startDate} até ${range.endDate}`}
                headers={['Modalidade', 'Qtd', 'Bruto', 'Taxas', 'Líquido']}
                rows={payData.byMethod.map((m) => [
                  m.method,
                  m.count,
                  formatCentsBRL(m.grossCents),
                  formatCentsBRL(m.feeCents),
                  formatCentsBRL(m.netCents),
                ])}
              />
            </div>

            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={payData.byMethod.map((m) => ({
                    name: m.method,
                    liquido: fromCents(m.netCents),
                    taxas: fromCents(m.feeCents),
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="liquido" name="Líquido (R$)" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="taxas" name="Taxas (R$)" fill="#e11d48" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      ) : (
        invData && (
          <>
            <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2 text-xs">
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-stone-200"
                >
                  <option value="">Todas categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={supFilter}
                  onChange={(e) => setSupFilter(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-stone-200"
                >
                  <option value="">Todos fornecedores</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.tradeName}
                    </option>
                  ))}
                </select>
              </div>
              <ReportExport
                filenameBase="analise-estoque-giro"
                reportTitle="Análise de Estoque, Giro & Cobertura"
                periodLabel="Posição atual"
                headers={['Produto', 'Saldo', 'Vendidos', 'Giro', 'Cobertura (dias)', 'Custo Imobilizado']}
                rows={invData.productRows.map((r) => [
                  r.product.name,
                  r.product.stockQuantity,
                  r.unitsSold,
                  r.turnoverRatio,
                  r.coverageDays ?? 'Sem saídas',
                  formatCentsBRL(r.stockCostCents),
                ])}
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              {[
                { label: 'Valor Estoque (Custo)', val: formatCentsBRL(invData.totalStockValueCents) },
                { label: 'Unidades Disponíveis', val: String(invData.totalUnitsAvailable) },
                { label: 'Estoque Baixo / Próx. Mín', val: `${invData.lowStockCount} / ${invData.nearMinCount}` },
                { label: 'Esgotados', val: String(invData.outOfStockCount) },
                { label: 'Parados (Custo)', val: `${invData.stagnantCount} (${formatCentsBRL(invData.stagnantValueCents)})` },
                { label: 'Mov. Entradas / Saídas', val: `${invData.entriesCount} / ${invData.exitsCount}` },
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
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                    <tr>
                      <th className="px-4 py-3">Produto</th>
                      <th className="px-4 py-3">Estoque / Mínimo</th>
                      <th className="px-4 py-3">Saídas</th>
                      <th className="px-4 py-3">Giro</th>
                      <th className="px-4 py-3">Cobertura</th>
                      <th className="px-4 py-3">Custo em Estoque</th>
                      <th className="px-4 py-3">Situação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {invData.productRows.map((r) => (
                      <tr key={r.product.id}>
                        <td className="px-4 py-3 font-bold text-stone-900">
                          {r.product.name}
                          <span className="block text-[10px] font-mono text-stone-400">
                            {r.product.sku}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {r.product.stockQuantity} / {r.product.minStock}
                        </td>
                        <td className="px-4 py-3 font-bold">{r.unitsSold}</td>
                        <td className="px-4 py-3">{r.turnoverRatio}x</td>
                        <td className="px-4 py-3">
                          {r.coverageDays !== null ? `${r.coverageDays} dias` : 'Sem giro'}
                        </td>
                        <td className="px-4 py-3 font-bold">
                          {formatCentsBRL(r.stockCostCents)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.level === 'out_of_stock'
                                ? 'bg-red-100 text-red-800'
                                : r.level === 'low'
                                  ? 'bg-amber-100 text-amber-800'
                                  : r.isStagnant
                                    ? 'bg-stone-200 text-stone-700'
                                    : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {r.level === 'out_of_stock'
                              ? 'Esgotado'
                              : r.level === 'low'
                                ? 'Estoque baixo'
                                : r.isStagnant
                                  ? 'Parado'
                                  : 'Normal'}
                          </span>
                        </td>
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
