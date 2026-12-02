import { useEffect, useState, type FormEvent } from 'react';
import { Sliders, X } from 'lucide-react';
import type { Product } from '../../../types';
import type { StockAdjustmentInput } from '../../../types/inventory';

interface StockAdjustmentModalProps {
  isOpen: boolean;
  products: Product[];
  initialProductId?: string;
  initialVariationId?: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: StockAdjustmentInput) => Promise<void>;
}

export function StockAdjustmentModal({
  isOpen,
  products,
  initialProductId,
  initialVariationId,
  isSubmitting,
  onClose,
  onSubmit,
}: StockAdjustmentModalProps) {
  const [productId, setProductId] = useState(
    initialProductId || products[0]?.id || ''
  );
  const [variationId, setVariationId] = useState(initialVariationId || '');
  const [newQuantity, setNewQuantity] = useState('0');
  const [reason, setReason] = useState('Conferência de inventário físico');
  const [responsible, setResponsible] = useState('Ana Paula (Admin)');
  const [dateTime, setDateTime] = useState(new Date().toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const targetProdId = initialProductId || products[0]?.id || '';
      setProductId(targetProdId);
      const prod = products.find((p) => p.id === targetProdId);
      const targetVarId = initialVariationId || (prod?.variations[0]?.id ?? '');
      setVariationId(targetVarId);

      const initialQty =
        prod && prod.variations.length > 0
          ? prod.variations.find((v) => v.id === targetVarId)?.stock ?? 0
          : prod?.stockQuantity ?? 0;

      setNewQuantity(String(initialQty));
      setDateTime(new Date().toISOString().slice(0, 16));
      setError('');
    }
  }, [isOpen, initialProductId, initialVariationId, products]);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === productId);
  const variations = selectedProduct?.variations ?? [];
  const selectedVariation = variations.find((v) => v.id === variationId);
  const previousStock =
    variations.length > 0
      ? selectedVariation?.stock ?? 0
      : selectedProduct?.stockQuantity ?? 0;

  const parsedNewQty = Number(newQuantity);
  const diff = Number.isNaN(parsedNewQty) ? 0 : parsedNewQty - previousStock;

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
    if (Number.isNaN(parsedNewQty) || parsedNewQty < 0) {
      setError('A nova quantidade não pode ser negativa.');
      return;
    }
    if (!reason.trim()) {
      setError('Informe o motivo do ajuste.');
      return;
    }

    try {
      await onSubmit({
        productId,
        variationId: variations.length > 0 ? variationId : undefined,
        newQuantity: parsedNewQty,
        reason,
        responsible,
        dateTime,
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar ajuste.');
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
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Sliders size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                Ajuste de Inventário
              </h2>
              <p className="text-xs text-stone-500">
                Corrija divergências entre estoque físico e sistema com registro no histórico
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
                const firstVarId = prod?.variations[0]?.id ?? '';
                setVariationId(firstVarId);
                const bal =
                  prod && prod.variations.length > 0
                    ? prod.variations[0].stock
                    : prod?.stockQuantity ?? 0;
                setNewQuantity(String(bal));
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
                  const vId = e.target.value;
                  setVariationId(vId);
                  const found = variations.find((v) => v.id === vId);
                  setNewQuantity(String(found?.stock ?? 0));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
              >
                {variations.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.type}: {v.name} ({v.sku}) — Atual: {v.stock} un.
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Resumo de divergência */}
          <div className="grid grid-cols-3 gap-3 bg-stone-50 p-3.5 rounded-2xl border border-stone-200/80 text-center">
            <div>
              <span className="text-[11px] text-stone-500 block">Qtd. Anterior</span>
              <strong className="text-lg font-extrabold text-stone-800">
                {previousStock} un.
              </strong>
            </div>
            <div>
              <span className="text-[11px] text-stone-500 block">Nova Qtd. *</span>
              <input
                type="number"
                min="0"
                required
                value={newQuantity}
                onChange={(e) => setNewQuantity(e.target.value)}
                className="w-24 text-center px-2 py-1 rounded-lg border border-brand-700 bg-white text-base font-extrabold text-brand-900"
              />
            </div>
            <div>
              <span className="text-[11px] text-stone-500 block">Diferença</span>
              <strong
                className={`text-lg font-extrabold ${
                  diff > 0
                    ? 'text-emerald-700'
                    : diff < 0
                      ? 'text-rose-600'
                      : 'text-stone-500'
                }`}
              >
                {diff > 0 ? `+${diff}` : diff} un.
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Motivo do Ajuste *
              </label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Data e Horário *
              </label>
              <input
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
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

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Observações
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalhes da contagem física..."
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
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
          >
            Registrar Ajuste
          </button>
        </div>
      </form>
    </div>
  );
}
