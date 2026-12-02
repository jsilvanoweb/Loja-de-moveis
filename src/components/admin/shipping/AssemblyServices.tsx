import { useState } from 'react';
import { Plus, Power, Wrench, X } from 'lucide-react';
import {
  formatCentsBRL,
  toCents,
} from '../../../services/installmentCalculator';
import type { AssemblyServiceConfig } from '../../../types/shipping';

interface AssemblyServicesProps {
  moduleEnabled: boolean;
  services: AssemblyServiceConfig[];
  onToggleModule: (enabled: boolean) => void;
  onSaveService: (
    svc: Omit<AssemblyServiceConfig, 'id'> & { id?: string }
  ) => void;
}

export function AssemblyServices({
  moduleEnabled,
  services,
  onToggleModule,
  onSaveService,
}: AssemblyServicesProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [priceReais, setPriceReais] = useState('129');
  const [extraDays, setExtraDays] = useState(1);

  return (
    <div className="space-y-5 text-xs">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-amber-950">
          <Wrench className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold text-sm">
              Serviços Adicionais (Montagem, Desmontagem e Instalação)
            </p>
            <p className="text-amber-900 mt-0.5">
              Funcionalidade configurável para lojas de móveis. Pode ser
              desativada totalmente quando a plataforma for adaptada para outros
              segmentos.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleModule(!moduleEnabled)}
          className={`h-9 px-4 rounded-xl font-bold inline-flex items-center gap-1.5 border shrink-0 ${
            moduleEnabled
              ? 'bg-emerald-700 text-white border-emerald-700'
              : 'bg-white text-stone-700 border-stone-300'
          }`}
        >
          <Power className="w-4 h-4" />
          {moduleEnabled ? 'Serviços Ativos' : 'Serviços Desativados'}
        </button>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Novo Serviço Adicional
        </button>
      </div>

      {open && (
        <div className="bg-white rounded-2xl border border-brand-300 p-5 space-y-3 shadow-sm">
          <div className="flex justify-between items-center">
            <strong className="text-sm text-brand-950">Novo Serviço</strong>
            <button type="button" onClick={() => setOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              placeholder="Nome do serviço *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Valor (R$)"
              value={priceReais}
              onChange={(e) => setPriceReais(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              min={0}
              placeholder="Dias extras no prazo"
              value={extraDays}
              onChange={(e) => setExtraDays(Number(e.target.value) || 0)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="Descrição"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 sm:col-span-3"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (!name.trim()) return;
              onSaveService({
                name: name.trim(),
                description: desc.trim() || 'Serviço adicional configurável.',
                priceCents: toCents(Number(priceReais) || 0),
                regionIds: [],
                categorySlugs: [],
                productIds: [],
                extraDays,
                enabled: true,
              });
              setName('');
              setOpen(false);
            }}
            className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold"
          >
            Salvar serviço
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {services.map((svc) => (
          <div
            key={svc.id}
            className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <h4 className="text-sm font-extrabold text-brand-950">
                {svc.name}
              </h4>
              <button
                type="button"
                onClick={() =>
                  onSaveService({ ...svc, enabled: !svc.enabled })
                }
                className={`p-1.5 rounded-lg border ${
                  svc.enabled
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-stone-50 border-stone-200 text-stone-400'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-stone-500">{svc.description}</p>
            <div className="flex justify-between pt-2 border-t border-stone-100 font-bold">
              <span className="text-brand-900">
                {formatCentsBRL(svc.priceCents)}
              </span>
              <span className="text-stone-500">+{svc.extraDays} dia(s)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
