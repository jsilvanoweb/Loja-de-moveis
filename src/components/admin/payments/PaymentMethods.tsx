import { useState } from 'react';
import { Check, Pencil, Power, X } from 'lucide-react';
import {
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import type {
  PaymentMethodConfig,
  StorePaymentMethodCode,
} from '../../../types/payment';

interface PaymentMethodsProps {
  methods: PaymentMethodConfig[];
  onUpdateMethod: (
    code: StorePaymentMethodCode,
    patch: Partial<Omit<PaymentMethodConfig, 'code' | 'orderPaymentMethod'>>
  ) => void;
}

export function PaymentMethods({
  methods,
  onUpdateMethod,
}: PaymentMethodsProps) {
  const [editingCode, setEditingCode] =
    useState<StorePaymentMethodCode | null>(null);
  const [draft, setDraft] = useState<PaymentMethodConfig | null>(null);

  const startEdit = (method: PaymentMethodConfig) => {
    setEditingCode(method.code);
    setDraft({ ...method });
  };

  const saveEdit = () => {
    if (!draft) return;
    onUpdateMethod(draft.code, {
      displayName: draft.displayName,
      description: draft.description,
      displayOrder: draft.displayOrder,
      minAmountCents: draft.minAmountCents,
      maxAmountCents: draft.maxAmountCents,
      discountPercent: draft.discountPercent,
      discountFixedCents: draft.discountFixedCents,
      surchargePercent: draft.surchargePercent,
      surchargeFixedCents: draft.surchargeFixedCents,
      estimatedFeePercent: draft.estimatedFeePercent,
      instructions: draft.instructions,
    });
    setEditingCode(null);
    setDraft(null);
  };

  return (
    <div className="space-y-4">
      <div className="bg-brand-50/70 border border-brand-200 rounded-2xl p-4 text-xs text-brand-950">
        <strong>Reflexo automático no Checkout e Catálogo:</strong> ao ativar,
        desativar ou alterar descontos e valores mínimos/máximos aqui, as opções
        exibidas no checkout da loja virtual são atualizadas imediatamente.
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {methods.map((method) => {
          const isEditing = editingCode === method.code && draft;

          return (
            <div
              key={method.code}
              className={`bg-white rounded-2xl border p-5 shadow-xs space-y-3 ${
                method.enabled
                  ? 'border-stone-200/90'
                  : 'border-stone-200 opacity-75 bg-stone-50/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-cream-100 text-brand-950 text-[11px] font-bold flex items-center justify-center">
                      {method.displayOrder}
                    </span>
                    <h3 className="text-sm font-extrabold text-brand-950">
                      {method.displayName}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        method.enabled
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-stone-100 text-stone-500 border-stone-200'
                      }`}
                    >
                      {method.enabled ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    {method.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMethod(method.code, { enabled: !method.enabled })
                    }
                    title={method.enabled ? 'Desativar' : 'Ativar'}
                    className={`p-2 rounded-xl border text-xs font-bold transition-colors ${
                      method.enabled
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-100'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      isEditing ? setEditingCode(null) : startEdit(method)
                    }
                    className="p-2 rounded-xl border border-stone-200 hover:bg-cream-50 text-brand-900"
                    title="Configurar regras"
                  >
                    {isEditing ? (
                      <X className="w-4 h-4" />
                    ) : (
                      <Pencil className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {!isEditing ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-stone-100 text-[11px]">
                  <div>
                    <span className="text-stone-400 block">Mínimo</span>
                    <strong>{formatCentsBRL(method.minAmountCents)}</strong>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Máximo</span>
                    <strong>
                      {method.maxAmountCents !== null
                        ? formatCentsBRL(method.maxAmountCents)
                        : 'Sem limite'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Desconto</span>
                    <strong className="text-emerald-700">
                      {method.discountPercent > 0
                        ? `${method.discountPercent}%`
                        : method.discountFixedCents > 0
                        ? formatCentsBRL(method.discountFixedCents)
                        : '—'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-stone-400 block">Taxa estimada</span>
                    <strong>{method.estimatedFeePercent}%</strong>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-3 border-t border-stone-200 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">
                        Nome de exibição
                      </label>
                      <input
                        type="text"
                        value={draft.displayName}
                        onChange={(e) =>
                          setDraft({ ...draft, displayName: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">
                        Ordem de exibição
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={draft.displayOrder}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            displayOrder: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-stone-600 mb-1">
                        Descrição
                      </label>
                      <input
                        type="text"
                        value={draft.description}
                        onChange={(e) =>
                          setDraft({ ...draft, description: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">
                        Valor mínimo (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={fromCents(draft.minAmountCents)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            minAmountCents: toCents(Number(e.target.value) || 0),
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">
                        Valor máximo (R$, vazio = livre)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={
                          draft.maxAmountCents !== null
                            ? fromCents(draft.maxAmountCents)
                            : ''
                        }
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            maxAmountCents: e.target.value
                              ? toCents(Number(e.target.value) || 0)
                              : null,
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">
                        Desconto (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={100}
                        value={draft.discountPercent}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            discountPercent: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">
                        Desconto fixo (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={fromCents(draft.discountFixedCents)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            discountFixedCents: toCents(
                              Number(e.target.value) || 0
                            ),
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">
                        Acréscimo (%)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={100}
                        value={draft.surchargePercent}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            surchargePercent: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-600 mb-1">
                        Taxa estimada intermediação (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min={0}
                        max={50}
                        value={draft.estimatedFeePercent}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            estimatedFeePercent: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-stone-200"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-stone-600 mb-1">
                        Instruções ao cliente
                      </label>
                      <textarea
                        rows={2}
                        value={draft.instructions}
                        onChange={(e) =>
                          setDraft({ ...draft, instructions: e.target.value })
                        }
                        className="w-full rounded-lg border border-stone-200 p-2"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingCode(null)}
                      className="h-8 px-3 rounded-lg border border-stone-200 font-semibold text-stone-600"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={saveEdit}
                      className="h-8 px-3 rounded-lg bg-brand-900 text-white font-bold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Salvar forma
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
