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
  useDeliveryAnalyticsQuery,
  useSupplierAnalyticsQuery,
} from '../../../hooks/useBi';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { BiDateRange } from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface SupplierDeliveryAnalyticsProps {
  mode: 'suppliers' | 'deliveries';
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

export function SupplierDeliveryAnalytics({
  mode,
  range,
  onChangeRange,
}: SupplierDeliveryAnalyticsProps) {
  const { data: supRows = [] } = useSupplierAnalyticsQuery();
  const { data: delivData } = useDeliveryAnalyticsQuery(range);

  return (
    <div className="space-y-5">
      {mode === 'suppliers' ? (
        <>
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-stone-900">
                Desempenho Comparativo de Fornecedores ({supRows.length})
              </h3>
              <p className="text-xs text-stone-500">
                Consolidado a partir de compras de estoque, produtos vinculados e títulos no módulo Contas a Pagar.
              </p>
            </div>
            <ReportExport
              filenameBase="analise-fornecedores"
              reportTitle="Análise de Desempenho de Fornecedores"
              periodLabel="Histórico consolidado"
              headers={[
                'Fornecedor',
                'Produtos',
                'Compras',
                'Total Adquirido',
                'Pago',
                'Pendente',
                'Prazo Médio (cadastrado)',
              ]}
              rows={supRows.map((s) => [
                s.supplier.tradeName,
                s.productsCount,
                s.purchasesCount,
                formatCentsBRL(s.totalPurchasedCents),
                formatCentsBRL(s.paidCents),
                formatCentsBRL(s.pendingCents),
                s.averageDeliveryDays !== null ? `${s.averageDeliveryDays}d` : 'Sem registro',
              ])}
            />
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">Fornecedor</th>
                    <th className="px-4 py-3">Produtos Fornecidos</th>
                    <th className="px-4 py-3">Compras Reg.</th>
                    <th className="px-4 py-3">Total Adquirido</th>
                    <th className="px-4 py-3">Pago</th>
                    <th className="px-4 py-3">Pendente</th>
                    <th className="px-4 py-3">Prazo Médio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {supRows.map((s) => (
                    <tr key={s.supplier.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-stone-900">{s.supplier.tradeName}</p>
                        <p className="text-[10px] text-stone-400">
                          {s.topProducts.join(', ') || 'Sem produtos vinculados'}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-bold">{s.productsCount}</td>
                      <td className="px-4 py-3">{s.purchasesCount}</td>
                      <td className="px-4 py-3 font-bold">
                        {formatCentsBRL(s.totalPurchasedCents)}
                      </td>
                      <td className="px-4 py-3 text-emerald-700 font-bold">
                        {formatCentsBRL(s.paidCents)}
                      </td>
                      <td className="px-4 py-3 text-amber-700 font-bold">
                        {formatCentsBRL(s.pendingCents)}
                      </td>
                      <td className="px-4 py-3 text-stone-500">
                        {s.averageDeliveryDays !== null
                          ? `${s.averageDeliveryDays} dias`
                          : 'Não informado'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        delivData && (
          <>
            <ReportFilters range={range} onChange={onChangeRange} />
            <div className="flex justify-end">
              <ReportExport
                filenameBase={`analise-entregas-${range.startDate}`}
                reportTitle="Análise de Entregas e Custos Logísticos"
                periodLabel={`${range.startDate} até ${range.endDate}`}
                headers={['Transportadora/Modalidade', 'Qtd Entregas', 'Frete Cobrado', 'Custo Total']}
                rows={delivData.byCarrier.map((c) => [
                  c.name,
                  c.count,
                  `R$ ${c.chargedReais.toFixed(2)}`,
                  `R$ ${c.costReais.toFixed(2)}`,
                ])}
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              {[
                { label: 'Total Entregas', val: String(delivData.total) },
                { label: 'Concluídas', val: String(delivData.delivered) },
                { label: 'Atrasadas', val: String(delivData.delayed) },
                { label: 'Canceladas / Tent. Falha', val: `${delivData.cancelled} / ${delivData.failedAttempts}` },
                { label: 'Frete Cobrado', val: formatCentsBRL(delivData.totalChargedCents) },
                { label: 'Custo Logístico Total', val: formatCentsBRL(delivData.totalCostCents) },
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
                  Frete Cobrado vs. Custo por Transportadora/Modalidade
                </h4>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={delivData.byCarrier}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="chargedReais" name="Cobrado (R$)" fill="#103b24" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="costReais" name="Custo (R$)" fill="#e11d48" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
                <h4 className="text-sm font-extrabold text-stone-900 mb-3">
                  Custos Logísticos por Região (UF)
                </h4>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={delivData.byState}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                      <XAxis dataKey="uf" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="costReais" name="Custo Logístico (R$)" fill="#9f6d43" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
