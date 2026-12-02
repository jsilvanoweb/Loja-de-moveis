import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Download,
  History,
  Plus,
  Printer,
  X,
  XCircle,
} from 'lucide-react';
import {
  useCostCentersQuery,
  useFinanceMutationHelper,
  useFinancialAccountsQuery,
  useFinancialCategoriesQuery,
  usePayablesQuery,
} from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { supplierRepository } from '../../../services/supplierRepository';
import { useToast } from '../../../contexts/ToastContext';
import type { AccountPayableRecord } from '../../../types/finance';
import {
  exportRowsToCsv,
  openPrintableFinanceDocument,
} from '../../../utils/financePrint';

export function AccountsPayable() {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: payables = [] } = usePayablesQuery();
  const { data: accounts = [] } = useFinancialAccountsQuery();
  const { data: categories = [] } = useFinancialCategoriesQuery();
  const { data: costCenters = [] } = useCostCentersQuery();
  const suppliers = supplierRepository.getActive();

  const [statusFilter, setStatusFilter] = useState('Todas');
  const [search, setSearch] = useState('');

  // Modal baixa/pagamento
  const [settleTarget, setSettleTarget] = useState<AccountPayableRecord | null>(null);
  const [payReais, setPayReais] = useState('');
  const [discountReais, setDiscountReais] = useState('0');
  const [interestReais, setInterestReais] = useState('0');
  const [penaltyReais, setPenaltyReais] = useState('0');
  const [payAccountId, setPayAccountId] = useState(accounts[0]?.id ?? 'acc-checking-main');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payNotes, setPayNotes] = useState('');
  const [allowAdvance, setAllowAdvance] = useState(false);

  // Modal histórico
  const [historyTarget, setHistoryTarget] = useState<AccountPayableRecord | null>(null);

  // Modal nova conta
  const [createOpen, setCreateOpen] = useState(false);
  const [newDesc, setNewDesc] = useState('');
  const [newSupplierId, setNewSupplierId] = useState(suppliers[0]?.id ?? '');
  const [newCategoryId, setNewCategoryId] = useState('fcat-exp-goods');
  const [newCostCenterId, setNewCostCenterId] = useState(costCenters[0]?.id ?? 'cc-estoque');
  const [newAmount, setNewAmount] = useState('');
  const [newDueDate, setNewDueDate] = useState(new Date().toISOString().slice(0, 10));

  const today = new Date().toISOString().slice(0, 10);
  const next7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const summary = useMemo(() => {
    const open = payables.filter((p) => p.status !== 'Cancelada' && p.status !== 'Paga');
    return {
      totalToPay: open.reduce((a, p) => a + p.pendingAmountCents, 0),
      overdue: open
        .filter((p) => p.status === 'Vencida')
        .reduce((a, p) => a + p.pendingAmountCents, 0),
      dueToday: open
        .filter((p) => p.dueDate === today)
        .reduce((a, p) => a + p.pendingAmountCents, 0),
      dueNext7: open
        .filter((p) => p.dueDate >= today && p.dueDate <= next7)
        .reduce((a, p) => a + p.pendingAmountCents, 0),
      paidTotal: payables.reduce((a, p) => a + p.paidAmountCents, 0),
      installmentCount: payables.filter((p) => p.installmentGroupId).length,
    };
  }, [payables, today, next7]);

  const filtered = payables.filter((ap) => {
    if (statusFilter !== 'Todas' && ap.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        ap.description.toLowerCase().includes(q) ||
        (ap.supplierName ?? '').toLowerCase().includes(q) ||
        ap.categoryName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  async function handleConfirmSettle() {
    if (!settleTarget) return;
    try {
      await mutate.mutateAsync(() =>
        FinanceService.settlePayable({
          payableId: settleTarget.id,
          principalPaymentCents: toCents(Number(payReais.replace(',', '.'))),
          discountCents: toCents(Number(discountReais.replace(',', '.'))),
          interestCents: toCents(Number(interestReais.replace(',', '.'))),
          penaltyCents: toCents(Number(penaltyReais.replace(',', '.'))),
          accountId: payAccountId,
          date: payDate,
          methodLabel: 'Pagamento Registrado (Demo)',
          actor: 'Admin Financeiro (Demo)',
          notes: payNotes,
          allowAdvanceOverpay: allowAdvance,
        })
      );
      showToast('Pagamento registrado na obrigação e no saldo da conta!', 'success');
      setSettleTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao registrar pagamento.', 'error');
    }
  }

  async function handleCreatePayable() {
    const cents = toCents(Number(newAmount.replace(',', '.')));
    if (!newDesc.trim() || cents <= 0) {
      showToast('Informe descrição e valor válido.', 'error');
      return;
    }
    const sup = suppliers.find((s) => s.id === newSupplierId);
    const cat = categories.find((c) => c.id === newCategoryId);
    await mutate.mutateAsync(() =>
      FinanceService.savePayable({
        id: `ap-${Date.now()}`,
        idempotencyKey: `ap:manual:${Date.now()}`,
        description: newDesc.trim(),
        categoryId: newCategoryId,
        categoryName: cat?.name ?? 'Mercadorias',
        supplierId: sup?.id,
        supplierName: sup?.tradeName,
        costCenterId: newCostCenterId,
        accountId: accounts[0]?.id ?? 'acc-checking-main',
        competenceDate: today,
        issueDate: today,
        dueDate: newDueDate,
        originalAmountCents: cents,
        paidAmountCents: 0,
        pendingAmountCents: cents,
        discountCents: 0,
        interestCents: 0,
        penaltyCents: 0,
        status: newDueDate < today ? 'Vencida' : 'Pendente',
        history: [],
        createdBy: 'Admin Financeiro (Demo)',
        createdAt: new Date().toISOString(),
      })
    );
    setCreateOpen(false);
    setNewDesc('');
    setNewAmount('');
    showToast('Conta a pagar cadastrada!', 'success');
  }

  async function handleRenegotiate(ap: AccountPayableRecord) {
    const nextDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    await mutate.mutateAsync(() =>
      FinanceService.renegotiatePayable(
        ap.id,
        nextDate,
        'Prorrogação de 10 dias acordada com fornecedor',
        'Admin Financeiro (Demo)'
      )
    );
    showToast(`Vencimento renegociado para ${nextDate}.`, 'info');
  }

  async function handleCancel(ap: AccountPayableRecord) {
    try {
      await mutate.mutateAsync(() =>
        FinanceService.cancelPayable(
          ap.id,
          'Cancelamento administrativo registrado pelo operador',
          'Admin Financeiro (Demo)'
        )
      );
      showToast('Conta cancelada preservando histórico.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao cancelar.', 'error');
    }
  }

  return (
    <div className="space-y-5">
      {/* 6 Indicadores */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total a Pagar', value: formatCentsBRL(summary.totalToPay) },
          { label: 'Contas Vencidas', value: formatCentsBRL(summary.overdue), danger: summary.overdue > 0 },
          { label: 'Vencem Hoje', value: formatCentsBRL(summary.dueToday) },
          { label: 'Próximos 7 Dias', value: formatCentsBRL(summary.dueNext7) },
          { label: 'Total Pago', value: formatCentsBRL(summary.paidTotal) },
          { label: 'Títulos Parcelados', value: String(summary.installmentCount) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
          >
            <p className="text-[11px] font-bold text-stone-500">{kpi.label}</p>
            <p
              className={`text-base font-extrabold mt-1 ${
                kpi.danger ? 'text-red-700' : 'text-stone-900'
              }`}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Barra de Filtros & Ações */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar descrição ou fornecedor..."
            className="h-9 px-3 rounded-xl border border-stone-200 text-xs w-56"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
          >
            <option value="Todas">Todas situações</option>
            <option value="Pendente">Pendente</option>
            <option value="Vencida">Vencida</option>
            <option value="Parcial">Parcial</option>
            <option value="Parcelada">Parcelada</option>
            <option value="Paga">Paga</option>
            <option value="Cancelada">Cancelada</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                'contas-a-pagar-meular.csv',
                ['Descrição', 'Fornecedor', 'Categoria', 'Vencimento', 'Original', 'Pago', 'Pendente', 'Situação'],
                filtered.map((ap) => [
                  ap.description,
                  ap.supplierName || '—',
                  ap.categoryName,
                  ap.dueDate,
                  formatCentsBRL(ap.originalAmountCents),
                  formatCentsBRL(ap.paidAmountCents),
                  formatCentsBRL(ap.pendingAmountCents),
                  ap.status,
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
                title: 'Relação de Contas a Pagar',
                subtitle: `${filtered.length} títulos filtrados`,
                summaryPairs: [
                  { label: 'Total a Pagar', value: formatCentsBRL(summary.totalToPay) },
                  { label: 'Vencidas', value: formatCentsBRL(summary.overdue) },
                  { label: 'Total Pago', value: formatCentsBRL(summary.paidTotal) },
                ],
                tableHeaders: ['Descrição', 'Fornecedor', 'Vencimento', 'Pendente', 'Situação'],
                tableRows: filtered.map((ap) => [
                  ap.description,
                  ap.supplierName || '—',
                  ap.dueDate,
                  formatCentsBRL(ap.pendingAmountCents),
                  ap.status,
                ]),
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
          >
            <Printer size={14} /> Imprimir
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={14} /> Nova Conta
          </button>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Fornecedor</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Original</th>
                <th className="px-4 py-3">Pago</th>
                <th className="px-4 py-3">Pendente</th>
                <th className="px-4 py-3">Vencimento</th>
                <th className="px-4 py-3">Situação</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((ap) => (
                <tr key={ap.id}>
                  <td className="px-4 py-3 font-bold text-stone-900">{ap.description}</td>
                  <td className="px-4 py-3">{ap.supplierName || '—'}</td>
                  <td className="px-4 py-3">{ap.categoryName}</td>
                  <td className="px-4 py-3">{formatCentsBRL(ap.originalAmountCents)}</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">
                    {formatCentsBRL(ap.paidAmountCents)}
                  </td>
                  <td className="px-4 py-3 font-extrabold text-stone-900">
                    {formatCentsBRL(ap.pendingAmountCents)}
                  </td>
                  <td className="px-4 py-3 font-mono">{ap.dueDate}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ap.status === 'Paga'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ap.status === 'Vencida'
                            ? 'bg-red-100 text-red-800'
                            : ap.status === 'Parcial'
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ap.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    {ap.pendingAmountCents > 0 && ap.status !== 'Cancelada' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSettleTarget(ap);
                            setPayReais((ap.pendingAmountCents / 100).toFixed(2));
                            setDiscountReais('0');
                            setInterestReais('0');
                            setPenaltyReais('0');
                            setAllowAdvance(false);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-900 text-white font-bold cursor-pointer"
                        >
                          <CheckCircle2 size={12} /> Pagar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRenegotiate(ap)}
                          className="p-1.5 rounded-lg border border-stone-200 text-stone-600 cursor-pointer"
                          title="Renegociar (+10 dias)"
                        >
                          <CalendarClock size={13} />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setHistoryTarget(ap)}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-600 cursor-pointer"
                      title="Histórico de baixas"
                    >
                      <History size={13} />
                    </button>
                    {ap.paidAmountCents === 0 && ap.status !== 'Cancelada' && (
                      <button
                        type="button"
                        onClick={() => handleCancel(ap)}
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 cursor-pointer"
                        title="Cancelar"
                      >
                        <XCircle size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nova Conta */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Nova Conta a Pagar
              </h4>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Descrição</label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Fornecedor</label>
                  <select
                    value={newSupplierId}
                    onChange={(e) => setNewSupplierId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl border border-stone-200"
                  >
                    <option value="">Sem fornecedor</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.tradeName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Categoria</label>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl border border-stone-200"
                  >
                    {categories
                      .filter((c) => c.kind === 'expense')
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Vencimento</label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl border border-stone-200"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Centro de Custo</label>
                  <select
                    value={newCostCenterId}
                    onChange={(e) => setNewCostCenterId(e.target.value)}
                    className="w-full h-9 px-2 rounded-xl border border-stone-200"
                  >
                    {costCenters.map((cc) => (
                      <option key={cc.id} value={cc.id}>
                        {cc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCreatePayable}
                className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Salvar Conta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Baixa de Pagamento */}
      {settleTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Registrar Pagamento (Total ou Parcial)
              </h4>
              <button type="button" onClick={() => setSettleTarget(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-stone-600">
              {settleTarget.description} • Saldo pendente:{' '}
              <strong>{formatCentsBRL(settleTarget.pendingAmountCents)}</strong>
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Valor Principal (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={payReais}
                  onChange={(e) => setPayReais(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Data</label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Desconto (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={discountReais}
                  onChange={(e) => setDiscountReais(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Juros (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={interestReais}
                  onChange={(e) => setInterestReais(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Multa (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={penaltyReais}
                  onChange={(e) => setPenaltyReais(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Conta Saída</label>
                <select
                  value={payAccountId}
                  onChange={(e) => setPayAccountId(e.target.value)}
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
            <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowAdvance}
                onChange={(e) => setAllowAdvance(e.target.checked)}
                className="accent-brand-900"
              />
              Permitir valor acima do saldo como adiantamento ao fornecedor
            </label>
            <input
              type="text"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              placeholder="Observações da baixa"
              className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
            />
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
                onClick={handleConfirmSettle}
                className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Confirmar Pagamento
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
                Histórico de Baixas — {historyTarget.description}
              </h4>
              <button type="button" onClick={() => setHistoryTarget(null)}>
                <X size={18} />
              </button>
            </div>
            {historyTarget.history.length === 0 ? (
              <p className="text-xs text-stone-500">Nenhum pagamento registrado ainda.</p>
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
