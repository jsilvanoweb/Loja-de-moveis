import { useState, type FormEvent } from 'react';
import {
  FileText,
  Plus,
  Printer,
  Repeat,
  Split,
} from 'lucide-react';
import {
  useCostCentersQuery,
  useFinanceMutationHelper,
  useFinancialAccountsQuery,
  useFinancialCategoriesQuery,
  useManualTransactionsQuery,
} from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { customerRepository } from '../../../services/customerRepository';
import { supplierRepository } from '../../../services/supplierRepository';
import { useToast } from '../../../contexts/ToastContext';
import type {
  CostCenterSplit,
  RecurrenceFrequency,
  TransactionStatus,
} from '../../../types/finance';
import type { StorePaymentMethodCode } from '../../../types/payment';
import { openPrintableFinanceDocument } from '../../../utils/financePrint';

interface IncomeExpenseManagementProps {
  kind: 'income' | 'expense';
}

export function IncomeExpenseManagement({ kind }: IncomeExpenseManagementProps) {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: accounts = [] } = useFinancialAccountsQuery();
  const { data: categories = [] } = useFinancialCategoriesQuery();
  const { data: costCenters = [] } = useCostCentersQuery();
  const { data: manualTxs = [] } = useManualTransactionsQuery();

  const customers = customerRepository.getAll();
  const suppliers = supplierRepository.getActive();
  const filteredCategories = categories.filter((c) => c.kind === kind && c.active);
  const entries = manualTxs.filter((t) => t.type === kind);

  const today = new Date().toISOString().slice(0, 10);

  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(filteredCategories[0]?.id ?? '');
  const [entityId, setEntityId] = useState('');
  const [amountReais, setAmountReais] = useState('');
  const [competenceDate, setCompetenceDate] = useState(today);
  const [issueDate, setIssueDate] = useState(today);
  const [dueDate, setDueDate] = useState(today);
  const [settlementDate, setSettlementDate] = useState(today);
  const [methodCode, setMethodCode] = useState<StorePaymentMethodCode | 'outro'>('pix');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? 'acc-checking-main');
  const [costCenterId, setCostCenterId] = useState(costCenters[0]?.id ?? 'cc-admin');
  const [documentNumber, setDocumentNumber] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<TransactionStatus>('pago_recebido');

  // Rateio opcional
  const [useSplit, setUseSplit] = useState(false);
  const [splitSecondCenterId, setSplitSecondCenterId] = useState(costCenters[1]?.id ?? 'cc-comercial');
  const [splitFirstPercent, setSplitFirstPercent] = useState(50);

  // Recorrência opcional
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('monthly');
  const [customDays, setCustomDays] = useState(30);

  // Parcelamento opcional para despesas/receitas
  const [isInstallment, setIsInstallment] = useState(false);
  const [installmentsCount, setInstallmentsCount] = useState(3);
  const [intervalDays, setIntervalDays] = useState(30);

  const amountCents = toCents(Number(amountReais.replace(',', '.')));
  const effectiveCategory =
    filteredCategories.find((c) => c.id === categoryId) ?? filteredCategories[0];
  const effectiveAccount = accounts.find((a) => a.id === accountId) ?? accounts[0];

  const previewPlan = isInstallment
    ? FinanceService.buildInstallmentPreview({
        totalAmountCents: amountCents,
        downPaymentCents: 0,
        installmentsCount,
        firstDueDate: dueDate,
        intervalDays,
        interestPercent: 0,
        discountPercent: 0,
      })
    : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!description.trim() || amountCents <= 0 || !effectiveCategory || !effectiveAccount) {
      showToast('Preencha descrição, categoria e valor maior que zero.', 'error');
      return;
    }

    let splits: CostCenterSplit[] | undefined;
    if (useSplit && costCenterId !== splitSecondCenterId) {
      const firstCents = Math.round((amountCents * splitFirstPercent) / 100);
      const secondCents = amountCents - firstCents;
      splits = [
        { costCenterId, amountCents: firstCents, percent: splitFirstPercent },
        {
          costCenterId: splitSecondCenterId,
          amountCents: secondCents,
          percent: 100 - splitFirstPercent,
        },
      ];
    }

    const selectedCustomer =
      kind === 'income' ? customers.find((c) => c.id === entityId) : undefined;
    const selectedSupplier =
      kind === 'expense' ? suppliers.find((s) => s.id === entityId) : undefined;

    try {
      await mutate.mutateAsync(() => {
        if (kind === 'expense' && isInstallment && installmentsCount > 1) {
          FinanceService.createPayableInstallmentPlan({
            baseDescription: description.trim(),
            categoryId: effectiveCategory.id,
            supplierId: selectedSupplier?.id,
            supplierName: selectedSupplier?.tradeName,
            costCenterId,
            accountId: effectiveAccount.id,
            totalAmountCents: amountCents,
            downPaymentCents: 0,
            installmentsCount,
            firstDueDate: dueDate,
            intervalDays,
            interestPercent: 0,
            discountPercent: 0,
            actor: 'Admin Financeiro (Demo)',
          });
          return;
        }

        const methodLabelMap: Record<string, string> = {
          pix: 'Pix',
          credit_card: 'Cartão de Crédito',
          debit_card: 'Cartão de Débito',
          boleto: 'Boleto Bancário',
          cash: 'Dinheiro',
          bank_transfer: 'Transferência Bancária',
          outro: 'Outro',
        };

        FinanceService.createManualTransaction({
          type: kind,
          description: description.trim(),
          categoryId: effectiveCategory.id,
          categoryName: effectiveCategory.name,
          accountId: effectiveAccount.id,
          accountName: effectiveAccount.name,
          costCenterId,
          costCenterSplits: splits,
          customerId: selectedCustomer?.id,
          customerName: selectedCustomer?.name,
          supplierId: selectedSupplier?.id,
          supplierName: selectedSupplier?.tradeName,
          paymentMethodCode: methodCode,
          paymentMethodLabel: methodLabelMap[methodCode] ?? 'Pix',
          competenceDate,
          issueDate,
          dueDate,
          settlementDate: status === 'pago_recebido' ? settlementDate : undefined,
          grossAmountCents: amountCents,
          discountCents: 0,
          interestCents: 0,
          penaltyCents: 0,
          feeCents: 0,
          netAmountCents: amountCents,
          settledAmountCents: status === 'pago_recebido' ? amountCents : 0,
          status,
          origin: 'manual',
          documentNumber: documentNumber.trim() || undefined,
          referenceCode: documentNumber.trim() || undefined,
          attachmentName: attachmentName.trim() || undefined,
          notes: notes.trim() || undefined,
          isRecurring,
          reconciled: status === 'pago_recebido',
          createdBy: 'Admin Financeiro (Demo)',
        });

        if (isRecurring) {
          FinanceService.saveRecurringRule({
            id: `rec-${Date.now()}`,
            kind,
            description: description.trim(),
            amountCents,
            categoryId: effectiveCategory.id,
            categoryName: effectiveCategory.name,
            costCenterId,
            accountId: effectiveAccount.id,
            supplierId: selectedSupplier?.id,
            customerId: selectedCustomer?.id,
            startDate: dueDate,
            nextDueDate: dueDate,
            frequency,
            customIntervalDays: frequency === 'custom_days' ? customDays : undefined,
            status: 'active',
            generatedPeriodKeys: [dueDate.slice(0, 7)],
          });
        }
      });

      setDescription('');
      setAmountReais('');
      setDocumentNumber('');
      setNotes('');
      setAttachmentName('');
      showToast(
        `${kind === 'income' ? 'Receita' : 'Despesa'} registrada com sucesso!`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao salvar lançamento.',
        'error'
      );
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              {kind === 'income'
                ? 'Cadastrar Receita Manual / Avulsa'
                : 'Cadastrar Despesa Manual / Operacional'}
            </h3>
            <p className="text-xs text-stone-500">
              {kind === 'income'
                ? 'Vendas online são sincronizadas automaticamente via Pagamentos/Pedidos para evitar duplicidade.'
                : 'Registre despesas únicas, parceladas em centavos, recorrentes ou com rateio entre centros de custo.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Descrição *
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                kind === 'income'
                  ? 'Ex: Serviço de montagem personalizada'
                  : 'Ex: Aluguel, Energia, Embalagens, Compra...'
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Categoria Financeira
            </label>
            <select
              value={effectiveCategory?.id ?? ''}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Valor (R$) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amountReais}
              onChange={(e) => setAmountReais(e.target.value)}
              placeholder="0,00"
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-bold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              {kind === 'income' ? 'Cliente (Opcional)' : 'Fornecedor (Opcional)'}
            </label>
            <select
              value={entityId}
              onChange={(e) => setEntityId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            >
              <option value="">Não vinculado</option>
              {kind === 'income'
                ? customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))
                : suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.tradeName}
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Conta Financeira
            </label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Centro de Custo
            </label>
            <select
              value={costCenterId}
              onChange={(e) => setCostCenterId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              {costCenters.map((cc) => (
                <option key={cc.id} value={cc.id}>
                  {cc.code} — {cc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Forma de {kind === 'income' ? 'Recebimento' : 'Pagamento'}
            </label>
            <select
              value={methodCode}
              onChange={(e) =>
                setMethodCode(e.target.value as StorePaymentMethodCode | 'outro')
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            >
              <option value="pix">Pix</option>
              <option value="bank_transfer">Transferência / TED</option>
              <option value="boleto">Boleto</option>
              <option value="credit_card">Cartão de Crédito</option>
              <option value="cash">Dinheiro</option>
              <option value="outro">Outro</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Competência
            </label>
            <input
              type="date"
              value={competenceDate}
              onChange={(e) => setCompetenceDate(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Data Emissão
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Vencimento
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Situação
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TransactionStatus)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-bold"
            >
              <option value="pago_recebido">
                {kind === 'income' ? 'Recebido' : 'Pago'}
              </option>
              <option value="pendente">Pendente</option>
              <option value="previsto">Previsto</option>
            </select>
          </div>

          {status === 'pago_recebido' && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Data de {kind === 'income' ? 'Recebimento' : 'Pagamento'}
              </label>
              <input
                type="date"
                value={settlementDate}
                onChange={(e) => setSettlementDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Nº Documento / Referência
            </label>
            <input
              type="text"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              placeholder="NF / Recibo / OS"
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Anexo Demonstrativo (Nome/Ref)
            </label>
            <input
              type="text"
              value={attachmentName}
              onChange={(e) => setAttachmentName(e.target.value)}
              placeholder="comprovante-demo.pdf"
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Observações
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Anotações internas sobre o lançamento"
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>
        </div>

        {/* Opções avançadas: Rateio, Recorrência, Parcelamento */}
        <div className="flex flex-wrap gap-3 pt-2 border-t border-stone-100">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={useSplit}
              onChange={(e) => setUseSplit(e.target.checked)}
              className="accent-brand-900"
            />
            <Split size={14} />
            Ratear entre 2 Centros de Custo
          </label>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="accent-brand-900"
            />
            <Repeat size={14} />
            Gerar Regra Recorrente
          </label>

          {kind === 'expense' && (
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={isInstallment}
                onChange={(e) => setIsInstallment(e.target.checked)}
                className="accent-brand-900"
              />
              <FileText size={14} />
              Parcelar em Contas a Pagar
            </label>
          )}
        </div>

        {useSplit && (
          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                % no 1º Centro ({splitFirstPercent}%)
              </label>
              <input
                type="range"
                min={10}
                max={90}
                step={5}
                value={splitFirstPercent}
                onChange={(e) => setSplitFirstPercent(Number(e.target.value))}
                className="w-full accent-brand-900"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                2º Centro ({100 - splitFirstPercent}%)
              </label>
              <select
                value={splitSecondCenterId}
                onChange={(e) => setSplitSecondCenterId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-stone-200 bg-white text-xs"
              >
                {costCenters.map((cc) => (
                  <option key={cc.id} value={cc.id}>
                    {cc.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center font-bold text-stone-700">
              Soma garantida: {formatCentsBRL(amountCents)}
            </div>
          </div>
        )}

        {isRecurring && (
          <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-stone-700">Frequência:</span>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs"
            >
              <option value="weekly">Semanal</option>
              <option value="monthly">Mensal</option>
              <option value="quarterly">Trimestral</option>
              <option value="semiannual">Semestral</option>
              <option value="annual">Anual</option>
              <option value="custom_days">Personalizado (dias)</option>
            </select>
            {frequency === 'custom_days' && (
              <input
                type="number"
                min={1}
                value={customDays}
                onChange={(e) => setCustomDays(Number(e.target.value) || 30)}
                className="w-24 h-9 px-2 rounded-lg border border-stone-200 bg-white"
              />
            )}
          </div>
        )}

        {isInstallment && previewPlan && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <label className="font-bold text-stone-800">
                Parcelas:
                <input
                  type="number"
                  min={2}
                  max={24}
                  value={installmentsCount}
                  onChange={(e) => setInstallmentsCount(Number(e.target.value) || 2)}
                  className="ml-2 w-16 h-8 px-2 rounded-lg border border-stone-200 bg-white"
                />
              </label>
              <label className="font-bold text-stone-800">
                Intervalo (dias):
                <input
                  type="number"
                  min={1}
                  value={intervalDays}
                  onChange={(e) => setIntervalDays(Number(e.target.value) || 30)}
                  className="ml-2 w-16 h-8 px-2 rounded-lg border border-stone-200 bg-white"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {previewPlan.lines.map((line) => (
                <span
                  key={line.number}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-200 font-semibold"
                >
                  {line.number}/{line.totalCount} ({line.dueDate}):{' '}
                  {formatCentsBRL(line.amountCents)}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-extrabold cursor-pointer"
          >
            <Plus size={15} />
            {kind === 'income' ? 'Registrar Receita' : 'Registrar Despesa'}
          </button>
        </div>
      </form>

      {/* Tabela de Lançamentos */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <h4 className="text-sm font-extrabold text-stone-900">
            {kind === 'income' ? 'Receitas Manuais Registradas' : 'Despesas Registradas'}{' '}
            ({entries.length})
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Vencimento</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Conta</th>
                <th className="px-4 py-3">Valor</th>
                <th className="px-4 py-3">Situação</th>
                <th className="px-4 py-3 text-right">Comprovante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {entries.map((tx) => (
                <tr key={tx.id}>
                  <td className="px-4 py-3 font-mono">{tx.dueDate}</td>
                  <td className="px-4 py-3 font-bold text-stone-900">{tx.description}</td>
                  <td className="px-4 py-3">{tx.categoryName}</td>
                  <td className="px-4 py-3 text-stone-500">{tx.accountName}</td>
                  <td className="px-4 py-3 font-extrabold text-stone-900">
                    {formatCentsBRL(tx.netAmountCents)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[10px] font-bold">
                      {tx.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        openPrintableFinanceDocument({
                          title:
                            kind === 'income'
                              ? 'Recibo Demonstrativo de Recebimento'
                              : 'Recibo Demonstrativo de Pagamento',
                          subtitle: tx.description,
                          summaryPairs: [
                            { label: 'Valor Líquido', value: formatCentsBRL(tx.netAmountCents) },
                            { label: 'Data Vencimento', value: tx.dueDate },
                            { label: 'Conta', value: tx.accountName },
                          ],
                          tableHeaders: ['Campo', 'Informação'],
                          tableRows: [
                            ['Categoria', tx.categoryName],
                            ['Forma', tx.paymentMethodLabel],
                            ['Situação', tx.status],
                            ['Documento', tx.documentNumber || '—'],
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <Printer size={12} /> Recibo
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
