import { Link } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type {
  CouponUsageRecord,
  PromotionDashboardMetrics,
} from '../../../types/promotion';

interface PromotionReportsProps {
  usages: CouponUsageRecord[];
  metrics: PromotionDashboardMetrics;
}

export function PromotionReports({ usages, metrics }: PromotionReportsProps) {
  return (
    <div className="space-y-6 text-xs">
      {/* Resumo Analítico: Associado vs Incremental */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
          <span className="text-stone-400 block">
            Faturamento associado a campanhas
          </span>
          <strong className="text-lg font-extrabold text-brand-950">
            {formatCentsBRL(metrics.associatedRevenueCents)}
          </strong>
          <p className="text-[11px] text-stone-500 mt-1">
            Soma de pedidos válidos que utilizaram alguma oferta/cupom.
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
          <span className="text-stone-400 block">
            Aumento incremental estimado
          </span>
          <strong className="text-lg font-extrabold text-emerald-700">
            {formatCentsBRL(metrics.estimatedIncrementalRevenueCents)}
          </strong>
          <p className="text-[11px] text-stone-500 mt-1">
            Estimativa demonstrativa líquida atribuível às promoções.
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs">
          <span className="text-stone-400 block">
            Ticket médio promocional
          </span>
          <strong className="text-lg font-extrabold text-brand-950">
            {formatCentsBRL(metrics.promoAverageTicketCents)}
          </strong>
          <p className="text-[11px] text-stone-500 mt-1">
            Exclui pedidos cancelados (contabilização preparada p/ Financeiro).
          </p>
        </div>
      </div>

      {/* Produtos Promocionais Mais Vendidos */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
        <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-brand-900" />
          Produtos Promocionais Mais Vendidos
        </h3>
        {metrics.topPromoProducts.length === 0 ? (
          <p className="text-stone-500">Sem registros promocionais ainda.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {metrics.topPromoProducts.map((p) => (
              <div key={p.name} className="py-2.5 flex justify-between">
                <span className="font-bold text-brand-950">{p.name}</span>
                <span className="text-stone-600">
                  {p.units} un. •{' '}
                  <strong>
                    {p.revenueReais.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </strong>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Histórico Completo */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-100 font-extrabold text-brand-950 text-sm">
          Histórico de Utilização de Cupons e Campanhas ({usages.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-cream-50 text-[10px] uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="py-3 px-4">Campanha / Cupom</th>
                <th className="py-3 px-3">Pedido</th>
                <th className="py-3 px-3">Cliente</th>
                <th className="py-3 px-3">Data</th>
                <th className="py-3 px-3 text-right">Original</th>
                <th className="py-3 px-3 text-right">Desconto</th>
                <th className="py-3 px-3 text-right">Final</th>
                <th className="py-3 px-4">Situação / Reserva</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {usages.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-bold text-brand-950">
                    {u.couponCode || '—'}{' '}
                    {u.campaignName ? (
                      <span className="block text-[11px] font-normal text-stone-500">
                        {u.campaignName}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-3 px-3 font-bold text-brand-900">
                    <Link
                      to={`/admin/pedidos?pedido=${u.orderId}`}
                      className="hover:underline"
                    >
                      {u.orderNumber}
                    </Link>
                  </td>
                  <td className="py-3 px-3">{u.customerNameSnapshot}</td>
                  <td className="py-3 px-3">
                    {new Date(u.usedAt).toLocaleString('pt-BR')}
                  </td>
                  <td className="py-3 px-3 text-right">
                    {formatCentsBRL(u.originalAmountCents)}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-emerald-700">
                    -{formatCentsBRL(u.discountAmountCents + u.freightDiscountCents)}
                  </td>
                  <td className="py-3 px-3 text-right font-extrabold">
                    {formatCentsBRL(u.finalAmountCents)}
                  </td>
                  <td className="py-3 px-4">
                    {u.orderStatus} ({u.reservationState})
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
