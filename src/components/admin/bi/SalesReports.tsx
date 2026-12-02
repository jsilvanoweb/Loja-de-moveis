import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Eye, X } from 'lucide-react';
import { useSalesReportQuery } from '../../../hooks/useBi';
import { categoryRepository } from '../../../services/categoryRepository';
import { productRepository } from '../../../services/productRepository';
import { formatCurrencyBRL } from '../../../utils/formatters';
import type { BiDateRange } from '../../../types/bi';
import type { Order } from '../../../types/order';
import { ReportFilters } from './ReportFilters';
import { ReportExport } from './ReportExport';

interface SalesReportsProps {
  range: BiDateRange;
  onChangeRange: (next: BiDateRange) => void;
}

export function SalesReports({ range, onChangeRange }: SalesReportsProps) {
  const [customerQuery, setCustomerQuery] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [productId, setProductId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [minVal, setMinVal] = useState('');
  const [maxVal, setMaxVal] = useState('');
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  const categories = categoryRepository.getAll();
  const products = productRepository.getAll();

  const { data } = useSalesReportQuery({
    range,
    customerQuery,
    categorySlug: categorySlug || undefined,
    productId: productId || undefined,
    paymentMethod: paymentMethod || undefined,
    orderStatus: orderStatus || undefined,
    minTotalReais: minVal ? Number(minVal) : undefined,
    maxTotalReais: maxVal ? Number(maxVal) : undefined,
  });

  const rows = data?.rows ?? [];

  return (
    <div className="space-y-5">
      <ReportFilters range={range} onChange={onChangeRange} />

      {/* Filtros avançados + Exportação */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold text-stone-900">
            Relatório Detalhado de Vendas ({rows.length} pedidos)
          </h3>
          <ReportExport
            filenameBase={`relatorio-vendas-${range.startDate}`}
            reportTitle="Relatório Detalhado de Vendas"
            periodLabel={`${range.startDate} até ${range.endDate}`}
            filtersApplied={`${categorySlug || 'Todas categorias'} • ${paymentMethod || 'Todos pagamentos'}`}
            headers={[
              'Pedido',
              'Cliente',
              'Data',
              'Itens',
              'Produtos',
              'Descontos',
              'Frete',
              'Total',
              'Pagamento',
              'Situação Pedido',
              'Entrega',
            ]}
            rows={rows.map((r) => [
              r.order.orderNumber,
              r.order.customerNameSnapshot,
              r.order.createdAt.slice(0, 10),
              r.order.itemsCount,
              formatCurrencyBRL(r.order.subtotal),
              formatCurrencyBRL(r.order.discountAmount),
              formatCurrencyBRL(r.order.shippingFee),
              formatCurrencyBRL(r.order.total),
              r.order.paymentMethod,
              r.order.orderStatus,
              r.deliveryStatus,
            ])}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <input
            type="search"
            value={customerQuery}
            onChange={(e) => setCustomerQuery(e.target.value)}
            placeholder="Pedido ou cliente..."
            className="h-9 px-3 rounded-xl border border-stone-200"
          />
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-stone-200"
          >
            <option value="">Todas categorias</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-stone-200"
          >
            <option value="">Todos produtos</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-stone-200"
          >
            <option value="">Todos pagamentos</option>
            <option value="Pix">Pix</option>
            <option value="Cartão de crédito">Cartão de crédito</option>
            <option value="Boleto">Boleto</option>
          </select>
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="h-9 px-2.5 rounded-xl border border-stone-200"
          >
            <option value="">Todas situações</option>
            <option value="Confirmado">Confirmado</option>
            <option value="Em preparação">Em preparação</option>
            <option value="Entregue">Entregue</option>
            <option value="Aguardando pagamento">Aguardando pagamento</option>
            <option value="Cancelado">Cancelado</option>
          </select>
          <div className="flex gap-1.5">
            <input
              type="number"
              placeholder="Mín R$"
              value={minVal}
              onChange={(e) => setMinVal(e.target.value)}
              className="w-1/2 h-9 px-2 rounded-xl border border-stone-200"
            />
            <input
              type="number"
              placeholder="Máx R$"
              value={maxVal}
              onChange={(e) => setMaxVal(e.target.value)}
              className="w-1/2 h-9 px-2 rounded-xl border border-stone-200"
            />
          </div>
        </div>
      </div>

      {/* Gráficos Diário e Mensal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Vendas Diárias (R$)
          </h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.dailySeries ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="totalReais" name="Vendas (R$)" fill="#103b24" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Consolidado Mensal de Vendas
          </h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthlySeries ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="totalReais" name="Total Mês (R$)" fill="#e5b528" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tabela de Vendas */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Pedido</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Itens</th>
                <th className="px-4 py-3">Produtos</th>
                <th className="px-4 py-3">Desc.</th>
                <th className="px-4 py-3">Frete</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Pagamento</th>
                <th className="px-4 py-3">Pedido / Entrega</th>
                <th className="px-4 py-3 text-right">Detalhe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map(({ order, deliveryStatus }) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-mono font-bold text-brand-900">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 py-3 font-semibold">{order.customerNameSnapshot}</td>
                  <td className="px-4 py-3 font-mono">{order.createdAt.slice(0, 10)}</td>
                  <td className="px-4 py-3">{order.itemsCount}</td>
                  <td className="px-4 py-3">{formatCurrencyBRL(order.subtotal)}</td>
                  <td className="px-4 py-3 text-rose-600">
                    -{formatCurrencyBRL(order.discountAmount)}
                  </td>
                  <td className="px-4 py-3">{formatCurrencyBRL(order.shippingFee)}</td>
                  <td className="px-4 py-3 font-extrabold text-stone-900">
                    {formatCurrencyBRL(order.total)}
                  </td>
                  <td className="px-4 py-3">
                    {order.paymentMethod} ({order.paymentStatus})
                  </td>
                  <td className="px-4 py-3 text-[11px]">
                    {order.orderStatus} • {deliveryStatus}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setDetailOrder(order)}
                      className="p-1.5 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <Eye size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {detailOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Detalhes do Pedido {detailOrder.orderNumber}
              </h4>
              <button type="button" onClick={() => setDetailOrder(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <p>
                <strong>Cliente:</strong> {detailOrder.customerNameSnapshot}
              </p>
              <p>
                <strong>Canal:</strong> {detailOrder.salesOrigin} •{' '}
                <strong>Pagamento:</strong> {detailOrder.paymentMethod} ({detailOrder.paymentStatus})
              </p>
              <div className="border-t border-stone-100 pt-2 space-y-1">
                {detailOrder.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.quantity}× {it.productName}
                    </span>
                    <span className="font-bold">{formatCurrencyBRL(it.subtotal)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
