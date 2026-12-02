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
import { useBiProfitabilityQuery } from '../../../hooks/useBi';
import { formatCentsBRL, fromCents } from '../../../services/installmentCalculator';
import type { BiDateRange } from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface ProfitabilityReportsProps {
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

const DIMENSIONS: {
  id: 'product' | 'category' | 'order' | 'customer' | 'channel';
  label: string;
}[] = [
  { id: 'product', label: 'Por Produto' },
  { id: 'category', label: 'Por Categoria' },
  { id: 'order', label: 'Por Pedido' },
  { id: 'customer', label: 'Por Cliente' },
  { id: 'channel', label: 'Por Canal de Venda' },
];

export function ProfitabilityReports({
  range,
  onChangeRange,
}: ProfitabilityReportsProps) {
  const [dimension, setDimension] = useState<
    'product' | 'category' | 'order' | 'customer' | 'channel'
  >('product');

  const { data: rows = [] } = useBiProfitabilityQuery(range, dimension);

  return (
    <div className="space-y-5">
      <ReportFilters range={range} onChange={onChangeRange} />

      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {DIMENSIONS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDimension(d.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                dimension === d.id
                  ? 'bg-brand-900 text-white'
                  : 'bg-stone-100 text-stone-700'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <ReportExport
          filenameBase={`rentabilidade-${dimension}-${range.startDate}`}
          reportTitle={`Análise de Rentabilidade (${DIMENSIONS.find((d) => d.id === dimension)?.label})`}
          periodLabel={`${range.startDate} até ${range.endDate}`}
          headers={[
            'Item / Dimensão',
            'Receita Líquida',
            'Custo Mercadoria',
            'Taxas + Logística',
            'Lucro Bruto',
            'Margem Contrib.',
            'Margem Bruta %',
          ]}
          rows={rows.map((r) => [
            r.label,
            formatCentsBRL(r.netRevenueCents),
            formatCentsBRL(r.costCents),
            formatCentsBRL(r.feesAndLogisticsCents),
            formatCentsBRL(r.grossProfitCents),
            formatCentsBRL(r.contributionCents),
            `${r.marginPercent}%`,
          ])}
        />
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
        <h4 className="text-sm font-extrabold text-stone-900 mb-3">
          Comparativo de Receita Líquida vs. Margem de Contribuição
        </h4>
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows.slice(0, 8).map((r) => ({
                name: r.label.slice(0, 18),
                receita: fromCents(r.netRevenueCents),
                contribuicao: fromCents(r.contributionCents),
              }))}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="receita" name="Receita Líquida (R$)" fill="#103b24" radius={[6, 6, 0, 0]} />
              <Bar dataKey="contribuicao" name="Contribuição (R$)" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Item / Segmento</th>
                <th className="px-4 py-3">Receita Líquida</th>
                <th className="px-4 py-3">CMV Histórico</th>
                <th className="px-4 py-3">Taxas + Logística</th>
                <th className="px-4 py-3">Lucro Bruto</th>
                <th className="px-4 py-3">Margem Contribuição</th>
                <th className="px-4 py-3">Margem %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">{r.label}</p>
                    <p className="text-[10px] text-stone-400">{r.subLabel}</p>
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {formatCentsBRL(r.netRevenueCents)}
                  </td>
                  <td className="px-4 py-3 text-stone-600">{formatCentsBRL(r.costCents)}</td>
                  <td className="px-4 py-3 text-rose-600">
                    -{formatCentsBRL(r.feesAndLogisticsCents)}
                  </td>
                  <td className="px-4 py-3 font-bold text-emerald-700">
                    {formatCentsBRL(r.grossProfitCents)}
                  </td>
                  <td className="px-4 py-3 font-extrabold text-brand-900">
                    {formatCentsBRL(r.contributionCents)}
                  </td>
                  <td className="px-4 py-3 font-bold">{r.marginPercent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
