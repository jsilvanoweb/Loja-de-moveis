import { useEffect, useState, type FormEvent } from 'react';
import { BellRing, X } from 'lucide-react';
import type { Product } from '../../../types';

interface MinStockModalProps {
  product: Product | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSave: (productId: string, minStock: number) => Promise<void>;
}

export function MinStockModal({
  product,
  isSubmitting,
  onClose,
  onSave,
}: MinStockModalProps) {
  const [minStock, setMinStock] = useState('5');

  useEffect(() => {
    if (product) {
      setMinStock(String(product.minStock));
    }
  }, [product]);

  if (!product) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!product) return;
    await onSave(product.id, Math.max(0, Number(minStock) || 0));
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-sm p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <BellRing size={18} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                Estoque Mínimo
              </h2>
              <p className="text-xs text-stone-500 truncate max-w-[200px]">
                {product.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            Quantidade mínima para alerta (un.)
          </label>
          <input
            type="number"
            min="0"
            required
            value={minStock}
            onChange={(e) => setMinStock(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
          />
          <p className="text-[11px] text-stone-400 mt-1.5">
            Saldo atual: <strong>{product.stockQuantity} un.</strong>
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            Salvar Mínimo
          </button>
        </div>
      </form>
    </div>
  );
}
