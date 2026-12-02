import { useState, type FormEvent } from 'react';
import { ArrowRightLeft, Landmark, Plus, ShieldCheck } from 'lucide-react';
import {
  useFinanceMutationHelper,
  useFinancialAccountsQuery,
  useTransfersQuery,
} from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { useToast } from '../../../contexts/ToastContext';
import type { FinancialAccountType } from '../../../types/finance';

interface FinancialAccountsTransfersProps {
  mode: 'accounts' | 'transfers';
}

const ACCOUNT_TYPE_LABELS: Record<FinancialAccountType, string> = {
  cash_physical: 'Caixa Físico',
  checking: 'Conta Corrente',
  savings: 'Conta Poupança',
  digital_wallet: 'Carteira Digital',
  payment_gateway: 'Intermediador de Pagamentos',
  custom: 'Conta Personalizada',
};

export function FinancialAccountsTransfers({ mode }: FinancialAccountsTransfersProps) {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: accounts = [] } = useFinancialAccountsQuery();
  const { data: transfers = [] } = useTransfersQuery();

  // Nova conta
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<FinancialAccountType>('checking');
  const [accInst, setAccInst] = useState('');
  const [accInitial, setAccInitial] = useState('0');
  const [accColor, setAccColor] = useState('#103b24');
  const [accNotes, setAccNotes] = useState('');

  // Nova transferência
  const [fromId, setFromId] = useState(accounts[1]?.id ?? accounts[0]?.id ?? '');
  const [toId, setToId] = useState(accounts[0]?.id ?? '');
  const [trfAmount, setTrfAmount] = useState('');
  const [trfFee, setTrfFee] = useState('0');
  const [trfDate, setTrfDate] = useState(new Date().toISOString().slice(0, 10));
  const [trfDesc, setTrfDesc] = useState('');

  const consolidatedCents = accounts
    .filter((a) => a.status === 'active')
    .reduce((acc, a) => acc + a.currentBalanceCents, 0);

  async function handleCreateAccount(e: FormEvent) {
    e.preventDefault();
    if (!accName.trim()) {
      showToast('Informe o nome da conta financeira.', 'error');
      return;
    }
    await mutate.mutateAsync(() =>
      FinanceService.saveAccount({
        id: `acc-${Date.now()}`,
        name: accName.trim(),
        type: accType,
        institution: accInst.trim() || 'Instituição Demonstrativa',
        initialBalanceCents: toCents(Number(accInitial.replace(',', '.'))),
        startDate: new Date().toISOString().slice(0, 10),
        color: accColor,
        notes: accNotes.trim(),
        status: 'active',
        createdAt: new Date().toISOString(),
      })
    );
    setAccName('');
    setAccInst('');
    setAccNotes('');
    setAccInitial('0');
    showToast('Conta financeira cadastrada sem credenciais bancárias!', 'success');
  }

  async function handleCreateTransfer(e: FormEvent) {
    e.preventDefault();
    try {
      await mutate.mutateAsync(() =>
        FinanceService.createTransfer({
          fromAccountId: fromId,
          toAccountId: toId,
          amountCents: toCents(Number(trfAmount.replace(',', '.'))),
          feeCents: toCents(Number(trfFee.replace(',', '.'))),
          date: trfDate,
          description: trfDesc || 'Transferência entre contas internas',
          actor: 'Admin Financeiro (Demo)',
        })
      );
      setTrfAmount('');
      setTrfFee('0');
      setTrfDesc('');
      showToast(
        'Transferência registrada! Saldos atualizados sem impactar receitas/despesas operacionais.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao transferir.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-emerald-950">
          <ShieldCheck size={17} className="text-emerald-700 shrink-0 mt-0.5" />
          <span>
            <strong>Segurança Bancária:</strong> Contas financeiras são apenas espelhos gerenciais demonstrativos — nunca solicitamos nem armazenamos senhas, tokens ou credenciais reais.
          </span>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-bold text-emerald-800">Saldo Consolidado (Ativas)</p>
          <p className="text-lg font-extrabold text-emerald-950">
            {formatCentsBRL(consolidatedCents)}
          </p>
        </div>
      </div>

      {mode === 'accounts' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {accounts.map((acc) => (
              <article
                key={acc.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span
                    style={{ backgroundColor: acc.color }}
                    className="w-8 h-8 rounded-xl text-white flex items-center justify-center"
                  >
                    <Landmark size={16} />
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      mutate.mutate(() =>
                        FinanceService.saveAccount({
                          ...acc,
                          status: acc.status === 'active' ? 'inactive' : 'active',
                        })
                      )
                    }
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      acc.status === 'active'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    {acc.status === 'active' ? 'Ativa' : 'Inativa'}
                  </button>
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase text-stone-400">
                    {ACCOUNT_TYPE_LABELS[acc.type]}
                  </span>
                  <h4 className="text-sm font-extrabold text-stone-900 mt-0.5">
                    {acc.name}
                  </h4>
                  <p className="text-[11px] text-stone-500">{acc.institution}</p>
                </div>

                <div className="pt-2 border-t border-stone-100">
                  <p className="text-[11px] text-stone-400">Saldo Disponível</p>
                  <p className="text-lg font-extrabold text-stone-900">
                    {formatCentsBRL(acc.currentBalanceCents)}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <form
            onSubmit={handleCreateAccount}
            className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-stone-900">
              Nova Conta Financeira
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <input
                type="text"
                value={accName}
                onChange={(e) => setAccName(e.target.value)}
                placeholder="Nome da conta *"
                className="h-10 px-3 rounded-xl border border-stone-200 font-semibold lg:col-span-2"
                required
              />
              <select
                value={accType}
                onChange={(e) => setAccType(e.target.value as FinancialAccountType)}
                className="h-10 px-3 rounded-xl border border-stone-200"
              >
                {Object.entries(ACCOUNT_TYPE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={accInst}
                onChange={(e) => setAccInst(e.target.value)}
                placeholder="Instituição (ex: Banco Demo)"
                className="h-10 px-3 rounded-xl border border-stone-200"
              />
              <input
                type="number"
                step="0.01"
                value={accInitial}
                onChange={(e) => setAccInitial(e.target.value)}
                placeholder="Saldo inicial (R$)"
                className="h-10 px-3 rounded-xl border border-stone-200 font-bold"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <label className="font-bold text-stone-600">Cor:</label>
                <input
                  type="color"
                  value={accColor}
                  onChange={(e) => setAccColor(e.target.value)}
                  className="w-8 h-8 rounded border border-stone-200"
                />
                <input
                  type="text"
                  value={accNotes}
                  onChange={(e) => setAccNotes(e.target.value)}
                  placeholder="Observações gerenciais"
                  className="h-9 px-3 rounded-xl border border-stone-200 w-64"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                <Plus size={14} /> Cadastrar Conta
              </button>
            </div>
          </form>
        </>
      ) : (
        <>
          <form
            onSubmit={handleCreateTransfer}
            className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <ArrowRightLeft size={17} className="text-brand-800" />
              Transferência Entre Contas Internas
            </h3>
            <p className="text-xs text-stone-500">
              Diminui o saldo da conta de origem, aumenta a de destino e separa eventuais taxas bancárias sem gerar receitas/despesas operacionais duplicadas.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
              <div className="lg:col-span-2">
                <label className="block font-bold mb-1">Conta Origem</label>
                <select
                  value={fromId}
                  onChange={(e) => setFromId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-200"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatCentsBRL(a.currentBalanceCents)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="block font-bold mb-1">Conta Destino</label>
                <select
                  value={toId}
                  onChange={(e) => setToId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-200"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatCentsBRL(a.currentBalanceCents)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={trfAmount}
                  onChange={(e) => setTrfAmount(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
                  required
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Taxa (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={trfFee}
                  onChange={(e) => setTrfFee(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-200"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="date"
                  value={trfDate}
                  onChange={(e) => setTrfDate(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-stone-200"
                />
                <input
                  type="text"
                  value={trfDesc}
                  onChange={(e) => setTrfDesc(e.target.value)}
                  placeholder="Descrição da transferência"
                  className="h-9 px-3 rounded-xl border border-stone-200 w-72"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                <ArrowRightLeft size={14} /> Executar Transferência
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-stone-200">
              <h4 className="text-sm font-extrabold text-stone-900">
                Histórico de Transferências ({transfers.length})
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
                  <tr>
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3">Origem</th>
                    <th className="px-4 py-3">Destino</th>
                    <th className="px-4 py-3">Descrição</th>
                    <th className="px-4 py-3">Valor</th>
                    <th className="px-4 py-3">Taxa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {transfers.map((trf) => (
                    <tr key={trf.id}>
                      <td className="px-4 py-3 font-mono">{trf.date}</td>
                      <td className="px-4 py-3">{trf.fromAccountName}</td>
                      <td className="px-4 py-3 font-semibold text-stone-900">
                        {trf.toAccountName}
                      </td>
                      <td className="px-4 py-3 text-stone-500">{trf.description}</td>
                      <td className="px-4 py-3 font-extrabold text-brand-900">
                        {formatCentsBRL(trf.amountCents)}
                      </td>
                      <td className="px-4 py-3 text-rose-600">
                        {formatCentsBRL(trf.feeCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
