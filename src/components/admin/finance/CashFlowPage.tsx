import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  useCashFlowQuery,
  useFinancialAccountsQuery,
} from '../../../hooks/useFinance';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { FinanceDateRange } from '../../../types/finance';
import {
  exportRowsToCsv,
  openPrintableFinanceDocument,
} from '../../../utils/financePrint';
import { FinancePeriodBar } from './FinancePeriodBar';

interface CashFlowPageProps {
  range: FinanceDateRange;
  onChangeRange: (next: FinanceDateRange) => void;
}

export function CashFlowPage({ range, onChangeRange }: CashFlowPageProps) {
  const [mode, setMode] = useState<'realized' | 'projected'>('projected');
  const [accountFilter, setAccountFilter] = useState('all');

  const { data: accounts = [] } = useFinancialAccountsQuery();
  const { data: snapshot, isLoading } = useCashFlowQuery(
    range,
    mode,
    accountFilter
  );

  function handleExportCsv() {
    if (!snapshot) return;
    exportRowsToCsv(
      `fluxo-de-caixa-${mode}-${range.startDate}.csv`,
      [
        'Data',
        'Descrição',
        'Tipo',
        'Categoria',
        'Conta',
        'Valor (R$)',
        'Situação',
        'Saldo Acumulado (R$)',
        'Origem',
      ],
      snapshot.rows.map((r) => [
        r.date,
        r.description,
        r.movementTypeLabel,
        r.categoryName,
        r.accountName,
        formatCentsBRL(r.direction === 'out' ? -r.amountCents : r.amountCents),
        r.statusLabel,
        formatCentsBRL(r.accumulatedBalanceCents),
        r.originLabel,
      ])
    );
  }

  function handlePrint() {
    if (!snapshot) return;
    openPrintableFinanceDocument({
      title: `Relatório de Fluxo de Caixa (${mode === 'realized' ? 'Realizado' : 'Realizado + Projetado'})`,
      subtitle: `Período de ${range.startDate} até ${range.endDate}`,
      summaryPairs: [
        { label: 'Saldo Inicial', value: formatCentsBRL(snapshot.openingBalanceCents) },
        { label: 'Entradas Realizadas', value: formatCentsBRL(snapshot.realizedInCents) },
        { label: 'Saídas Realizadas', value: formatCentsBRL(snapshot.realizedOutCents) },
        { label: 'Entradas Previstas', value: formatCentsBRL(snapshot.projectedInCents) },
        { label: 'Saldo Disponível Atual', value: formatCentsBRL(snapshot.availableBalanceCents) },
        { label: 'Saldo Projetado', value: formatCentsBRL(snapshot.projectedBalanceCents) },
      ],
      tableHeaders: ['Data', 'Descrição', 'Tipo', 'Conta', 'Valor', 'Situação', 'Saldo Acum.'],
      tableRows: snapshot.rows.map((r) => [
        r.date,
        r.description,
        r.movementTypeLabel,
        r.accountName,
        `${r.direction === 'out' ? '-' : '+'} ${formatCentsBRL(r.amountCents)}`,
        r.statusLabel,
        formatCentsBRL(r.accumulatedBalanceCents),
      ]),
    });
  }

  return (
    <div className="space-y-5">
      <FinancePeriodBar range={range} onChange={onChangeRange} />

      {/* Controles Realizado vs Projetado & Conta */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('realized')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              mode === 'realized'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            Somente Fluxo Realizado
          </button>
          <button
            type="button"
            onClick={() => setMode('projected')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              mode === 'projected'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700'
            }`}
          >
            Realizado + Fluxo Projetado
          </button>

          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold"
          >
            <option value="all">Todas as contas ativas</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <Download size={14} />
            CSV
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Printer size={14} />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* 8 Indicadores do Fluxo de Caixa */}
      {snapshot && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Saldo Inicial (Base Contas)', value: snapshot.openingBalanceCents },
            { label: 'Entradas Realizadas', value: snapshot.realizedInCents, tone: 'text-emerald-700' },
            { label: 'Saídas Realizadas', value: snapshot.realizedOutCents, tone: 'text-rose-700' },
            { label: 'Entradas Previstas', value: snapshot.projectedInCents, tone: 'text-sky-700' },
            { label: 'Saídas Previstas', value: snapshot.projectedOutCents, tone: 'text-amber-700' },
            { label: 'Saldo Acumulado (Período)', value: snapshot.accumulatedBalanceCents },
            { label: 'Saldo Disponível Atual', value: snapshot.availableBalanceCents, tone: 'text-emerald-800' },
            { label: 'Saldo Projetado Final', value: snapshot.projectedBalanceCents, tone: 'text-brand-900' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
            >
              <p className="text-[11px] font-bold text-stone-500">{stat.label}</p>
              <p className={`text-lg font-extrabold mt-1 ${stat.tone ?? 'text-stone-900'}`}>
                {formatCentsBRL(stat.value)}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tabela completa */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Conta</th>
                <th className="px-4 py-3">Valor</th>
                <th className="px-4 py-3">Situação</th>
                <th className="px-4 py-3">Saldo Acum.</th>
                <th className="px-4 py-3">Origem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-stone-400">
                    Carregando movimentações...
                  </td>
                </tr>
              ) : !snapshot || snapshot.rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-stone-400">
                    Nenhuma movimentação registrada no filtro selecionado.
                  </td>
                </tr>
              ) : (
                snapshot.rows.map((row) => (
                  <tr key={row.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 whitespace-nowrap font-mono">{row.date}</td>
                    <td className="px-4 py-3 font-semibold text-stone-900">
                      {row.description}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          row.direction === 'in'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {row.movementTypeLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">{row.categoryName}</td>
                    <td className="px-4 py-3 text-stone-500">{row.accountName}</td>
                    <td
                      className={`px-4 py-3 whitespace-nowrap font-extrabold ${
                        row.direction === 'in' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {row.direction === 'out' ? '-' : '+'} {formatCentsBRL(row.amountCents)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          row.isRealized
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {row.statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-bold text-stone-900">
                      {formatCentsBRL(row.accumulatedBalanceCents)}
                    </td>
                    <td className="px-4 py-3 text-stone-500">{row.originLabel}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
