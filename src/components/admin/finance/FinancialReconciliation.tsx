import { useState, type ChangeEvent } from 'react';
import { CheckCircle2, FileSpreadsheet, Info, Upload } from 'lucide-react';
import {
  useFinanceMutationHelper,
  useFinancialAccountsQuery,
  useImportedStatementsQuery,
  useReconciliationQuery,
} from '../../../hooks/useFinance';
import { ReconciliationService } from '../../../services/reconciliationService';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import { useToast } from '../../../contexts/ToastContext';

export function FinancialReconciliation() {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: matrix = [] } = useReconciliationQuery();
  const { data: statements = [] } = useImportedStatementsQuery();
  const { data: accounts = [] } = useFinancialAccountsQuery();

  const [selectedAccountId, setSelectedAccountId] = useState(
    accounts[0]?.id ?? 'acc-checking-main'
  );
  const [statusFilter, setStatusFilter] = useState('Todos');

  const filtered = matrix.filter(
    (item) => statusFilter === 'Todos' || item.status === statusFilter
  );

  async function handleCsvUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        await mutate.mutateAsync(() =>
          ReconciliationService.importDemoCsvStatement(
            reader.result as string,
            selectedAccountId
          )
        );
        showToast('Extrato CSV demonstrativo importado e comparado!', 'success');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  async function handleLoadSampleStatement() {
    const sampleCsv = [
      'Data;Descricao;Valor',
      '2026-11-30;PIX RECEBIDO PEDIDO #ML-2048;1981.01',
      '2026-11-22;CAMPANHA TRAFEGO PAGO;-1850.00',
      '2026-11-28;REPASSE INTERMEDIADOR;5000.00',
    ].join('\n');
    await mutate.mutateAsync(() =>
      ReconciliationService.importDemoCsvStatement(sampleCsv, selectedAccountId)
    );
    showToast('Extrato modelo conciliado com sucesso!', 'success');
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 flex items-start gap-3 text-xs text-stone-700">
        <Info size={17} className="text-brand-800 shrink-0 mt-0.5" />
        <span>
          <strong>Conciliação Demonstrativa:</strong> Compara pedidos registrados, transações do módulo de Pagamentos, taxas descontadas e valores efetivamente liquidados nas contas financeiras — sem conexão bancária real nesta etapa.
        </span>
      </div>

      {/* Painel Importação Extrato CSV Demo */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-brand-800" />
            Importação Demonstrativa de Extrato (CSV)
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Formato: Data;Descrição;Valor (positivo crédito, negativo débito).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedAccountId}
            onChange={(e) => setSelectedAccountId(e.target.value)}
            className="h-9 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleLoadSampleStatement}
            className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            Carregar Extrato Modelo
          </button>

          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer">
            <Upload size={14} /> Importar CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Matriz Pedidos x Pagamentos x Liquidação */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-sm font-extrabold text-stone-900">
            Conciliação Pedidos × Pagamentos × Contas ({filtered.length})
          </h4>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
          >
            <option value="Todos">Todos status</option>
            <option value="Conciliado">Conciliado</option>
            <option value="Aguardando liquidação">Aguardando liquidação</option>
            <option value="Pendente de pagamento">Pendente de pagamento</option>
            <option value="Divergência de taxa">Divergência de taxa</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Pedido</th>
                <th className="px-4 py-3">Transação</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Forma</th>
                <th className="px-4 py-3">Bruto</th>
                <th className="px-4 py-3">Taxa</th>
                <th className="px-4 py-3">Líquido Prev.</th>
                <th className="px-4 py-3">Liquidado em Conta</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-mono font-bold text-brand-900">
                    {item.orderNumber}
                  </td>
                  <td className="px-4 py-3 font-mono text-stone-500">
                    {item.paymentCode}
                  </td>
                  <td className="px-4 py-3">{item.customerName}</td>
                  <td className="px-4 py-3">{item.methodLabel}</td>
                  <td className="px-4 py-3">{formatCentsBRL(item.paymentGrossCents)}</td>
                  <td className="px-4 py-3 text-rose-600">
                    -{formatCentsBRL(item.feeCents)}
                  </td>
                  <td className="px-4 py-3 font-bold">
                    {formatCentsBRL(item.expectedNetCents)}
                  </td>
                  <td className="px-4 py-3 font-extrabold text-emerald-700">
                    {formatCentsBRL(item.settledInAccountCents)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.status === 'Conciliado'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'Aguardando liquidação'
                            ? 'bg-sky-100 text-sky-800'
                            : item.status === 'Divergência de taxa'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      <CheckCircle2 size={11} />
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Linhas importadas do extrato */}
      {statements.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-stone-900">
              Extrato Importado (Demonstração — {statements.length} linhas)
            </h4>
            <button
              type="button"
              onClick={() => mutate.mutate(() => ReconciliationService.clearImportedStatements())}
              className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
            >
              Limpar extrato demo
            </button>
          </div>
          <div className="divide-y divide-stone-100">
            {statements.map((st) => (
              <div
                key={st.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono text-stone-400 mr-2">{st.date}</span>
                  <span className="font-bold text-stone-900">{st.description}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-extrabold ${
                      st.direction === 'credit' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {st.direction === 'debit' ? '-' : '+'} {formatCentsBRL(st.amountCents)}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      st.status === 'conciliado'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {st.status === 'conciliado'
                      ? `Conciliado (${st.matchedPaymentCode || st.matchedTransactionId})`
                      : 'Pendente associação'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
