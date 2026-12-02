import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownCircle, X } from 'lucide-react';
import type { Product } from '../../../types';
import type { StockExitInput, StockExitReason } from '../../../types/inventory';

interface StockExitModalProps {
  isOpen: boolean;
  products: Product[];
  initialProductId?: string;
  initialVariationId?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: StockExitInput) => Promise<void>;
}

const EXIT_REASONS: StockExitReason[] = [
  'Avaria',
  'Perda',
  'Uso interno',
  'Ajuste',
  'Outros',
];

export function StockExitModal({
  isOpen,
  products,
  initialProductId,
  initialVariationId,
  isSubmitting,
  onClose,
  onSubmit,
}: StockExitModalProps) {
  const [productId, setProductId] = useState(
    initialProductId || products[0]?.id || ''
  );
  const [variationId, setVariationId] = useState(initialVariationId || '');
  const [quantity, setQuantity] = useState('1');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState<StockExitReason>('Avaria');
  const [responsible, setResponsible] = useState('Ana Paula (Admin)');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const targetProdId = initialProductId || products[0]?.id || '';
      setProductId(targetProdId);
      const prod = products.find((p) => p.id === targetProdId);
      setVariationId(
        initialVariationId || (prod?.variations[0]?.id ?? '')
      );
      setQuantity('1');
      setError('');
    }
  }, [isOpen, initialProductId, initialVariationId, products]);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === productId);
  const variations = selectedProduct?.variations ?? [];
  const selectedVariation = variations.find((v) => v.id === variationId);
  const currentBalance =
    variations.length > 0
      ? selectedVariation?.stock ?? 0
      : selectedProduct?.stockQuantity ?? 0;

  const requestedQty = Number(quantity) || 0;
  const exceedsStock = requestedQty > currentBalance;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!productId) {
      setError('Selecione um produto.');
      return;
    }
    if (variations.length > 0 && !variationId) {
      setError('Selecione a variação.');
      return;
    }
    if (requestedQty <= 0) {
      setError('A quantidade retirada deve ser maior que zero.');
      return;
    }
    if (exceedsStock) {
      setError(
        `Saída bloqueada: você tentou retirar ${requestedQty} un., mas há apenas ${currentBalance} un. disponíveis.`
      );
      return;
    }
    if (!responsible.trim()) {
      setError('Informe o responsável pela saída.');
      return;
    }

    try {
      await onSubmit({
        productId,
        variationId: variations.length > 0 ? variationId : undefined,
        quantity: requestedQty,
        date,
        reason,
        responsible,
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar saída.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-xl max-h-[92vh] overflow-y-auto"
      >
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <ArrowDownCircle size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                Registrar Saída Manual
              </h2>
              <p className="text-xs text-stone-500">
                Baixa manual com proteção contra estoque negativo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs sm:text-sm">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Produto *
            </label>
            <select
              value={productId}
              onChange={(e) => {
                const nextId = e.target.value;
                setProductId(nextId);
                const prod = products.find((p) => p.id === nextId);
                setVariationId(prod?.variations[0]?.id ?? '');
                setError('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          {variations.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Variação *
              </label>
              <select
                value={variationId}
                onChange={(e) => {
                  setVariationId(e.target.value);
                  setError('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
              >
                {variations.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.type}: {v.name} ({v.sku}) — Disponível: {v.stock} un.
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Quantidade Retirada * (Disponível: {currentBalance} un.)
              </label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setError('');
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${
                  exceedsStock ? 'border-rose-400 bg-rose-50/50' : 'border-stone-200'
                }`}
              />
              {exceedsStock && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1">
                  Quantidade maior que o estoque disponível ({currentBalance} un.).
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Data *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Motivo da Saída *
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as StockExitReason)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
              >
                {EXIT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Responsável *
              </label>
              <input
                type="text"
                required
                value={responsible}
                onChange={(e) => setResponsible(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Observações
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Descreva o motivo ou ocorrência..."
              className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting || exceedsStock}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-stone-300 text-white text-xs font-bold cursor-pointer"
          >
            Confirmar Saída
          </button>
        </div>
      </form>
    </div>
  );
}
