import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Ban,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  MessageCircle,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  ORDER_MODULE_CONFIG,
  ORDER_STATUS_LIST,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
} from '../../../data/orderConfig';
import type {
  Order,
  OrderStatus,
  PaymentMethod,
  SalesOrigin,
} from '../../../types/order';
import { downloadCsvFile } from '../../../utils/customerCsv';
import { formatCurrencyBRL } from '../../../utils/formatters';
import { buildOrdersCsv } from '../../../utils/orderCsv';

interface OrderListProps {
  orders: Order[];
  statusFilter: OrderStatus | 'ALL';
  onStatusFilterChange: (status: OrderStatus | 'ALL') => void;
  onViewOrder: (order: Order) => void;
  onWhatsAppOrder: (order: Order) => void;
  onPrintOrder: (order: Order) => void;
  onCancelOrder: (order: Order) => void;
}

type PeriodFilter = 'all' | 'today' | '7d' | '30d';
type SortField = 'createdAt' | 'total' | 'orderNumber';

const PAGE_SIZE = 8;

export function OrderList({
  orders,
  statusFilter,
  onStatusFilterChange,
  onViewOrder,
  onWhatsAppOrder,
  onPrintOrder,
  onCancelOrder,
}: OrderListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<
    PaymentMethod | 'ALL'
  >('ALL');
  const [originFilter, setOriginFilter] = useState<SalesOrigin | 'ALL'>('ALL');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);

    const list = orders.filter((o) => {
      if (q) {
        const matches =
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerNameSnapshot.toLowerCase().includes(q) ||
          o.customerDocumentSnapshot.toLowerCase().includes(q) ||
          o.customerEmailSnapshot.toLowerCase().includes(q);
        if (!matches) return false;
      }

      if (statusFilter !== 'ALL' && o.orderStatus !== statusFilter) {
        return false;
      }

      if (
        paymentMethodFilter !== 'ALL' &&
        o.paymentMethod !== paymentMethodFilter
      ) {
        return false;
      }

      if (originFilter !== 'ALL' && o.salesOrigin !== originFilter) {
        return false;
      }

      if (periodFilter === 'today') {
        if (o.createdAt.slice(0, 10) !== todayKey) return false;
      } else if (periodFilter === '7d' || periodFilter === '30d') {
        const days = periodFilter === '7d' ? 7 : 30;
        const created = new Date(o.createdAt);
        const diffDays =
          (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays > days) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'total') {
        cmp = a.total - b.total;
      } else if (sortField === 'orderNumber') {
        cmp = a.orderNumber.localeCompare(b.orderNumber);
      } else {
        cmp = a.createdAt.localeCompare(b.createdAt);
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [
    orders,
    searchTerm,
    statusFilter,
    paymentMethodFilter,
    originFilter,
    periodFilter,
    sortField,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setPeriodFilter('all');
    onStatusFilterChange('ALL');
    setPaymentMethodFilter('ALL');
    setOriginFilter('ALL');
    setCurrentPage(1);
  };

  const handleExportCsv = () => {
    const csv = buildOrdersCsv(filteredOrders);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`pedidos-meular-${stamp}.csv`, csv);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
      {/* Barra de pesquisa e filtros */}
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
              placeholder="Buscar por nº pedido, cliente, documento ou e-mail..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-cream-50 border border-stone-200 text-sm text-brand-950 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-900/20 focus:border-brand-900"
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
              value={statusFilter}
              onChange={(e) => {
                onStatusFilterChange(e.target.value as OrderStatus | 'ALL');
                setCurrentPage(1);
              }}
              aria-label="Filtrar por situação do pedido"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700"
            >
              <option value="ALL">Todas as situações</option>
              {ORDER_STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={paymentMethodFilter}
              onChange={(e) => {
                setPaymentMethodFilter(e.target.value as PaymentMethod | 'ALL');
                setCurrentPage(1);
              }}
              aria-label="Filtrar por forma de pagamento"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700"
            >
              <option value="ALL">Todos pagamentos</option>
              {ORDER_MODULE_CONFIG.paymentMethods.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>

            <select
              value={originFilter}
              onChange={(e) => {
                setOriginFilter(e.target.value as SalesOrigin | 'ALL');
                setCurrentPage(1);
              }}
              aria-label="Filtrar por origem"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700"
            >
              <option value="ALL">Todas as origens</option>
              {ORDER_MODULE_CONFIG.salesOrigins.map((orig) => (
                <option key={orig} value={orig}>
                  {orig}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpar
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="h-10 px-3.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-stone-500">
          <span>
            Exibindo <strong className="text-brand-950">{filteredOrders.length}</strong>{' '}
            {filteredOrders.length === 1 ? 'pedido' : 'pedidos'}
          </span>
          <button
            type="button"
            onClick={() => toggleSort(sortField)}
            className="inline-flex items-center gap-1 text-stone-600 hover:text-brand-900 font-semibold"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Ordenado por{' '}
            {sortField === 'createdAt'
              ? 'Data'
              : sortField === 'total'
              ? 'Valor Total'
              : 'Nº Pedido'}{' '}
            ({sortAsc ? 'crescente' : 'decrescente'})
          </button>
        </div>
      </div>

      {/* Tabela completa */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1180px]">
          <thead>
            <tr className="bg-cream-50 border-b border-stone-200/70 text-[11px] uppercase tracking-wider text-stone-500">
              <th className="py-3 px-4 font-bold">
                <button
                  type="button"
                  onClick={() => toggleSort('orderNumber')}
                  className="inline-flex items-center gap-1 hover:text-brand-900"
                >
                  Pedido
                </button>
              </th>
              <th className="py-3 px-4 font-bold">Cliente</th>
              <th className="py-3 px-4 font-bold">
                <button
                  type="button"
                  onClick={() => toggleSort('createdAt')}
                  className="inline-flex items-center gap-1 hover:text-brand-900"
                >
                  Data / Hora
                </button>
              </th>
              <th className="py-3 px-3 font-bold text-center">Qtd.</th>
              <th className="py-3 px-3 font-bold text-right">Produtos</th>
              <th className="py-3 px-3 font-bold text-right">Desconto</th>
              <th className="py-3 px-3 font-bold text-right">Frete</th>
              <th className="py-3 px-4 font-bold text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('total')}
                  className="inline-flex items-center gap-1 hover:text-brand-900 ml-auto"
                >
                  Total
                </button>
              </th>
              <th className="py-3 px-3 font-bold">Pagamento</th>
              <th className="py-3 px-3 font-bold">Sit. Pagamento</th>
              <th className="py-3 px-3 font-bold">Sit. Pedido</th>
              <th className="py-3 px-3 font-bold">Origem</th>
              <th className="py-3 px-4 font-bold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-xs">
            {paginatedOrders.length === 0 ? (
              <tr>
                <td
                  colSpan={13}
                  className="py-12 px-6 text-center text-stone-500 text-sm"
                >
                  Nenhum pedido encontrado com os filtros selecionados.
                </td>
              </tr>
            ) : (
              paginatedOrders.map((order) => {
                const percentDisc = Number(
                  ((order.subtotal * order.discountPercent) / 100).toFixed(2)
                );
                const totalDisc = order.discountAmount + percentDisc;
                const canCancel =
                  order.orderStatus !== 'Cancelado' &&
                  order.orderStatus !== 'Entregue';

                return (
                  <tr
                    key={order.id}
                    className="hover:bg-cream-50/60 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-bold text-brand-950 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewOrder(order)}
                        className="hover:underline text-left"
                      >
                        {order.orderNumber}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 max-w-[200px]">
                      <p className="font-semibold text-brand-950 truncate">
                        {order.customerNameSnapshot}
                      </p>
                      <p className="text-[11px] text-stone-400 truncate">
                        {order.customerDocumentSnapshot}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-stone-600 whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-3 text-center font-semibold text-stone-700">
                      {order.itemsCount}
                    </td>
                    <td className="py-3.5 px-3 text-right text-stone-700 whitespace-nowrap">
                      {formatCurrencyBRL(order.subtotal)}
                    </td>
                    <td className="py-3.5 px-3 text-right text-rose-600 whitespace-nowrap">
                      {totalDisc > 0 ? `-${formatCurrencyBRL(totalDisc)}` : '—'}
                    </td>
                    <td className="py-3.5 px-3 text-right text-stone-600 whitespace-nowrap">
                      {order.shippingFee > 0
                        ? formatCurrencyBRL(order.shippingFee)
                        : 'Grátis'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-brand-950 whitespace-nowrap">
                      {formatCurrencyBRL(order.total)}
                    </td>
                    <td className="py-3.5 px-3 text-stone-700 whitespace-nowrap">
                      {order.paymentMethod}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          PAYMENT_STATUS_STYLES[order.paymentStatus]
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          ORDER_STATUS_STYLES[order.orderStatus]
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-stone-600 whitespace-nowrap">
                      {order.salesOrigin}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewOrder(order)}
                          title="Visualizar detalhes"
                          className="p-1.5 rounded-lg text-brand-900 hover:bg-brand-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onWhatsAppOrder(order)}
                          title="Enviar mensagem no WhatsApp"
                          className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintOrder(order)}
                          title="Imprimir / Resumo comercial"
                          className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100 transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => onCancelOrder(order)}
                            title="Cancelar pedido"
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Ban className="w-4 h-4" />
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

      {/* Paginação */}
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
              className="h-8 px-2.5 rounded-lg border border-stone-200 disabled:opacity-40 hover:bg-stone-50 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Anterior
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="h-8 px-2.5 rounded-lg border border-stone-200 disabled:opacity-40 hover:bg-stone-50 inline-flex items-center gap-1"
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
