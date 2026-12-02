import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  RotateCcw,
  Search,
} from 'lucide-react';
import { PAYMENT_TX_STATUS_LIST } from '../../../data/paymentConfig';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type {
  PaymentMethodConfig,
  PaymentTransaction,
  PaymentTransactionStatus,
  StorePaymentMethodCode,
} from '../../../types/payment';
import { downloadCsvFile } from '../../../utils/customerCsv';
import { buildPaymentsCsv } from '../../../utils/paymentCsv';
import { PaymentStatus } from './PaymentStatus';

interface PaymentsTableProps {
  transactions: PaymentTransaction[];
  methods: PaymentMethodConfig[];
  onViewTransaction: (tx: PaymentTransaction) => void;
  onRefundTransaction: (tx: PaymentTransaction) => void;
}

type PeriodFilter = 'all' | 'today' | '7d' | '30d';
type SortField = 'createdAt' | 'chargedAmountCents' | 'transactionCode';

const PAGE_SIZE = 8;

export function PaymentsTable({
  transactions,
  methods,
  onViewTransaction,
  onRefundTransaction,
}: PaymentsTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [methodFilter, setMethodFilter] = useState<
    StorePaymentMethodCode | 'ALL'
  >('ALL');
  const [statusFilter, setStatusFilter] = useState<
    PaymentTransactionStatus | 'ALL'
  >('ALL');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);

    const list = transactions.filter((t) => {
      if (q) {
        const hit =
          t.transactionCode.toLowerCase().includes(q) ||
          t.orderNumber.toLowerCase().includes(q) ||
          t.customerNameSnapshot.toLowerCase().includes(q) ||
          t.gatewayName.toLowerCase().includes(q);
        if (!hit) return false;
      }

      if (methodFilter !== 'ALL' && t.methodCode !== methodFilter) {
        return false;
      }

      if (statusFilter !== 'ALL' && t.status !== statusFilter) {
        return false;
      }

      if (periodFilter === 'today') {
        if (t.createdAt.slice(0, 10) !== todayKey) return false;
      } else if (periodFilter === '7d' || periodFilter === '30d') {
        const days = periodFilter === '7d' ? 7 : 30;
        const diff =
          (now.getTime() - new Date(t.createdAt).getTime()) /
          (1000 * 60 * 60 * 24);
        if (diff > days) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'chargedAmountCents') {
        cmp = a.chargedAmountCents - b.chargedAmountCents;
      } else if (sortField === 'transactionCode') {
        cmp = a.transactionCode.localeCompare(b.transactionCode);
      } else {
        cmp = a.createdAt.localeCompare(b.createdAt);
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [
    transactions,
    searchTerm,
    periodFilter,
    methodFilter,
    statusFilter,
    sortField,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((p) => !p);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setPeriodFilter('all');
    setMethodFilter('ALL');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const handleExportCsv = () => {
    const csv = buildPaymentsCsv(filtered);
    downloadCsvFile(
      `pagamentos-meular-${new Date().toISOString().slice(0, 10)}.csv`,
      csv
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-stone-100 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Buscar por código transação, pedido, cliente ou gateway..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-cream-50 border border-stone-200 text-xs sm:text-sm text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-900/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={periodFilter}
              onChange={(e) => {
                setPeriodFilter(e.target.value as PeriodFilter);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por período"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700"
            >
              <option value="all">Todo o período</option>
              <option value="today">Hoje</option>
              <option value="7d">Últimos 7 dias</option>
              <option value="30d">Últimos 30 dias</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(
                  e.target.value as StorePaymentMethodCode | 'ALL'
                );
                setCurrentPage(1);
              }}
              aria-label="Filtrar por forma de pagamento"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700"
            >
              <option value="ALL">Todas formas</option>
              {methods.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.displayName}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(
                  e.target.value as PaymentTransactionStatus | 'ALL'
                );
                setCurrentPage(1);
              }}
              aria-label="Filtrar por situação"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700"
            >
              <option value="ALL">Todas situações</option>
              {PAYMENT_TX_STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpar
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="h-10 px-3.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-stone-500">
          <span>
            <strong className="text-brand-950">{filtered.length}</strong>{' '}
            transações listadas
          </span>
          <button
            type="button"
            onClick={() => toggleSort(sortField)}
            className="inline-flex items-center gap-1 font-semibold text-stone-600 hover:text-brand-900"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Ordenar por{' '}
            {sortField === 'createdAt'
              ? 'Data'
              : sortField === 'chargedAmountCents'
              ? 'Valor'
              : 'Código'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1160px]">
          <thead>
            <tr className="bg-cream-50 border-b border-stone-200/70 text-[11px] uppercase tracking-wider text-stone-500">
              <th className="py-3 px-4 font-bold">
                <button
                  type="button"
                  onClick={() => toggleSort('transactionCode')}
                >
                  Transação
                </button>
              </th>
              <th className="py-3 px-3 font-bold">Pedido</th>
              <th className="py-3 px-4 font-bold">Cliente</th>
              <th className="py-3 px-3 font-bold">Forma</th>
              <th className="py-3 px-3 font-bold">Intermediador</th>
              <th className="py-3 px-3 font-bold text-right">Bruto</th>
              <th className="py-3 px-3 font-bold text-right">Taxa</th>
              <th className="py-3 px-3 font-bold text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('chargedAmountCents')}
                >
                  Líquido
                </button>
              </th>
              <th className="py-3 px-3 font-bold text-center">Parcelas</th>
              <th className="py-3 px-3 font-bold">
                <button type="button" onClick={() => toggleSort('createdAt')}>
                  Data / Hora
                </button>
              </th>
              <th className="py-3 px-3 font-bold">Situação</th>
              <th className="py-3 px-4 font-bold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-xs">
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={12}
                  className="py-10 px-6 text-center text-stone-500"
                >
                  Nenhuma transação encontrada para os filtros aplicados.
                </td>
              </tr>
            ) : (
              paginated.map((tx) => {
                const canRefund =
                  tx.status === 'Aprovado' ||
                  tx.status === 'Parcialmente reembolsado';
                return (
                  <tr
                    key={tx.id}
                    className="hover:bg-cream-50/60 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-bold text-brand-950 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewTransaction(tx)}
                        className="hover:underline"
                      >
                        {tx.transactionCode}
                      </button>
                      {tx.isManual && (
                        <span className="block text-[10px] font-semibold text-amber-800">
                          Registro Manual
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-brand-900 whitespace-nowrap">
                      {tx.orderNumber}
                    </td>
                    <td className="py-3.5 px-4 max-w-[180px]">
                      <p className="font-semibold text-brand-950 truncate">
                        {tx.customerNameSnapshot}
                      </p>
                      <p className="text-[11px] text-stone-400">
                        {tx.customerDocumentSnapshot}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-stone-700 whitespace-nowrap">
                      {tx.methodLabel}
                    </td>
                    <td className="py-3.5 px-3 text-stone-600 whitespace-nowrap">
                      {tx.gatewayName}
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold text-stone-800 whitespace-nowrap">
                      {formatCentsBRL(tx.chargedAmountCents)}
                    </td>
                    <td className="py-3.5 px-3 text-right text-rose-600 whitespace-nowrap">
                      {tx.feeAmountCents > 0
                        ? `-${formatCentsBRL(tx.feeAmountCents)}`
                        : 'R$ 0,00'}
                    </td>
                    <td className="py-3.5 px-3 text-right font-extrabold text-brand-950 whitespace-nowrap">
                      {formatCentsBRL(tx.netAmountCents)}
                    </td>
                    <td className="py-3.5 px-3 text-center font-semibold text-stone-700">
                      {tx.installmentsCount}x
                    </td>
                    <td className="py-3.5 px-3 text-stone-600 whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-3">
                      <PaymentStatus status={tx.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewTransaction(tx)}
                          title="Detalhes da transação"
                          className="p-1.5 rounded-lg text-brand-900 hover:bg-brand-50"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canRefund && (
                          <button
                            type="button"
                            onClick={() => onRefundTransaction(tx)}
                            title="Solicitar reembolso demonstrativo"
                            className="p-1.5 rounded-lg text-purple-700 hover:bg-purple-50"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-5 py-3.5 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
          <span>
            Página <strong>{safePage}</strong> de <strong>{totalPages}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="h-8 px-2.5 rounded-lg border border-stone-200 disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Anterior
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="h-8 px-2.5 rounded-lg border border-stone-200 disabled:opacity-40 inline-flex items-center gap-1"
            >
              Próxima
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
