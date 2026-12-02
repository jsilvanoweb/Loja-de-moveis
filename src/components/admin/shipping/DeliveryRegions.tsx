import { useState } from 'react';
import { MapPin, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import type {
  DeliveryRegion,
  RegionScopeType,
  ShippingMethodConfig,
} from '../../../types/shipping';

interface DeliveryRegionsProps {
  regions: DeliveryRegion[];
  methods: ShippingMethodConfig[];
  onSaveRegion: (region: Omit<DeliveryRegion, 'id'> & { id?: string }) => void;
  onDeleteRegion: (id: string) => void;
}

export function DeliveryRegions({
  regions,
  methods,
  onSaveRegion,
  onDeleteRegion,
}: DeliveryRegionsProps) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [name, setName] = useState('');
  const [scopeType, setScopeType] = useState<RegionScopeType>('zip_range');
  const [state, setState] = useState('SP');
  const [city, setCity] = useState('');
  const [zipStart, setZipStart] = useState('01000000');
  const [zipEnd, setZipEnd] = useState('09999999');
  const [priority, setPriority] = useState(90);
  const [fixedFeeReais, setFixedFeeReais] = useState('49');
  const [perKgReais, setPerKgReais] = useState('0.8');
  const [minDays, setMinDays] = useState(2);
  const [maxDays, setMaxDays] = useState(5);
  const [maxWeightKg, setMaxWeightKg] = useState(800);
  const [freeMinReais, setFreeMinReais] = useState('2499');
  const [assemblyAvailable, setAssemblyAvailable] = useState(true);
  const [selectedMethods, setSelectedMethods] = useState<string[]>([]);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const startEdit = (r?: DeliveryRegion) => {
    setEditingId(r?.id);
    setName(r?.name ?? '');
    setScopeType(r?.scopeType ?? 'zip_range');
    setState(r?.state ?? 'SP');
    setCity(r?.city ?? '');
    setZipStart(r?.zipStart ?? '01000000');
    setZipEnd(r?.zipEnd ?? '09999999');
    setPriority(r?.priority ?? 90);
    setFixedFeeReais(r ? String(fromCents(r.fixedFeeCents)) : '49');
    setPerKgReais(r ? String(fromCents(r.perKgCents)) : '0.8');
    setMinDays(r?.minDays ?? 2);
    setMaxDays(r?.maxDays ?? 5);
    setMaxWeightKg(r?.maxWeightKg ?? 800);
    setFreeMinReais(
      r?.freeShippingMinCents ? String(fromCents(r.freeShippingMinCents)) : ''
    );
    setAssemblyAvailable(r?.assemblyAvailable ?? true);
    setSelectedMethods(
      r?.availableMethodIds ?? methods.map((m) => m.id)
    );
    setStatus(r?.status ?? 'active');
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveRegion({
      id: editingId,
      name: name.trim(),
      scopeType,
      state: state.trim() || undefined,
      city: city.trim() || undefined,
      zipStart: zipStart.trim() || undefined,
      zipEnd: zipEnd.trim() || undefined,
      priority,
      fixedFeeCents: toCents(Number(fixedFeeReais) || 0),
      perKgCents: toCents(Number(perKgReais) || 0),
      perCubicMeterCents: 2500,
      minDays,
      maxDays,
      minOrderCents: 0,
      maxWeightKg,
      availableMethodIds: selectedMethods,
      assemblyAvailable,
      freeShippingMinCents: freeMinReais
        ? toCents(Number(freeMinReais) || 0)
        : null,
      status,
    });
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-50/70 border border-brand-200 rounded-2xl p-4 text-xs text-brand-950">
        <span>
          <strong>Critério de prioridade única:</strong> caso um CEP ou cidade
          corresponda a mais de uma regra, apenas a região de{' '}
          <strong>maior prioridade</strong> será aplicada, evitando conflitos de
          tarifa.
        </span>
        <button
          type="button"
          onClick={() => startEdit()}
          className="h-9 px-3.5 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nova Região Atendida
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-brand-300 p-5 space-y-4 shadow-sm text-xs"
        >
          <div className="flex justify-between items-center">
            <h4 className="text-sm font-extrabold text-brand-950">
              {editingId ? 'Editar Região' : 'Cadastrar Região'}
            </h4>
            <button type="button" onClick={() => setOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Nome da região *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 sm:col-span-2"
            />
            <select
              value={scopeType}
              onChange={(e) => setScopeType(e.target.value as RegionScopeType)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            >
              <option value="zip_range">Faixa de CEP</option>
              <option value="city">Cidade</option>
              <option value="state">Estado</option>
              <option value="neighborhood">Bairro</option>
              <option value="custom">Região personalizada</option>
            </select>
            <input
              placeholder="UF (ex: SP)"
              value={state}
              onChange={(e) => setState(e.target.value.toUpperCase())}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="CEP inicial (8 dígitos)"
              value={zipStart}
              onChange={(e) => setZipStart(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="CEP final (8 dígitos)"
              value={zipEnd}
              onChange={(e) => setZipEnd(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              placeholder="Prioridade (maior vence)"
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value) || 10)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor fixo (R$)"
              value={fixedFeeReais}
              onChange={(e) => setFixedFeeReais(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor por kg (R$)"
              value={perKgReais}
              onChange={(e) => setPerKgReais(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              placeholder="Frete grátis acima de (R$)"
              value={freeMinReais}
              onChange={(e) => setFreeMinReais(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              placeholder="Prazo mín. (dias)"
              value={minDays}
              onChange={(e) => setMinDays(Number(e.target.value) || 1)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              placeholder="Prazo máx. (dias)"
              value={maxDays}
              onChange={(e) => setMaxDays(Number(e.target.value) || 2)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 font-bold text-brand-950">
              <input
                type="checkbox"
                checked={assemblyAvailable}
                onChange={(e) => setAssemblyAvailable(e.target.checked)}
              />
              Montagem de móveis disponível nesta região
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'active' | 'inactive')
              }
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white font-semibold"
            >
              <option value="active">Região ativa</option>
              <option value="inactive">Região inativa</option>
            </select>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-9 px-4 rounded-xl border border-stone-200 font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold"
            >
              Salvar região
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {regions.map((r) => (
          <div
            key={r.id}
            className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-3 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-5 h-5 text-brand-900 shrink-0" />
                <div>
                  <h4 className="text-sm font-extrabold text-brand-950">
                    {r.name}
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    Prioridade: <strong>{r.priority}</strong> •{' '}
                    {r.zipStart && r.zipEnd
                      ? `CEP ${r.zipStart} a ${r.zipEnd}`
                      : r.scopeType}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(r)}
                  className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRegion(r.id)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 text-[11px]">
              <div>
                <span className="text-stone-400 block">Base / Kg</span>
                <strong>
                  {formatCentsBRL(r.fixedFeeCents)} +{' '}
                  {formatCentsBRL(r.perKgCents)}/kg
                </strong>
              </div>
              <div>
                <span className="text-stone-400 block">Prazo</span>
                <strong>
                  {r.minDays} a {r.maxDays} dias
                </strong>
              </div>
              <div>
                <span className="text-stone-400 block">Frete grátis</span>
                <strong className="text-emerald-700">
                  {r.freeShippingMinCents
                    ? `≥ ${formatCentsBRL(r.freeShippingMinCents)}`
                    : '—'}
                </strong>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
