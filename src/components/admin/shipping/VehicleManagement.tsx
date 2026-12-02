import { useState } from 'react';
import { Pencil, Plus, Truck, X } from 'lucide-react';
import type { DeliveryVehicle } from '../../../types/shipping';

interface VehicleManagementProps {
  vehicles: DeliveryVehicle[];
  onSaveVehicle: (
    vehicle: Omit<DeliveryVehicle, 'id'> & { id?: string }
  ) => void;
}

export function VehicleManagement({
  vehicles,
  onSaveVehicle,
}: VehicleManagementProps) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [code, setCode] = useState('');
  const [model, setModel] = useState('');
  const [demoPlate, setDemoPlate] = useState('');
  const [capacityDescription, setCapacityDescription] = useState('');
  const [maxWeightKg, setMaxWeightKg] = useState(2500);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const startEdit = (v?: DeliveryVehicle) => {
    setEditingId(v?.id);
    setCode(v?.code ?? `VEI-0${vehicles.length + 1}`);
    setModel(v?.model ?? '');
    setDemoPlate(v?.demoPlate ?? 'DEM-0000');
    setCapacityDescription(v?.capacityDescription ?? '');
    setMaxWeightKg(v?.maxWeightKg ?? 2500);
    setStatus(v?.status ?? 'active');
    setOpen(true);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs text-xs">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
          <Truck className="w-4 h-4 text-brand-900" />
          Veículos (Placas Demonstrativas)
        </h3>
        <button
          type="button"
          onClick={() => startEdit()}
          className="h-9 px-3 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Novo Veículo
        </button>
      </div>

      {open && (
        <div className="p-4 rounded-xl bg-cream-50 border border-stone-200 space-y-3">
          <div className="flex justify-between items-center">
            <strong>{editingId ? 'Editar Veículo' : 'Novo Veículo'}</strong>
            <button type="button" onClick={() => setOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              placeholder="Identificação (ex: VEI-03)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <input
              placeholder="Modelo *"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <input
              placeholder="Placa demonstrativa"
              value={demoPlate}
              onChange={(e) => setDemoPlate(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <input
              placeholder="Capacidade descritiva"
              value={capacityDescription}
              onChange={(e) => setCapacityDescription(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white sm:col-span-2"
            />
            <input
              type="number"
              min={100}
              placeholder="Limite peso (kg)"
              value={maxWeightKg}
              onChange={(e) => setMaxWeightKg(Number(e.target.value) || 1000)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'active' | 'inactive')
              }
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            >
              <option value="active">Veículo ativo</option>
              <option value="inactive">Veículo inativo</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!model.trim()) return;
                onSaveVehicle({
                  id: editingId,
                  code,
                  model: model.trim(),
                  demoPlate,
                  capacityDescription,
                  maxWeightKg,
                  dimensionsCm: { height: 210, width: 200, depth: 380 },
                  status,
                });
                setOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-brand-900 text-white font-bold"
            >
              Salvar veículo
            </button>
          </div>
        </div>
      )}

      <div className="divide-y divide-stone-100">
        {vehicles.map((v) => (
          <div key={v.id} className="py-3 flex items-center justify-between">
            <div>
              <p className="font-bold text-brand-950">
                {v.code} — {v.model}{' '}
                <span className="font-mono text-stone-400">
                  ({v.demoPlate})
                </span>
              </p>
              <p className="text-stone-500">
                {v.capacityDescription} • Limite {v.maxWeightKg} kg
              </p>
            </div>
            <button
              type="button"
              onClick={() => startEdit(v)}
              className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
