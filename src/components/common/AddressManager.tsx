import { useState } from 'react';
import { Check, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import type { CustomerAddress } from '../../types/customer';

interface AddressManagerProps {
  addresses: CustomerAddress[];
  onChange: (next: CustomerAddress[]) => void;
}

const EMPTY_DRAFT: Omit<CustomerAddress, 'id'> = {
  label: 'Principal',
  zipCode: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: 'SP',
  reference: '',
  isPrimary: true,
  isBilling: true,
  isDelivery: true,
};

export function AddressManager({ addresses, onChange }: AddressManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState<Omit<CustomerAddress, 'id'>>(EMPTY_DRAFT);
  const [error, setError] = useState('');

  function openAdd() {
    setEditingId(null);
    setDraft({
      ...EMPTY_DRAFT,
      label: addresses.length === 0 ? 'Principal' : `Endereço ${addresses.length + 1}`,
      isPrimary: addresses.length === 0,
      isBilling: addresses.length === 0,
      isDelivery: true,
    });
    setError('');
    setIsAdding(true);
  }

  function openEdit(addr: CustomerAddress) {
    setIsAdding(false);
    setEditingId(addr.id);
    setDraft({
      label: addr.label,
      zipCode: addr.zipCode,
      street: addr.street,
      number: addr.number,
      complement: addr.complement ?? '',
      neighborhood: addr.neighborhood,
      city: addr.city,
      state: addr.state,
      reference: addr.reference ?? '',
      isPrimary: addr.isPrimary,
      isBilling: addr.isBilling,
      isDelivery: addr.isDelivery,
    });
    setError('');
  }

  function handleSaveDraft() {
    if (!draft.street.trim() || !draft.city.trim() || draft.state.trim().length !== 2) {
      setError('Preencha rua, cidade e UF (2 letras).');
      return;
    }

    const cleanDraft: Omit<CustomerAddress, 'id'> = {
      ...draft,
      label: draft.label.trim() || 'Endereço',
      state: draft.state.trim().toUpperCase(),
    };

    if (editingId) {
      const next = addresses.map((a) => {
        if (a.id === editingId) return { id: editingId, ...cleanDraft };
        return {
          ...a,
          isPrimary: cleanDraft.isPrimary ? false : a.isPrimary,
          isBilling: cleanDraft.isBilling ? false : a.isBilling,
          isDelivery: cleanDraft.isDelivery ? false : a.isDelivery,
        };
      });
      onChange(next);
      setEditingId(null);
    } else {
      const created: CustomerAddress = {
        id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        ...cleanDraft,
      };
      const base = addresses.map((a) => ({
        ...a,
        isPrimary: created.isPrimary ? false : a.isPrimary,
        isBilling: created.isBilling ? false : a.isBilling,
        isDelivery: created.isDelivery ? false : a.isDelivery,
      }));
      onChange([...base, created]);
      setIsAdding(false);
    }
    setError('');
  }

  function handleRemove(id: string) {
    const remaining = addresses.filter((a) => a.id !== id);
    if (remaining.length > 0 && !remaining.some((a) => a.isPrimary)) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    onChange(remaining);
  }

  function setRole(id: string, role: 'isPrimary' | 'isBilling' | 'isDelivery') {
    onChange(
      addresses.map((a) => ({
        ...a,
        [role]: a.id === id,
      }))
    );
  }

  const showEditor = isAdding || editingId !== null;

  return (
    <div className="space-y-4">
      {addresses.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`p-4 rounded-2xl border text-xs space-y-2 ${
                addr.isPrimary
                  ? 'border-brand-700 bg-brand-50/40'
                  : 'border-stone-200 bg-stone-50/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-stone-900">
                  <MapPin size={14} className="text-brand-800 shrink-0" />
                  <span>{addr.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(addr)}
                    className="p-1 rounded-lg text-stone-500 hover:bg-white hover:text-brand-900 cursor-pointer"
                    title="Editar endereço"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(addr.id)}
                    className="p-1 rounded-lg text-stone-400 hover:bg-white hover:text-rose-600 cursor-pointer"
                    title="Remover endereço"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <p className="text-stone-700 leading-relaxed">
                {addr.street}, {addr.number || 'S/N'}
                {addr.complement ? ` — ${addr.complement}` : ''}
                <br />
                {addr.neighborhood ? `${addr.neighborhood} • ` : ''}
                {addr.city}/{addr.state}
                {addr.zipCode ? ` • CEP ${addr.zipCode}` : ''}
              </p>
              {addr.reference && (
                <p className="text-[11px] text-stone-500">Ref.: {addr.reference}</p>
              )}

              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setRole(addr.id, 'isPrimary')}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                    addr.isPrimary
                      ? 'bg-brand-900 text-white border-brand-900'
                      : 'bg-white text-stone-500 border-stone-200'
                  }`}
                >
                  Principal
                </button>
                <button
                  type="button"
                  onClick={() => setRole(addr.id, 'isBilling')}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                    addr.isBilling
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-white text-stone-500 border-stone-200'
                  }`}
                >
                  Cobrança
                </button>
                <button
                  type="button"
                  onClick={() => setRole(addr.id, 'isDelivery')}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                    addr.isDelivery
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-white text-stone-500 border-stone-200'
                  }`}
                >
                  Entrega
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showEditor ? (
        <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-stone-800">
              {editingId ? 'Editar Endereço' : 'Novo Endereço'}
            </p>
            {error && <span className="text-xs font-semibold text-rose-600">{error}</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
            <input
              type="text"
              value={draft.label}
              onChange={(e) => setDraft({ ...draft, label: e.target.value })}
              placeholder="Rótulo (Casa, Trabalho...)"
              className="sm:col-span-4 px-3 py-2 rounded-xl border border-stone-200 bg-white"
            />
            <input
              type="text"
              value={draft.zipCode}
              onChange={(e) => setDraft({ ...draft, zipCode: e.target.value })}
              placeholder="CEP"
              className="sm:col-span-3 px-3 py-2 rounded-xl border border-stone-200 bg-white"
            />
            <input
              type="text"
              value={draft.street}
              onChange={(e) => setDraft({ ...draft, street: e.target.value })}
              placeholder="Rua / Avenida *"
              className="sm:col-span-5 px-3 py-2 rounded-xl border border-stone-200 bg-white"
            />

            <input
              type="text"
              value={draft.number}
              onChange={(e) => setDraft({ ...draft, number: e.target.value })}
              placeholder="Número"
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-stone-200 bg-white"
            />
            <input
              type="text"
              value={draft.complement ?? ''}
              onChange={(e) => setDraft({ ...draft, complement: e.target.value })}
              placeholder="Complemento"
              className="sm:col-span-4 px-3 py-2 rounded-xl border border-stone-200 bg-white"
            />
            <input
              type="text"
              value={draft.neighborhood}
              onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })}
              placeholder="Bairro"
              className="sm:col-span-3 px-3 py-2 rounded-xl border border-stone-200 bg-white"
            />
            <input
              type="text"
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
              placeholder="Cidade *"
              className="sm:col-span-2 px-3 py-2 rounded-xl border border-stone-200 bg-white"
            />
            <input
              type="text"
              maxLength={2}
              value={draft.state}
              onChange={(e) =>
                setDraft({ ...draft, state: e.target.value.toUpperCase() })
              }
              placeholder="UF *"
              className="sm:col-span-1 px-2.5 py-2 rounded-xl border border-stone-200 bg-white uppercase text-center"
            />

            <input
              type="text"
              value={draft.reference ?? ''}
              onChange={(e) => setDraft({ ...draft, reference: e.target.value })}
              placeholder="Ponto de referência"
              className="sm:col-span-12 px-3 py-2 rounded-xl border border-stone-200 bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex flex-wrap gap-4 font-semibold text-stone-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isPrimary}
                  onChange={(e) => setDraft({ ...draft, isPrimary: e.target.checked })}
                />
                <span>Principal</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isBilling}
                  onChange={(e) => setDraft({ ...draft, isBilling: e.target.checked })}
                />
                <span>Cobrança</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isDelivery}
                  onChange={(e) => setDraft({ ...draft, isDelivery: e.target.checked })}
                />
                <span>Entrega</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingId(null);
                  setError('');
                }}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-brand-900 text-white font-bold cursor-pointer"
              >
                <Check size={13} />
                <span>Confirmar Endereço</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-dashed border-brand-700/50 bg-brand-50/40 hover:bg-brand-50 text-xs font-bold text-brand-900 cursor-pointer"
        >
          <Plus size={14} />
          <span>Adicionar Endereço</span>
        </button>
      )}
    </div>
  );
}
