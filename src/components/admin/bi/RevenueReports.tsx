import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { useRevenueReportQuery } from '../../../hooks/useBi';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { BiDateRange } from '../../../types/bi';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface RevenueReportsProps {
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

const COLORS = ['#103b24', '#0284c7', '#e5b528', '#ea580c', '#7c3aed', '#64748b'];

export function RevenueReports({ range, onChangeRange }: RevenueReportsProps) {
  const { data } = useRevenueReportQuery(range);

  if (!data) return null;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 flex items-start gap-3 text-xs text-stone-700">
        <Info size={17} className="text-brand-800 shrink-0 mt-0.5" />
        <span>
          <strong>Faturamento vs. Fluxo de Caixa:</strong> Este relatório utiliza exatamente os mesmos conceitos da Etapa 14, separando <strong>Vendas Realizadas (Competência)</strong>, <strong>Pagamentos Aprovados (Líquidos de taxas)</strong> e <strong>Valores Efetivamente Recebidos em Conta</strong>.
        </span>
      </div>

      <ReportFilters range={range} onChange={onChangeRange} />

      <div className="flex justify-end">
        <ReportExport
          filenameBase={`faturamento-${range.startDate}`}
          reportTitle="Relatório de Faturamento por Dimensões"
          periodLabel={`${range.startDate} até ${range.endDate}`}
          summaryPairs={[
            { label: 'Faturamento Bruto', value: formatCentsBRL(data.grossRevenueCents) },
            { label: 'Descontos', value: formatCentsBRL(data.discountsCents) },
            { label: 'Receita Líquida', value: formatCentsBRL(data.netRevenueCents) },
            { label: 'Pagamentos Aprovados Líq.', value: formatCentsBRL(data.approvedPaymentsNetCents) },
            { label: 'Efetivamente Recebido', value: formatCentsBRL(data.effectiveReceivedInAccountCents) },
          ]}
          headers={['Categoria', 'Faturamento']}
          rows={data.byCategory.map((c) => [c.name, formatCentsBRL(c.cents)])}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Faturamento Bruto', value: data.grossRevenueCents },
          { label: '(-) Descontos Concedidos', value: -data.discountsCents },
          { label: '(-) Devoluções', value: -data.returnsCents },
          { label: '(=) Receita Líquida', value: data.netRevenueCents },
          { label: 'Vendas Canceladas (Excluídas)', value: data.cancelledValueCents },
          { label: 'Pagamentos Aprovados (Líq.)', value: data.approvedPaymentsNetCents },
          { label: 'Efetivamente Recebido em Conta', value: data.effectiveReceivedInAccountCents },
          { label: 'Qtd. Pedidos Cancelados', valueText: String(data.cancelledCount) },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
          >
            <p className="text-[11px] font-bold text-stone-500">{card.label}</p>
            <p className="text-lg font-extrabold text-stone-900 mt-1">
              {card.valueText ?? formatCentsBRL(card.value ?? 0)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Faturamento por Categoria (R$)
          </h4>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" name="Faturamento (R$)" fill="#103b24" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Faturamento por Canal e Forma de Pagamento
          </h4>
          <div className="grid grid-cols-2 gap-3 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.byChannel} dataKey="value" nameKey="name" outerRadius={68}>
                  {data.byChannel.map((e, i) => (
                    <Cell key={e.name} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.byPayment} dataKey="value" nameKey="name" outerRadius={68}>
                  {data.byPayment.map((e, i) => (
                    <Cell key={e.name} fill={COLORS[(i + 2) % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
