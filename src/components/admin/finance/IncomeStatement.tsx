import { useState } from 'react';
import { Download, Info, Printer } from 'lucide-react';
import { useDreQuery } from '../../../hooks/useFinance';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { FinanceDateRange } from '../../../types/finance';
import {
  exportRowsToCsv,
  openPrintableFinanceDocument,
} from '../../../utils/financePrint';
import { FinancePeriodBar } from './FinancePeriodBar';

interface IncomeStatementProps {
  range: FinanceDateRange;
  onChangeRange: (next: FinanceDateRange) => void;
}

export function IncomeStatement({ range, onChangeRange }: IncomeStatementProps) {
  const [regime, setRegime] = useState<'competencia' | 'caixa'>('competencia');
  const { data: lines = [] } = useDreQuery(range, regime);

  const netRev = lines.find((l) => l.code === '3')?.amountCents ?? 0;
  const netResult = lines.find((l) => l.code === '13')?.amountCents ?? 0;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-950">
        <Info size={17} className="text-amber-700 shrink-0 mt-0.5" />
        <span>
          <strong>Demonstrativo Gerencial (Não Fiscal / Não Contábil):</strong> Apresenta o desempenho econômico ({regime === 'competencia' ? 'Regime de Competência — datas dos pedidos/competências' : 'Regime de Caixa — valores efetivamente recebidos/pagos em conta'}) utilizando os registros demonstrativos da plataforma.
        </span>
      </div>

      <FinancePeriodBar range={range} onChange={onChangeRange} />

      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRegime('competencia')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              regime === 'competencia'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            Regime de Competência
          </button>
          <button
            type="button"
            onClick={() => setRegime('caixa')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              regime === 'caixa'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            Regime de Caixa
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                `dre-gerencial-${regime}-${range.startDate}.csv`,
                ['Linha', 'Valor (R$)', '% Receita Líquida'],
                lines.map((l) => [
                  l.label,
                  formatCentsBRL(l.amountCents),
                  `${l.percentOfNetRevenue}%`,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
          >
            <Download size={14} /> CSV
          </button>
          <button
            type="button"
            onClick={() =>
              openPrintableFinanceDocument({
                title: `Demonstrativo de Resultados Gerencial (Regime de ${regime === 'competencia' ? 'Competência' : 'Caixa'})`,
                subtitle: `Período de ${range.startDate} até ${range.endDate}`,
                summaryPairs: [
                  { label: 'Receita Líquida', value: formatCentsBRL(netRev) },
                  { label: 'Resultado Líquido Gerencial', value: formatCentsBRL(netResult) },
                  { label: 'Regime', value: regime === 'competencia' ? 'Competência' : 'Caixa' },
                ],
                tableHeaders: ['Estrutura Gerencial', 'Valor', '% s/ Rec. Líquida'],
                tableRows: lines.map((l) => [
                  l.label,
                  formatCentsBRL(l.amountCents),
                  `${l.percentOfNetRevenue}%`,
                ]),
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Printer size={14} /> Imprimir DRE
          </button>
        </div>
      </div>

      {/* Tabela DRE */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
            <tr>
              <th className="px-5 py-3">Conta / Linha Gerencial</th>
              <th className="px-5 py-3 text-right">Valor (R$)</th>
              <th className="px-5 py-3 text-right">% Receita Líquida</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {lines.map((line) => (
              <tr
                key={line.code}
                className={line.isSubtotal ? 'bg-brand-50/50 font-extrabold' : ''}
              >
                <td className="px-5 py-3.5 text-stone-900">{line.label}</td>
                <td
                  className={`px-5 py-3.5 text-right font-mono ${
                    line.amountCents < 0
                      ? 'text-rose-700'
                      : line.isSubtotal
                        ? 'text-brand-950 font-extrabold'
                        : 'text-stone-900'
                  }`}
                >
                  {formatCentsBRL(line.amountCents)}
                </td>
                <td className="px-5 py-3.5 text-right text-stone-600">
                  {line.percentOfNetRevenue.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
