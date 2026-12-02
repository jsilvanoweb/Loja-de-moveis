import { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { CreateOrderReturnInput } from '../../../services/orderRepository';
import type { Order } from '../../../types/order';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface OrderReturnModalProps {
  order: Order | null;
  isSubmitting: boolean;
  onConfirm: (orderId: string, input: CreateOrderReturnInput) => void;
  onClose: () => void;
}

export function OrderReturnModal({
  order,
  isSubmitting,
  onConfirm,
  onClose,
}: OrderReturnModalProps) {
  const [returnType, setReturnType] = useState<'total' | 'parcial'>('parcial');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [restock, setRestock] = useState(true);
  const [updatePaymentRefundStatus, setUpdatePaymentRefundStatus] =
    useState(true);
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    if (!order) return {};
    const initial: Record<string, number> = {};
    order.items.forEach((item) => {
      initial[item.id] = 0;
    });
    return initial;
  });

  if (!order) return null;

  const returnedSoFar = new Map<string, number>();
  for (const ret of order.returns) {
    for (const ri of ret.items) {
      returnedSoFar.set(
        ri.orderItemId,
        (returnedSoFar.get(ri.orderItemId) ?? 0) + ri.quantity
      );
    }
  }

  const handleTypeChange = (nextType: 'total' | 'parcial') => {
    setReturnType(nextType);
    if (nextType === 'total') {
      const nextQty: Record<string, number> = {};
      order.items.forEach((item) => {
        const remaining = item.quantity - (returnedSoFar.get(item.id) ?? 0);
        nextQty[item.id] = Math.max(0, remaining);
      });
      setQuantities(nextQty);
    }
  };

  const selectedItems = order.items
    .map((item) => ({
      orderItemId: item.id,
      quantity:
        returnType === 'total'
          ? Math.max(0, item.quantity - (returnedSoFar.get(item.id) ?? 0))
          : quantities[item.id] ?? 0,
      unitPrice: item.unitPrice,
    }))
    .filter((i) => i.quantity > 0);

  const refundEstimate = selectedItems.reduce(
    (acc, i) => acc + i.quantity * i.unitPrice,
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || selectedItems.length === 0) return;
    onConfirm(order.id, {
      type: returnType,
      reason: reason.trim(),
      notes: notes.trim() || undefined,
      items: selectedItems.map((i) => ({
        orderItemId: i.orderItemId,
        quantity: i.quantity,
      })),
      restock,
      updatePaymentRefundStatus,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-stone-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-brand-950">
            <RotateCcw className="w-5 h-5 text-amber-700" />
            <h3 className="text-sm font-bold">
              Registrar Devolução — {order.orderNumber}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div className="flex gap-2">
            {(['parcial', 'total'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleTypeChange(t)}
                className={`flex-1 h-10 rounded-xl text-xs font-bold border transition-colors ${
                  returnType === t
                    ? 'bg-brand-900 text-white border-brand-900'
                    : 'bg-cream-50 text-stone-700 border-stone-200'
                }`}
              >
                {t === 'parcial' ? 'Devolução Parcial' : 'Devolução Total'}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-stone-700">
              Itens do pedido para devolução
            </p>
            <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
              {order.items.map((item) => {
                const alreadyReturned = returnedSoFar.get(item.id) ?? 0;
                const remaining = Math.max(0, item.quantity - alreadyReturned);
                const qty =
                  returnType === 'total' ? remaining : quantities[item.id] ?? 0;

                return (
                  <div
                    key={item.id}
                    className="p-3 flex items-center justify-between gap-3 bg-white"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-brand-950 truncate">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {item.variationLabel || item.productSku} •{' '}
                        {formatCurrencyBRL(item.unitPrice)} • Disponível p/ devolução:{' '}
                        <strong>{remaining}</strong>
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={remaining}
                      disabled={returnType === 'total' || remaining === 0}
                      value={qty}
                      onChange={(e) => {
                        const val = Math.max(
                          0,
                          Math.min(remaining, Number(e.target.value) || 0)
                        );
                        setQuantities((prev) => ({
                          ...prev,
                          [item.id]: val,
                        }));
                      }}
                      className="w-20 h-9 px-2.5 rounded-lg border border-stone-200 text-xs font-bold text-center"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Motivo da devolução *
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: Avaria no transporte, arrependimento em 7 dias, troca de medida..."
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs text-brand-950"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Observações adicionais
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-stone-200 p-2.5 text-xs text-brand-950"
            />
          </div>

          <div className="space-y-2 bg-cream-50 rounded-xl p-3 border border-stone-200">
            <label className="flex items-center gap-2 text-xs font-semibold text-brand-950 cursor-pointer">
              <input
                type="checkbox"
                checked={restock}
                onChange={(e) => setRestock(e.target.checked)}
                className="rounded border-stone-300 text-brand-900"
              />
              Retornar itens devolvidos para o estoque disponível
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-brand-950 cursor-pointer">
              <input
                type="checkbox"
                checked={updatePaymentRefundStatus}
                onChange={(e) => setUpdatePaymentRefundStatus(e.target.checked)}
                className="rounded border-stone-300 text-brand-900"
              />
              Atualizar situação do pagamento para{' '}
              {returnType === 'total'
                ? 'Reembolsado'
                : 'Parcialmente reembolsado'}
            </label>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-stone-100">
            <span className="text-xs text-stone-600">
              Valor estimado da devolução:{' '}
              <strong className="text-brand-950">
                {formatCurrencyBRL(refundEstimate)}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={
                  isSubmitting || !reason.trim() || selectedItems.length === 0
                }
                className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 disabled:opacity-50 text-white text-xs font-bold"
              >
                {isSubmitting ? 'Registrando...' : 'Confirmar devolução'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
