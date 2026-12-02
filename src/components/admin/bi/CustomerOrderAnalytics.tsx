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
import { ShieldCheck } from 'lucide-react';
import {
  useCustomerAnalyticsQuery,
  useOrderAnalyticsQuery,
} from '../../../hooks/useBi';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { BiDateRange, RfmSegmentGroup } from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface CustomerOrderAnalyticsProps {
  mode: 'customers' | 'orders';
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

const SEGMENTS: ('Todos' | RfmSegmentGroup)[] = [
  'Todos',
  'Clientes VIP',
  'Clientes Recorrentes',
  'Novos Clientes',
  'Em Risco de Inatividade',
  'Clientes Inativos',
];

export function CustomerOrderAnalytics({
  mode,
  range,
  onChangeRange,
}: CustomerOrderAnalyticsProps) {
  const { data: custData } = useCustomerAnalyticsQuery();
  const { data: orderData } = useOrderAnalyticsQuery(range);
  const [segmentFilter, setSegmentFilter] = useState<'Todos' | RfmSegmentGroup>('Todos');

  const custRows = (custData?.rows ?? []).filter(
    (r) => segmentFilter === 'Todos' || r.segment === segmentFilter
  );

  return (
    <div className="space-y-5">
      {mode === 'customers' && custData ? (
        <>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-2.5 text-xs text-emerald-950">
            <ShieldCheck size={17} className="text-emerald-700 shrink-0" />
            <span>
              <strong>Privacidade em Relatórios (LGPD):</strong> Esta análise RFM exibe apenas nome comercial/cidade e comportamento transacional, ocultando CPF, telefone e e-mail completo.
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            {[
              { label: 'Total Cadastrados', val: custData.totalRegistered },
              { label: 'Com Compras Válidas', val: custData.activeWithOrders },
              { label: 'Recorrentes (2+ pedidos)', val: custData.recurringCount },
              { label: 'Compras Recentes (30d)', val: custData.recentBuyersCount },
              { label: 'Inativos / Sem Compra', val: custData.inactiveCount },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
              >
                <p className="text-[11px] font-bold text-stone-500">{k.label}</p>
                <p className="text-xl font-extrabold text-stone-900 mt-1">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {SEGMENTS.map((seg) => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => setSegmentFilter(seg)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    segmentFilter === seg
                      ? 'bg-brand-900 text-white'
                      : 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {seg}
                </button>
              ))}
            </div>
            <ReportExport
              filenameBase="inteligencia-clientes-rfm"
              reportTitle="Análise de Clientes & Segmentação RFM"
              periodLabel="Histórico consolidado"
              headers={[
                'Cliente',
                'Cidade/UF',
                'Pedidos',
                'Total Comprado',
                'Ticket Médio',
                'Última Compra',
                'RFM (R/F/M)',
                'Segmento',
              ]}
              rows={custRows.map((c) => [
                c.displayName,
                c.cityState,
                c.ordersCount,
                formatCentsBRL(c.totalSpentCents),
                formatCentsBRL(c.averageTicketCents),
                c.lastOrderDate || 'Nunca comprou',
                `${c.recencyScore}/${c.frequencyScore}/${c.monetaryScore}`,
                c.segment,
              ])}
            />
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Localidade</th>
                    <th className="px-4 py-3">Pedidos</th>
                    <th className="px-4 py-3">Total Comprado</th>
                    <th className="px-4 py-3">Ticket Médio</th>
                    <th className="px-4 py-3">Última Compra</th>
                    <th className="px-4 py-3">Score RFM</th>
                    <th className="px-4 py-3">Segmento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {custRows.map((c) => (
                    <tr key={c.customerId}>
                      <td className="px-4 py-3 font-bold text-stone-900">{c.displayName}</td>
                      <td className="px-4 py-3 text-stone-500">{c.cityState}</td>
                      <td className="px-4 py-3 font-bold">{c.ordersCount}</td>
                      <td className="px-4 py-3 font-extrabold text-emerald-700">
                        {formatCentsBRL(c.totalSpentCents)}
                      </td>
                      <td className="px-4 py-3">{formatCentsBRL(c.averageTicketCents)}</td>
                      <td className="px-4 py-3 font-mono">
                        {c.lastOrderDate || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold">
                        R{c.recencyScore} • F{c.frequencyScore} • M{c.monetaryScore}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-900 text-[10px] font-bold">
                          {c.segment}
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
        orderData && (
          <>
            <ReportFilters range={range} onChange={onChangeRange} />
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
              {[
                { label: 'Pedidos Recebidos', val: String(orderData.total) },
                { label: 'Confirmados', val: String(orderData.confirmed) },
                { label: 'Em Preparação / Envio', val: `${orderData.inPreparation + orderData.shipped}` },
                { label: 'Entregues / Cancelados', val: `${orderData.delivered} / ${orderData.cancelled}` },
                {
                  label: 'Ticket Médio / Prazo Méd.',
                  val: `${formatCentsBRL(orderData.avgOrderValueCents)} • ${orderData.avgDeliveryDays !== null ? `${orderData.avgDeliveryDays}d` : 'N/D'}`,
                },
              ].map((k) => (
                <div
                  key={k.label}
                  className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
                >
                  <p className="text-[11px] font-bold text-stone-500">{k.label}</p>
                  <p className="text-lg font-extrabold text-stone-900 mt-1">{k.val}</p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-stone-900">
                  Distribuição Operacional por Situação do Pedido
                </h4>
                <ReportExport
                  filenameBase={`analise-pedidos-${range.startDate}`}
                  reportTitle="Análise Operacional de Pedidos"
                  periodLabel={`${range.startDate} até ${range.endDate}`}
                  headers={['Situação', 'Quantidade']}
                  rows={orderData.byStatus.map((s) => [s.name, s.value])}
                />
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={orderData.byStatus}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="value" name="Pedidos" fill="#103b24" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
