import { AlertTriangle, Power, X } from 'lucide-react';
import type { Customer } from '../../../types/customer';

interface DeleteCustomerModalProps {
  customer: Customer | null;
  onCancel: () => void;
  onConfirmDelete: () => Promise<void>;
  onDeactivateInstead: () => Promise<void>;
}

export function DeleteCustomerModal({
  customer,
  onCancel,
  onConfirmDelete,
  onDeactivateInstead,
}: DeleteCustomerModalProps) {
  if (!customer) return null;

  const hasHistory =
    customer.ordersCount > 0 ||
    customer.totalSpent > 0 ||
    customer.demoFinancials.length > 0;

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
              hasHistory ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-600'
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
          {hasHistory
            ? 'Cliente possui histórico vinculado'
            : `Excluir "${customer.name}"?`}
        </h2>

        {hasHistory ? (
          <div className="mt-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed space-y-1.5">
            <p>
              Este cliente possui <strong>{customer.ordersCount} pedido(s)</strong> ou registros financeiros associados.
            </p>
            <p>
              Para não comprometer o histórico fiscal e financeiro, a exclusão é bloqueada. Você pode <strong>desativar o cadastro</strong> ou registrar uma solicitação LGPD de anonimização no perfil.
            </p>
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-stone-600 mt-1.5 leading-relaxed">
            O cliente <strong>{customer.name}</strong> ({customer.code}) não possui pedidos ou registros financeiros vinculados e será removido.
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

          {hasHistory ? (
            <button
              type="button"
              onClick={onDeactivateInstead}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
            >
              <Power size={14} />
              <span>
                {customer.status === 'active'
                  ? 'Desativar Cliente'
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
