import { useState, type FormEvent } from 'react';
import { Lock, Plus, Printer, Unlock } from 'lucide-react';
import {
  useCashSessionsQuery,
  useFinanceMutationHelper,
  useFinancialAccountsQuery,
} from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { useToast } from '../../../contexts/ToastContext';
import type { CashRegisterMovement, CashRegisterSession } from '../../../types/finance';
import { openPrintableFinanceDocument } from '../../../utils/financePrint';

export function CashRegisterClosing() {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: sessions = [] } = useCashSessionsQuery();
  const { data: accounts = [] } = useFinancialAccountsQuery();

  const openSession = sessions.find((s) => s.status === 'open');
  const cashAccounts = accounts.filter((a) => a.type === 'cash_physical');

  const [openInitialReais, setOpenInitialReais] = useState('1500');
  const [movType, setMovType] = useState<CashRegisterMovement['type']>('sale_cash');
  const [movDesc, setMovDesc] = useState('');
  const [movAmount, setMovAmount] = useState('');

  const [countedReais, setCountedReais] = useState('');
  const [closingNotes, setClosingNotes] = useState('');

  const [adjustSession, setAdjustSession] = useState<CashRegisterSession | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  async function handleOpenCash() {
    const accId = cashAccounts[0]?.id ?? accounts[0]?.id ?? 'acc-cash-store';
    try {
      await mutate.mutateAsync(() =>
        FinanceService.openCashSession({
          accountId: accId,
          initialBalanceCents: toCents(Number(openInitialReais.replace(',', '.'))),
          actor: 'Operador Caixa (Demo)',
        })
      );
      showToast('Caixa aberto com registro de saldo inicial!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao abrir caixa.', 'error');
    }
  }

  async function handleAddMovement(e: FormEvent) {
    e.preventDefault();
    if (!openSession) return;
    const cents = toCents(Number(movAmount.replace(',', '.')));
    if (!movDesc.trim() || cents <= 0) return;

    await mutate.mutateAsync(() =>
      FinanceService.addCashMovement({
        sessionId: openSession.id,
        type: movType,
        description: movDesc.trim(),
        amountCents: cents,
        actor: 'Operador Caixa (Demo)',
      })
    );
    setMovDesc('');
    setMovAmount('');
    showToast('Movimentação registrada no caixa atual!', 'success');
  }

  async function handleCloseCash() {
    if (!openSession) return;
    const counted = toCents(Number(countedReais.replace(',', '.')));
    await mutate.mutateAsync(() =>
      FinanceService.closeCashSession({
        sessionId: openSession.id,
        countedBalanceCents: counted,
        closingNotes: closingNotes.trim() || undefined,
        actor: 'Gerente Financeiro (Demo)',
      })
    );
    setCountedReais('');
    setClosingNotes('');
    showToast('Caixa fechado e bloqueado para edições silenciosas!', 'success');
  }

  async function handleAddAdjustment(e: FormEvent) {
    e.preventDefault();
    if (!adjustSession || !adjustReason.trim()) return;
    await mutate.mutateAsync(() =>
      FinanceService.addCashMovement({
        sessionId: adjustSession.id,
        type: 'adjustment',
        description: `Ajuste Auditável: ${adjustReason.trim()}`,
        amountCents: toCents(Number(adjustAmount.replace(',', '.'))),
        actor: 'Gerente Financeiro (Demo)',
        notes: adjustReason.trim(),
      })
    );
    setAdjustSession(null);
    setAdjustAmount('');
    setAdjustReason('');
    showToast('Ajuste formal registrado no caixa fechado.', 'info');
  }

  function printSession(s: CashRegisterSession) {
    openPrintableFinanceDocument({
      title: `Fechamento de Caixa — ${s.accountName}`,
      subtitle: `Aberto em ${new Date(s.openedAt).toLocaleString('pt-BR')} por ${s.openedBy}`,
      summaryPairs: [
        { label: 'Saldo Inicial', value: formatCentsBRL(s.initialBalanceCents) },
        { label: 'Vendas em Dinheiro', value: formatCentsBRL(s.cashSalesCents) },
        { label: 'Suprimentos', value: formatCentsBRL(s.suppliesCents) },
        { label: 'Sangrias', value: formatCentsBRL(s.withdrawalsSangriaCents) },
        { label: 'Saldo Esperado', value: formatCentsBRL(s.expectedBalanceCents) },
        {
          label: 'Saldo Conferido',
          value:
            s.countedBalanceCents !== undefined
              ? formatCentsBRL(s.countedBalanceCents)
              : 'Em aberto',
        },
      ],
      tableHeaders: ['Horário', 'Tipo', 'Descrição', 'Direção', 'Valor', 'Responsável'],
      tableRows: s.movements.map((m) => [
        m.createdAt.slice(11, 16),
        m.type,
        m.description,
        m.direction === 'in' ? 'Entrada' : 'Saída',
        formatCentsBRL(m.amountCents),
        m.actor,
      ]),
    });
  }

  return (
    <div className="space-y-6">
      {!openSession ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Unlock size={17} className="text-brand-800" />
              Abrir Novo Caixa Físico
            </h3>
            <p className="text-xs text-stone-500">
              Não há sessão aberta no momento. Informe o fundo de troco inicial.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              step="0.01"
              value={openInitialReais}
              onChange={(e) => setOpenInitialReais(e.target.value)}
              className="h-10 px-3 rounded-xl border border-stone-200 text-xs font-bold w-36"
            />
            <button
              type="button"
              onClick={handleOpenCash}
              className="px-5 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
            >
              Abrir Caixa
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-brand-200 p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                CAIXA ABERTO
              </span>
              <h3 className="text-base font-extrabold text-stone-900 mt-1">
                {openSession.accountName}
              </h3>
              <p className="text-xs text-stone-500">
                Responsável abertura: {openSession.openedBy} •{' '}
                {new Date(openSession.openedAt).toLocaleString('pt-BR')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-stone-500">Saldo Esperado Atual</p>
              <p className="text-2xl font-extrabold text-brand-900">
                {formatCentsBRL(openSession.expectedBalanceCents)}
              </p>
            </div>
          </div>

          {/* Resumo da sessão */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            {[
              { label: 'Saldo Inicial', val: openSession.initialBalanceCents },
              { label: 'Vendas Dinheiro', val: openSession.cashSalesCents },
              { label: 'Outras Entradas', val: openSession.otherIncomesCents },
              { label: 'Suprimentos', val: openSession.suppliesCents },
              { label: 'Saídas / Despesas', val: openSession.expensesOutCents },
              { label: 'Sangrias', val: openSession.withdrawalsSangriaCents },
            ].map((s) => (
              <div key={s.label} className="p-3 rounded-xl bg-stone-50 border border-stone-200">
                <p className="text-[10px] font-bold text-stone-500">{s.label}</p>
                <p className="text-sm font-extrabold text-stone-900 mt-0.5">
                  {formatCentsBRL(s.val)}
                </p>
              </div>
            ))}
          </div>

          {/* Registrar entrada, saída, sangria ou suprimento */}
          <form
            onSubmit={handleAddMovement}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-stone-100 text-xs"
          >
            <select
              value={movType}
              onChange={(e) => setMovType(e.target.value as CashRegisterMovement['type'])}
              className="h-10 px-3 rounded-xl border border-stone-200 font-bold"
            >
              <option value="sale_cash">Venda em Dinheiro (+)</option>
              <option value="other_in">Outra Entrada (+)</option>
              <option value="suprimento">Suprimento de Troco (+)</option>
              <option value="sangria">Sangria / Retirada (-)</option>
              <option value="expense_out">Despesa Pequeno Caixa (-)</option>
            </select>
            <input
              type="text"
              value={movDesc}
              onChange={(e) => setMovDesc(e.target.value)}
              placeholder="Descrição da operação"
              className="h-10 px-3 rounded-xl border border-stone-200 sm:col-span-2"
              required
            />
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                value={movAmount}
                onChange={(e) => setMovAmount(e.target.value)}
                placeholder="Valor R$"
                className="h-10 px-3 rounded-xl border border-stone-200 font-bold flex-1"
                required
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Lançar
              </button>
            </div>
          </form>

          {/* Fechamento e Conferência */}
          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-stone-800 flex items-center gap-1">
                <Lock size={14} /> Conferência & Fechamento:
              </span>
              <input
                type="number"
                step="0.01"
                value={countedReais}
                onChange={(e) => setCountedReais(e.target.value)}
                placeholder="Saldo contado (R$)"
                className="h-9 px-3 rounded-xl border border-stone-200 bg-white font-bold w-44"
              />
              <input
                type="text"
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                placeholder="Observação / justificativa"
                className="h-9 px-3 rounded-xl border border-stone-200 bg-white w-60"
              />
            </div>
            <button
              type="button"
              onClick={handleCloseCash}
              disabled={!countedReais}
              className="px-4 py-2 rounded-xl bg-stone-900 disabled:opacity-40 text-white font-bold cursor-pointer"
            >
              Fechar Caixa
            </button>
          </div>
        </div>
      )}

      {/* Histórico de Fechamentos */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-stone-200">
          <h4 className="text-sm font-extrabold text-stone-900">
            Histórico de Sessões e Fechamentos de Caixa ({sessions.length})
          </h4>
        </div>
        <div className="divide-y divide-stone-100">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-stone-900">{s.accountName}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      s.status === 'open'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {s.status === 'open' ? 'Aberto' : 'Fechado (Imutável)'}
                  </span>
                </div>
                <p className="text-stone-500 mt-0.5">
                  Aberto em {new Date(s.openedAt).toLocaleString('pt-BR')} • Esperado:{' '}
                  <strong>{formatCentsBRL(s.expectedBalanceCents)}</strong>
                  {s.countedBalanceCents !== undefined && (
                    <>
                      {' '}
                      • Conferido: <strong>{formatCentsBRL(s.countedBalanceCents)}</strong>{' '}
                      • Diferença:{' '}
                      <strong
                        className={
                          (s.differenceCents ?? 0) === 0
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        }
                      >
                        {formatCentsBRL(s.differenceCents ?? 0)}
                      </strong>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {s.status === 'closed' && (
                  <button
                    type="button"
                    onClick={() => setAdjustSession(s)}
                    className="px-3 py-1.5 rounded-lg border border-amber-200 text-amber-800 font-bold cursor-pointer"
                  >
                    Registrar Ajuste Formal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => printSession(s)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 text-stone-700 font-bold cursor-pointer"
                >
                  <Printer size={13} /> Fechamento
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {adjustSession && (
        <form
          onSubmit={handleAddAdjustment}
          className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3 text-xs"
        >
          <p className="font-extrabold text-amber-950">
            Ajuste Auditável para Caixa Fechado ({adjustSession.id})
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="number"
              step="0.01"
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(e.target.value)}
              placeholder="Valor ajuste (R$)"
              className="h-9 px-3 rounded-xl border border-stone-200 bg-white font-bold"
              required
            />
            <input
              type="text"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="Motivo obrigatório do ajuste..."
              className="h-9 px-3 rounded-xl border border-stone-200 bg-white flex-1 min-w-[200px]"
              required
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-800 text-white font-bold cursor-pointer"
            >
              Confirmar Ajuste
            </button>
            <button
              type="button"
              onClick={() => setAdjustSession(null)}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-white font-bold"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
