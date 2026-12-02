import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import type { AdminRecentOrder, OrderSituation } from '../../types/admin';
import { formatCurrencyBRL } from '../../utils/formatters';

interface RecentOrdersProps {
  orders: AdminRecentOrder[];
}

const STATUS_STYLES: Record<OrderSituation, string> = {
  Aprovado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Em separação': 'bg-sky-50 text-sky-700 border-sky-200',
  'Em transporte': 'bg-amber-50 text-amber-800 border-amber-200',
  Entregue: 'bg-brand-50 text-brand-900 border-brand-200',
  Pendente: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelado: 'bg-stone-100 text-stone-600 border-stone-200',
};

export function RecentOrders({ orders }: RecentOrdersProps) {
  return (
    <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-900 flex items-center justify-center">
            <ShoppingBag size={16} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-stone-900">
              Pedidos Recentes
            </h2>
            <p className="text-xs text-stone-500">
              Registros demonstrativos aguardando integração com a API Laravel
            </p>
          </div>
        </div>

        <Link
          to="/admin/pedidos"
          className="inline-flex items-center gap-1 text-xs font-bold text-brand-900 hover:text-brand-700 shrink-0"
        >
          <span>Ver todos</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="p-8 text-center text-xs text-stone-500">
          Nenhum pedido demonstrativo encontrado para este período.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-stone-50/90 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/70">
                <th className="py-3 px-5">Pedido</th>
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Valor</th>
                <th className="py-3 px-4">Pagamento</th>
                <th className="py-3 px-5 text-right">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-stone-50/60 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-brand-900">
                    <Link
                      to={`/admin/pedidos?pedido=${order.id}`}
                      className="hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-stone-800">
                    {order.customerName}
                  </td>
                  <td className="py-3.5 px-4 text-stone-500">{order.date}</td>
                  <td className="py-3.5 px-4 font-bold text-stone-900">
                    {formatCurrencyBRL(order.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-stone-600">{order.paymentMethod}</td>
                  <td className="py-3.5 px-5 text-right">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                        STATUS_STYLES[order.status]
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
