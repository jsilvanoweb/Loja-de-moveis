import { useState } from 'react';
import { Check, Pencil, Plus, Power, X } from 'lucide-react';
import {
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import type { DeliveryType } from '../../../types/order';
import type {
  ShippingMethodCode,
  ShippingMethodConfig,
} from '../../../types/shipping';

interface ShippingMethodsProps {
  methods: ShippingMethodConfig[];
  onSaveMethod: (method: ShippingMethodConfig) => void;
}

export function ShippingMethods({
  methods,
  onSaveMethod,
}: ShippingMethodsProps) {
  const [editing, setEditing] = useState<ShippingMethodConfig | null>(null);

  const openNewCustom = () => {
    setEditing({
      id: `meth-custom-${Date.now()}`,
      code: 'custom',
      name: '',
      description: '',
      orderDeliveryType: 'Transportadora',
      minDays: 3,
      maxDays: 7,
      basePriceCents: 7900,
      supportedRegionIds: ['reg-sp-capital', 'reg-sp-interior', 'reg-brasil'],
      maxWeightKg: 500,
      maxDimensionsCm: { height: 220, width: 300, depth: 150 },
      enabled: true,
      displayOrder: methods.length + 1,
      requiresAddress: true,
      includesAssemblyOption: false,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-50/70 border border-brand-200 rounded-2xl p-4 text-xs text-brand-950">
        <span>
          <strong>Reflexo automático:</strong> modalidades ativas compatíveis
          com o endereço e peso/dimensões dos itens aparecem automaticamente na
          página do produto, carrinho e checkout.
        </span>
        <button
          type="button"
          onClick={openNewCustom}
          className="h-9 px-3.5 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nova Modalidade Personalizada
        </button>
      </div>

      {editing && (
        <div className="bg-white rounded-2xl border border-brand-300 p-5 space-y-4 shadow-sm text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-brand-950">
              {editing.name ? `Editar: ${editing.name}` : 'Nova Modalidade de Entrega'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="p-1 rounded-lg hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-stone-600 mb-1">Nome *</label>
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Tipo base no pedido
              </label>
              <select
                value={editing.orderDeliveryType}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    orderDeliveryType: e.target.value as DeliveryType,
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white"
              >
                <option value="Entrega própria">Entrega própria</option>
                <option value="Transportadora">Transportadora</option>
                <option value="Retirada na loja">Retirada na loja</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Valor inicial (R$)
              </label>
              <input
                type="number"
                step="0.01"
                value={fromCents(editing.basePriceCents)}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    basePriceCents: toCents(Number(e.target.value) || 0),
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-stone-200"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block font-bold text-stone-600 mb-1">
                Descrição
              </label>
              <input
                type="text"
                value={editing.description}
                onChange={(e) =>
                  setEditing({ ...editing, description: e.target.value })
                }
                className="w-full h-9 px-3 rounded-lg border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Prazo mín. / máx. (dias)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={editing.minDays}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      minDays: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-1/2 h-9 px-2 rounded-lg border border-stone-200"
                />
                <input
                  type="number"
                  min={1}
                  value={editing.maxDays}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      maxDays: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-1/2 h-9 px-2 rounded-lg border border-stone-200"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Limite de peso (kg)
              </label>
              <input
                type="number"
                min={1}
                value={editing.maxWeightKg}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    maxWeightKg: Math.max(1, Number(e.target.value) || 1),
                  })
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
                value={editing.displayOrder}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    displayOrder: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-stone-200"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Dimensões máx. A × L × P (cm)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={editing.maxDimensionsCm.height}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      maxDimensionsCm: {
                        ...editing.maxDimensionsCm,
                        height: Number(e.target.value) || 100,
                      },
                    })
                  }
                  className="w-1/3 h-9 px-2 rounded-lg border border-stone-200"
                />
                <input
                  type="number"
                  value={editing.maxDimensionsCm.width}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      maxDimensionsCm: {
                        ...editing.maxDimensionsCm,
                        width: Number(e.target.value) || 100,
                      },
                    })
                  }
                  className="w-1/3 h-9 px-2 rounded-lg border border-stone-200"
                />
                <input
                  type="number"
                  value={editing.maxDimensionsCm.depth}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      maxDimensionsCm: {
                        ...editing.maxDimensionsCm,
                        depth: Number(e.target.value) || 100,
                      },
                    })
                  }
                  className="w-1/3 h-9 px-2 rounded-lg border border-stone-200"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-stone-600 mb-1">
                Código interno
              </label>
              <input
                type="text"
                value={editing.code}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    code: e.target.value as ShippingMethodCode,
                  })
                }
                className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-stone-50"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-9 px-4 rounded-xl border border-stone-200 font-semibold text-stone-600"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (!editing.name.trim()) return;
                onSaveMethod(editing);
                setEditing(null);
              }}
              className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Salvar modalidade
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {methods.map((m) => (
          <div
            key={m.id}
            className={`bg-white rounded-2xl border p-5 shadow-xs space-y-3 ${
              m.enabled ? 'border-stone-200/90' : 'border-stone-200 opacity-70'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-cream-100 text-brand-950 text-[11px] font-bold flex items-center justify-center">
                    {m.displayOrder}
                  </span>
                  <h3 className="text-sm font-extrabold text-brand-950">
                    {m.name}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      m.enabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-stone-100 text-stone-500 border-stone-200'
                    }`}
                  >
                    {m.enabled ? 'Ativa' : 'Inativa'}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-1">{m.description}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSaveMethod({ ...m, enabled: !m.enabled })}
                  className={`p-2 rounded-xl border ${
                    m.enabled
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-stone-200 bg-white text-stone-500'
                  }`}
                >
                  <Power className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(m)}
                  className="p-2 rounded-xl border border-stone-200 text-brand-900 hover:bg-cream-50"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 text-[11px]">
              <div>
                <span className="text-stone-400 block">Valor base</span>
                <strong>{formatCentsBRL(m.basePriceCents)}</strong>
              </div>
              <div>
                <span className="text-stone-400 block">Prazo</span>
                <strong>
                  {m.minDays} a {m.maxDays} dias
                </strong>
              </div>
              <div>
                <span className="text-stone-400 block">Limite peso/dim.</span>
                <strong>
                  {m.maxWeightKg} kg ({m.maxDimensionsCm.height}×
                  {m.maxDimensionsCm.width} cm)
                </strong>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
