import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  History,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  useFinanceMutationHelper,
  useFinancialAccountsQuery,
  useReceivablesQuery,
} from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { useToast } from '../../../contexts/ToastContext';
import type { AccountReceivableRecord } from '../../../types/finance';
import {
  exportRowsToCsv,
  openPrintableFinanceDocument,
} from '../../../utils/financePrint';

export function AccountsReceivable() {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: receivables = [] } = useReceivablesQuery();
  const { data: accounts = [] } = useFinancialAccountsQuery();

  const [statusFilter, setStatusFilter] = useState('Todos');
  const [search, setSearch] = useState('');

  const [settleTarget, setSettleTarget] = useState<AccountReceivableRecord | null>(null);
  const [receiveReais, setReceiveReais] = useState('');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? 'acc-checking-main');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const [reversalTarget, setReversalTarget] = useState<AccountReceivableRecord | null>(null);
  const [reversalType, setReversalType] = useState<'total' | 'parcial' | 'contestacao'>('total');
  const [reversalReais, setReversalReais] = useState('');
  const [reversalReason, setReversalReason] = useState('');

  const [historyTarget, setHistoryTarget] = useState<AccountReceivableRecord | null>(null);

  const summary = useMemo(() => {
    const active = receivables.filter(
      (r) => r.status !== 'Cancelado' && r.status !== 'Estornado'
    );
    return {
      totalReceivable: active.reduce((a, r) => a + r.pendingAmountCents, 0),
      expectedSettle: active
        .filter((r) => r.status === 'Aguardando liquidação' || r.status === 'Previsto')
        .reduce((a, r) => a + r.pendingAmountCents, 0),
      overdue: active
        .filter((r) => r.status === 'Vencido')
        .reduce((a, r) => a + r.pendingAmountCents, 0),
      receivedTotal: receivables.reduce((a, r) => a + r.receivedAmountCents, 0),
      partialCount: receivables.filter((r) => r.status === 'Parcial').length,
      awaitingSettlementCount: receivables.filter(
        (r) => r.status === 'Aguardando liquidação'
      ).length,
    };
  }, [receivables]);

  const filtered = receivables.filter((r) => {
    if (statusFilter !== 'Todos' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.customerName.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.orderNumber ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleConfirmReceive() {
    if (!settleTarget) return;
    await mutate.mutateAsync(() =>
      FinanceService.settleReceivable({
        receivableId: settleTarget.id,
        receivedNetCents: toCents(Number(receiveReais.replace(',', '.'))),
        accountId,
        date,
        methodLabel: `${settleTarget.methodLabel} — Liquidação`,
        actor: 'Admin Financeiro (Demo)',
        notes,
      })
    );
    setSettleTarget(null);
    showToast('Recebimento/liquidação registrado na conta selecionada!', 'success');
  }

  async function handleConfirmReversal() {
    if (!reversalTarget || !reversalReason.trim()) {
      showToast('Informe o motivo do estorno/contestação.', 'error');
      return;
    }
    await mutate.mutateAsync(() =>
      FinanceService.registerReceivableReversal({
        receivableId: reversalTarget.id,
        reversalType,
        amountCents: toCents(Number(reversalReais.replace(',', '.'))),
        accountId: accounts[0]?.id ?? 'acc-checking-main',
        reason: reversalReason.trim(),
        actor: 'Admin Financeiro (Demo)',
      })
    );
    setReversalTarget(null);
    setReversalReason('');
    showToast(
      'Reversão registrada preservando a transação original na auditoria.',
      'info'
    );
  }

  return (
    <div className="space-y-5">
      {/* 6 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total a Receber', value: formatCentsBRL(summary.totalReceivable) },
          { label: 'Aguardando Liquidação', value: formatCentsBRL(summary.expectedSettle) },
          { label: 'Valores Vencidos', value: formatCentsBRL(summary.overdue) },
          { label: 'Efetivamente Recebido', value: formatCentsBRL(summary.receivedTotal) },
          { label: 'Recebimentos Parciais', value: String(summary.partialCount) },
          { label: 'Repasses Operadoras', value: String(summary.awaitingSettlementCount) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
          >
            <p className="text-[11px] font-bold text-stone-500">{kpi.label}</p>
            <p className="text-base font-extrabold text-stone-900 mt-1">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Filtros e Ações */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente ou pedido..."
            className="h-9 px-3 rounded-xl border border-stone-200 text-xs w-56"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
          >
            <option value="Todos">Todas situações</option>
            <option value="Aguardando liquidação">Aguardando liquidação</option>
            <option value="Pendente">Pendente</option>
            <option value="Recebido">Recebido</option>
            <option value="Parcial">Parcial</option>
            <option value="Vencido">Vencido</option>
            <option value="Estornado">Estornado</option>
            <option value="Contestado">Contestado</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                'contas-a-receber-meular.csv',
                ['Cliente', 'Pedido', 'Pagamento', 'Original', 'Recebido', 'Pendente', 'Prev. Liquidação', 'Situação'],
                filtered.map((r) => [
                  r.customerName,
                  r.orderNumber || '—',
                  r.methodLabel,
                  formatCentsBRL(r.originalAmountCents),
                  formatCentsBRL(r.receivedAmountCents),
                  formatCentsBRL(r.pendingAmountCents),
                  r.expectedSettlementDate,
                  r.status,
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
                title: 'Relação de Contas a Receber',
                subtitle: 'Integrado aos módulos de Pedidos e Pagamentos (Demo)',
                summaryPairs: [
                  { label: 'Total a Receber', value: formatCentsBRL(summary.totalReceivable) },
                  { label: 'Recebido Líquido', value: formatCentsBRL(summary.receivedTotal) },
                  { label: 'Aguard. Liquidação', value: formatCentsBRL(summary.expectedSettle) },
                ],
                tableHeaders: ['Cliente', 'Pedido', 'Forma', 'Recebido', 'Pendente', 'Situação'],
                tableRows: filtered.map((r) => [
                  r.customerName,
                  r.orderNumber || '—',
                  r.methodLabel,
                  formatCentsBRL(r.receivedAmountCents),
                  formatCentsBRL(r.pendingAmountCents),
                  r.status,
                ]),
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Printer size={14} /> Imprimir
          </button>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Pedido</th>
                <th className="px-4 py-3">Forma</th>
                <th className="px-4 py-3">Bruto</th>
                <th className="px-4 py-3">Taxa</th>
                <th className="px-4 py-3">Recebido</th>
                <th className="px-4 py-3">Pendente</th>
                <th className="px-4 py-3">Prev. Repasse</th>
                <th className="px-4 py-3">Situação</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-bold text-stone-900">{r.customerName}</td>
                  <td className="px-4 py-3 font-mono text-brand-900 font-bold">
                    {r.orderNumber || '—'}
                  </td>
                  <td className="px-4 py-3">{r.methodLabel}</td>
                  <td className="px-4 py-3">{formatCentsBRL(r.originalAmountCents)}</td>
                  <td className="px-4 py-3 text-rose-600">
                    -{formatCentsBRL(r.feeCents)}
                  </td>
                  <td className="px-4 py-3 text-emerald-700 font-bold">
                    {formatCentsBRL(r.receivedAmountCents)}
                  </td>
                  <td className="px-4 py-3 font-extrabold text-stone-900">
                    {formatCentsBRL(r.pendingAmountCents)}
                  </td>
                  <td className="px-4 py-3 font-mono">{r.expectedSettlementDate}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.status === 'Recebido'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.status === 'Aguardando liquidação'
                            ? 'bg-sky-100 text-sky-800'
                            : r.status === 'Estornado' || r.status === 'Contestado'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    {r.pendingAmountCents > 0 &&
                      r.status !== 'Cancelado' &&
                      r.status !== 'Estornado' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSettleTarget(r);
                            setReceiveReais((r.pendingAmountCents / 100).toFixed(2));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-900 text-white font-bold cursor-pointer"
                        >
                          <CheckCircle2 size={12} /> Liquidar / Baixar
                        </button>
                      )}
                    {r.receivedAmountCents > 0 && r.status !== 'Estornado' && (
                      <button
                        type="button"
                        onClick={() => {
                          setReversalTarget(r);
                          setReversalReais((r.receivedAmountCents / 100).toFixed(2));
                        }}
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 cursor-pointer"
                        title="Registrar Estorno / Contestação"
                      >
                        <RotateCcw size={13} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setHistoryTarget(r)}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-600 cursor-pointer"
                      title="Histórico"
                    >
                      <History size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Liquidação / Recebimento */}
      {settleTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Registrar Recebimento / Liquidação
              </h4>
              <button type="button" onClick={() => setSettleTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-stone-600">
              {settleTarget.description} • Saldo pendente:{' '}
              <strong>{formatCentsBRL(settleTarget.pendingAmountCents)}</strong>
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Valor Líquido Recebido (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={receiveReais}
                  onChange={(e) => setReceiveReais(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Data</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Conta Destino</label>
                  <select
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full h-9 px-2 rounded-xl border border-stone-200"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observação do repasse / recebimento"
                className="w-full h-9 px-3 rounded-xl border border-stone-200"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSettleTarget(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReceive}
                className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Confirmar Recebimento
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Estorno / Reembolso */}
      {reversalTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-red-700">
                Registrar Estorno / Contestação (Demo)
              </h4>
              <button type="button" onClick={() => setReversalTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-stone-600">
              A transação original será preservada integralmente; será gravado um lançamento de reversão vinculado para auditoria.
            </p>
            <div className="space-y-3 text-xs">
              <select
                value={reversalType}
                onChange={(e) =>
                  setReversalType(e.target.value as 'total' | 'parcial' | 'contestacao')
                }
                className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
              >
                <option value="total">Reembolso / Estorno Total</option>
                <option value="parcial">Reembolso Parcial</option>
                <option value="contestacao">Contestação (Chargeback)</option>
              </select>
              <input
                type="number"
                step="0.01"
                value={reversalReais}
                onChange={(e) => setReversalReais(e.target.value)}
                placeholder="Valor da reversão"
                className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
              />
              <textarea
                rows={2}
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                placeholder="Motivo obrigatório do estorno..."
                className="w-full p-3 rounded-xl border border-stone-200"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReversalTarget(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReversal}
                className="px-5 py-2 rounded-xl bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                Confirmar Reversão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Histórico */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Histórico — {historyTarget.description}
              </h4>
              <button type="button" onClick={() => setHistoryTarget(null)}>
                <X size={18} />
              </button>
            </div>
            {historyTarget.history.length === 0 ? (
              <p className="text-xs text-stone-500">
                Nenhuma liquidação recebida em conta até o momento.
              </p>
            ) : (
              <div className="space-y-2">
                {historyTarget.history.map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-xl border border-stone-200 bg-stone-50 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-bold text-stone-900">
                      <span>{h.date} • {h.methodLabel}</span>
                      <span>{formatCentsBRL(h.amountCents)}</span>
                    </div>
                    <p className="text-stone-500">
                      Conta: {h.accountName} • Responsável: {h.actor}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
