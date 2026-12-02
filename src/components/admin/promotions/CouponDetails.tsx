import { Link } from 'react-router-dom';
import { ArrowLeft, TicketPercent } from 'lucide-react';
import {
  COUPON_STATUS_LABELS,
  COUPON_STATUS_STYLES,
  CUSTOMER_ELIGIBILITY_LABELS,
  DISCOUNT_KIND_LABELS,
} from '../../../data/promotionConfig';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { Coupon, CouponUsageRecord } from '../../../types/promotion';

interface CouponDetailsProps {
  coupon: Coupon;
  usages: CouponUsageRecord[];
  onBack: () => void;
}

export function CouponDetails({ coupon, usages, onBack }: CouponDetailsProps) {
  return (
    <div className="space-y-5 text-xs">
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3 rounded-xl border border-stone-200 font-bold inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>
          <div>
            <div className="flex items-center gap-2">
              <TicketPercent className="w-5 h-5 text-brand-900" />
              <h2 className="text-lg font-extrabold text-brand-950 font-mono">
                {coupon.code}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                  COUPON_STATUS_STYLES[coupon.status]
                }`}
              >
                {COUPON_STATUS_LABELS[coupon.status]}
              </span>
            </div>
            <p className="text-stone-500 mt-0.5">{coupon.internalName}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <span className="text-stone-400 block">Tipo & Valor</span>
          <strong className="text-brand-950">
            {DISCOUNT_KIND_LABELS[coupon.discountKind]} (
            {coupon.discountKind === 'fixed'
              ? formatCentsBRL(coupon.discountValue)
              : `${coupon.discountValue}%`}
            )
          </strong>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <span className="text-stone-400 block">Utilizações / Reservas</span>
          <strong className="text-brand-950">
            {coupon.usageCount} confirmada(s) • {coupon.reservedCount}{' '}
            reservada(s)
          </strong>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <span className="text-stone-400 block">Elegibilidade</span>
          <strong className="text-brand-950">
            {CUSTOMER_ELIGIBILITY_LABELS[coupon.customerEligibility]}
          </strong>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <span className="text-stone-400 block">Vigência</span>
          <strong className="text-brand-950">
            {coupon.startDate} até {coupon.endDate}
          </strong>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-100 font-extrabold text-brand-950 text-sm">
          Histórico de Utilização ({usages.length})
        </div>
        {usages.length === 0 ? (
          <p className="p-8 text-center text-stone-500">
            Nenhuma utilização registrada para este cupom ainda.
          </p>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-cream-50 text-[10px] uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-4">Pedido</th>
                <th className="py-2.5 px-3">Cliente</th>
                <th className="py-2.5 px-3">Data</th>
                <th className="py-2.5 px-3 text-right">Desconto</th>
                <th className="py-2.5 px-3 text-right">Valor Final</th>
                <th className="py-2.5 px-4">Reserva</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {usages.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 px-4 font-bold text-brand-900">
                    <Link
                      to={`/admin/pedidos?pedido=${u.orderId}`}
                      className="hover:underline"
                    >
                      {u.orderNumber}
                    </Link>
                  </td>
                  <td className="py-2.5 px-3">{u.customerNameSnapshot}</td>
                  <td className="py-2.5 px-3">
                    {new Date(u.usedAt).toLocaleString('pt-BR')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                    -{formatCentsBRL(u.discountAmountCents + u.freightDiscountCents)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold">
                    {formatCentsBRL(u.finalAmountCents)}
                  </td>
                  <td className="py-2.5 px-4">{u.reservationState}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
