import { useState } from 'react';
import { CheckCircle2, DollarSign, ShieldAlert, X } from 'lucide-react';
import {
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import type { Order } from '../../../types/order';
import type {
  ManualPaymentInput,
  PaymentMethodConfig,
  StorePaymentMethodCode,
} from '../../../types/payment';

interface ManualPaymentModalProps {
  open: boolean;
  orders: Order[];
  methods: PaymentMethodConfig[];
  isSubmitting: boolean;
  onConfirm: (input: ManualPaymentInput) => void;
  onClose: () => void;
}

export function ManualPaymentModal({
  open,
  orders,
  methods,
  isSubmitting,
  onConfirm,
  onClose,
}: ManualPaymentModalProps) {
  const activeOrders = orders.filter((o) => o.orderStatus !== 'Cancelado');
  const [orderId, setOrderId] = useState(() => activeOrders[0]?.id ?? '');
  const [methodCode, setMethodCode] =
    useState<StorePaymentMethodCode>('whatsapp_payment');
  const [amountReais, setAmountReais] = useState(() =>
    activeOrders[0] ? String(activeOrders[0].total) : '0'
  );
  const [dateTime, setDateTime] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [responsible, setResponsible] = useState('Administrador');
  const [receiptRef, setReceiptRef] = useState('');
  const [notes, setNotes] = useState('');
  const [markAsApproved, setMarkAsApproved] = useState(true);
  const [confirmedIntent, setConfirmedIntent] = useState(false);

  if (!open) return null;

  const selectedOrder = activeOrders.find((o) => o.id === orderId);
  const amountCents = toCents(Number(amountReais) || 0);

  const handleOrderChange = (nextOrderId: string) => {
    setOrderId(nextOrderId);
    const found = activeOrders.find((o) => o.id === nextOrderId);
    if (found) {
      setAmountReais(String(fromCents(toCents(found.total))));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || amountCents <= 0 || !responsible.trim() || !confirmedIntent) {
      return;
    }
    onConfirm({
      orderId,
      methodCode,
      amountCents,
      dateTime,
      responsible: responsible.trim(),
      receiptRef: receiptRef.trim() || undefined,
      notes: notes.trim() || undefined,
      markAsApproved,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-stone-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-brand-950 text-white">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-gold-400" />
            <div>
              <h3 className="text-sm font-bold">
                Registrar Pagamento Manual (Demonstração)
              </h3>
              <p className="text-[11px] text-white/75">
                WhatsApp, presencial, dinheiro, transferência ou retirada
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Pedido relacionado *
            </label>
            <select
              value={orderId}
              onChange={(e) => handleOrderChange(e.target.value)}
              required
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-semibold text-brand-950 bg-white"
            >
              <option value="">-- Selecione um pedido --</option>
              {activeOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} — {o.customerNameSnapshot} (
                  {formatCentsBRL(toCents(o.total))}) [{o.paymentStatus}]
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Forma de pagamento *
              </label>
              <select
                value={methodCode}
                onChange={(e) =>
                  setMethodCode(e.target.value as StorePaymentMethodCode)
                }
                className="w-full h-10 px-3 rounded-xl border border-stone-200 font-semibold bg-white"
              >
                {methods.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Valor recebido (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amountReais}
                onChange={(e) => setAmountReais(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold text-brand-950"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Data e hora do pagamento *
              </label>
              <input
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Responsável pelo registro *
              </label>
              <input
                type="text"
                required
                value={responsible}
                onChange={(e) => setResponsible(e.target.value)}
                placeholder="Nome do operador"
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Referência do comprovante (opcional)
            </label>
            <input
              type="text"
              value={receiptRef}
              onChange={(e) => setReceiptRef(e.target.value)}
              placeholder="Ex.: COMP-PIX-1234 ou recibo de caixa"
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Observações
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-stone-200 p-2.5"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200 space-y-2.5">
            <label className="flex items-center gap-2 font-bold text-brand-950 cursor-pointer">
              <input
                type="checkbox"
                checked={markAsApproved}
                onChange={(e) => setMarkAsApproved(e.target.checked)}
              />
              Marcar imediatamente como Aprovado e confirmar o pedido
              {selectedOrder?.orderStatus === 'Aguardando pagamento'
                ? ' (efetiva baixa de reserva no estoque)'
                : ''}
            </label>

            <label className="flex items-start gap-2 font-semibold text-amber-900 cursor-pointer bg-amber-50 p-2.5 rounded-lg border border-amber-200">
              <input
                type="checkbox"
                required
                checked={confirmedIntent}
                onChange={(e) => setConfirmedIntent(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Confirmo a conferência manual deste recebimento demonstrativo. (No
                backend Laravel, esta ação exigirá permissão específica de
                aprovação financeira.)
              </span>
            </label>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-stone-100">
            <span className="text-[11px] text-stone-500 inline-flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
              Registro demonstrativo
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl border border-stone-200 font-semibold text-stone-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  !orderId ||
                  amountCents <= 0 ||
                  !confirmedIntent
                }
                className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? 'Salvando...' : 'Confirmar pagamento manual'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
