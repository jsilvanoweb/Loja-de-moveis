import { AlertTriangle, Power, X } from 'lucide-react';
import type { Supplier } from '../../../types/supplier';
import { supplierRepository } from '../../../services/supplierRepository';

interface DeleteSupplierModalProps {
  supplier: Supplier | null;
  onCancel: () => void;
  onConfirmDelete: () => Promise<void>;
  onDeactivateInstead: () => Promise<void>;
}

export function DeleteSupplierModal({
  supplier,
  onCancel,
  onConfirmDelete,
  onDeactivateInstead,
}: DeleteSupplierModalProps) {
  if (!supplier) return null;

  const linkedProductsCount = supplierRepository.getLinkedProducts(supplier.id).length;
  const linkedMovementsCount = supplierRepository.getLinkedMovements(supplier.id).length;
  const hasLinks = linkedProductsCount > 0 || linkedMovementsCount > 0;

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
              hasLinks ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-600'
            }`}
          >
            <AlertTriangle size={22} />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar"
            className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <h2 className="text-lg font-extrabold text-stone-900 mt-4">
          {hasLinks
            ? 'Fornecedor possui vínculos ativos'
            : `Excluir fornecedor "${supplier.tradeName}"?`}
        </h2>

        {hasLinks ? (
          <div className="mt-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed space-y-1.5">
            <p>
              Este fornecedor está vinculado a{' '}
              <strong>{linkedProductsCount} produto(s)</strong> e possui{' '}
              <strong>{linkedMovementsCount} entrada(s) de estoque</strong> no histórico.
            </p>
            <p>
              Para não apagar relacionamentos nem comprometer o histórico, a exclusão é bloqueada. Você pode <strong>desativá-lo</strong> mantendo todos os registros intactos.
            </p>
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-stone-600 mt-1.5 leading-relaxed">
            O fornecedor <strong>{supplier.tradeName}</strong> ({supplier.cnpj}) não possui produtos ou entradas vinculadas e será removido permanentemente.
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>

          {hasLinks ? (
            <button
              type="button"
              onClick={onDeactivateInstead}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
            >
              <Power size={14} />
              <span>
                {supplier.status === 'active'
                  ? 'Desativar Fornecedor'
                  : 'Manter Desativado'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onConfirmDelete}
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
