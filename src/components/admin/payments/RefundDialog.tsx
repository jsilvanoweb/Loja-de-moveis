import { useState } from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import {
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import type {
  PaymentTransaction,
  RefundRequestInput,
} from '../../../types/payment';

interface RefundDialogProps {
  transaction: PaymentTransaction | null;
  isSubmitting: boolean;
  onConfirm: (txId: string, input: RefundRequestInput) => void;
  onClose: () => void;
}

export function RefundDialog({
  transaction,
  isSubmitting,
  onConfirm,
  onClose,
}: RefundDialogProps) {
  const [type, setType] = useState<'total' | 'parcial'>('parcial');
  const [amountReais, setAmountReais] = useState(() => {
    if (!transaction) return '0';
    const remaining =
      transaction.paidAmountCents - transaction.refundedAmountCents;
    return String(fromCents(Math.round(remaining / 2)));
  });
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');

  if (!transaction) return null;

  const availableCents = Math.max(
    0,
    transaction.paidAmountCents - transaction.refundedAmountCents
  );
  const requestedCents =
    type === 'total' ? availableCents : toCents(Number(amountReais) || 0);
  const isInvalidAmount =
    requestedCents <= 0 || requestedCents > availableCents;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isInvalidAmount || !reason.trim()) return;
    onConfirm(transaction.id, {
      type,
      amountCents: requestedCents,
      reason: reason.trim(),
      notes: notes.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-brand-950 text-white">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-gold-400" />
            <h3 className="text-sm font-bold">
              Solicitar Reembolso (Demo) — {transaction.transactionCode}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-bold">Reembolso Demonstrativo & Regra de Estoque</p>
              <p className="mt-0.5">
                O registro original será preservado. O reembolso financeiro{' '}
                <strong>não devolve itens automaticamente ao estoque</strong>{' '}
                — caso haja retorno físico da mercadoria, utilize o módulo de
                Pedidos/Devolução.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-cream-50 border border-stone-200/80">
            <div>
              <span className="text-stone-400 block text-[11px]">
                Valor pago
              </span>
              <strong className="text-brand-950 text-sm">
                {formatCentsBRL(transaction.paidAmountCents)}
              </strong>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">
                Saldo disponível p/ estorno
              </span>
              <strong className="text-emerald-700 text-sm">
                {formatCentsBRL(availableCents)}
              </strong>
            </div>
          </div>

          <div className="flex gap-2">
            {(['parcial', 'total'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  if (t === 'total') {
                    setAmountReais(String(fromCents(availableCents)));
                  }
                }}
                className={`flex-1 h-9 rounded-xl font-bold border ${
                  type === t
                    ? 'bg-brand-900 text-white border-brand-900'
                    : 'bg-cream-50 text-stone-700 border-stone-200'
                }`}
              >
                {t === 'parcial' ? 'Reembolso Parcial' : 'Reembolso Total'}
              </button>
            ))}
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Valor a estornar (R$) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={fromCents(availableCents)}
              disabled={type === 'total'}
              value={type === 'total' ? fromCents(availableCents) : amountReais}
              onChange={(e) => setAmountReais(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold text-brand-950"
            />
            {isInvalidAmount && (
              <p className="text-rose-600 mt-1">
                O valor deve ser maior que zero e não pode ultrapassar{' '}
                {formatCentsBRL(availableCents)}.
              </p>
            )}
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Motivo do reembolso *
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: Desistência, cobrança duplicada demonstrativa, acordo comercial..."
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Observações internas
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-stone-200 p-2.5"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-stone-200 font-semibold text-stone-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isInvalidAmount || !reason.trim()}
              className="h-10 px-4 rounded-xl bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white font-bold"
            >
              {isSubmitting ? 'Registrando...' : 'Confirmar reembolso (Demo)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
