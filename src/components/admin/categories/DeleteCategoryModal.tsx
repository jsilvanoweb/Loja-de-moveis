import { useState } from 'react';
import { AlertTriangle, ArrowRightLeft, X } from 'lucide-react';
import type { Category } from '../../../types';

interface DeleteCategoryModalProps {
  category: Category | null;
  allCategories: Category[];
  onCancel: () => void;
  onConfirm: (transferToCategoryId?: string) => Promise<void>;
}

export function DeleteCategoryModal({
  category,
  allCategories,
  onCancel,
  onConfirm,
}: DeleteCategoryModalProps) {
  const [targetId, setTargetId] = useState('');

  if (!category) return null;

  const hasLinkedProducts = category.productCount > 0;
  const availableTargets = allCategories.filter((c) => c.id !== category.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onCancel}
      />
      <div className="relative z-10 bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              hasLinkedProducts
                ? 'bg-amber-100 text-amber-700'
                : 'bg-rose-100 text-rose-600'
            }`}
          >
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
          {hasLinkedProducts
            ? 'Categoria possui produtos vinculados'
            : `Excluir categoria "${category.name}"?`}
        </h2>

        {hasLinkedProducts ? (
          <div className="mt-2.5 space-y-4">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              Existem <strong>{category.productCount} produto(s)</strong> associado(s) a{' '}
              <strong>{category.name}</strong>. Para proteger o catálogo, transfira os produtos para outra categoria antes de excluir.
            </div>

            {availableTargets.length > 0 ? (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Transferir produtos para:
                </label>
                <div className="relative">
                  <ArrowRightLeft
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                  />
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-brand-700"
                  >
                    <option value="">Selecione a categoria de destino...</option>
                    {availableTargets.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.name} ({target.productCount} itens)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <p className="text-xs text-rose-600 font-semibold">
                Não há outra categoria cadastrada para receber os produtos. Crie uma nova categoria antes de excluir esta.
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-stone-600 mt-1.5 leading-relaxed">
            A categoria <strong>{category.name}</strong> não possui produtos vinculados e será removida permanentemente da loja e do painel.
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>

          {hasLinkedProducts ? (
            <button
              type="button"
              disabled={!targetId}
              onClick={() => onConfirm(targetId)}
              className="px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:bg-stone-300 text-white text-xs font-bold cursor-pointer"
            >
              Transferir Produtos e Excluir
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onConfirm()}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Confirmar Exclusão
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
