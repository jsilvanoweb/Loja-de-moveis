import { useState } from 'react';
import { AlertTriangle, Ban, X } from 'lucide-react';
import type { Order } from '../../../types/order';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface OrderCancelModalProps {
  order: Order | null;
  isSubmitting: boolean;
  onConfirm: (orderId: string, reason: string) => void;
  onClose: () => void;
}

const PRESET_REASONS = [
  'Desistência do cliente',
  'Pagamento não identificado no prazo',
  'Erro no preenchimento do pedido',
  'Endereço fora da área de entrega',
  'Outro motivo',
];

export function OrderCancelModal({
  order,
  isSubmitting,
  onConfirm,
  onClose,
}: OrderCancelModalProps) {
  const [selectedPreset, setSelectedPreset] = useState(PRESET_REASONS[0]);
  const [customReason, setCustomReason] = useState('');

  if (!order) return null;

  const finalReason =
    selectedPreset === 'Outro motivo'
      ? customReason.trim()
      : customReason.trim()
      ? `${selectedPreset} — ${customReason.trim()}`
      : selectedPreset;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalReason) return;
    onConfirm(order.id, finalReason);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-stone-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-700">
            <Ban className="w-5 h-5" />
            <h3 className="text-sm font-bold">
              Cancelar Pedido {order.orderNumber}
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-bold">Histórico preservado & estoque devolvido</p>
              <p className="mt-0.5 text-amber-800">
                O pedido de {order.customerNameSnapshot} (
                {formatCurrencyBRL(order.total)}) permanecerá no histórico como
                Cancelado. Itens reservados ou baixados retornarão automaticamente
                ao estoque.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Motivo principal
            </label>
            <select
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold text-brand-950 bg-white"
            >
              {PRESET_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Detalhes do cancelamento{' '}
              {selectedPreset === 'Outro motivo' ? '*' : '(opcional)'}
            </label>
            <textarea
              rows={3}
              required={selectedPreset === 'Outro motivo'}
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Descreva o motivo registrado com o cliente..."
              className="w-full rounded-xl border border-stone-200 p-3 text-xs text-brand-950 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !finalReason}
              className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold transition-colors"
            >
              {isSubmitting ? 'Cancelando...' : 'Confirmar cancelamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
