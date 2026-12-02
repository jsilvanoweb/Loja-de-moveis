import { AlertTriangle, X } from 'lucide-react';
import type { Product } from '../../../types';

interface DeleteProductModalProps {
  product: Product | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteProductModal({
  product,
  onCancel,
  onConfirm,
}: DeleteProductModalProps) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onCancel}
      />
      <div className="relative z-10 bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle size={22} />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancelar"
            className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <h2 className="text-lg font-extrabold text-stone-900 mt-4">
          Excluir produto?
        </h2>
        <p className="text-xs sm:text-sm text-stone-600 mt-1.5 leading-relaxed">
          Você está prestes a remover{' '}
          <strong className="text-stone-900">{product.name}</strong> (SKU:{' '}
          <span className="font-mono">{product.sku}</span>) do catálogo e da loja pública. Esta ação não pode ser desfeita.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
          >
            Confirmar Exclusão
          </button>
        </div>
      </div>
    </div>
  );
}
