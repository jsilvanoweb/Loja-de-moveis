import { useState } from 'react';
import { Pencil, Plus, UserCheck, X } from 'lucide-react';
import type { DeliveryDriver } from '../../../types/shipping';

interface DriverManagementProps {
  drivers: DeliveryDriver[];
  onSaveDriver: (
    driver: Omit<DeliveryDriver, 'id'> & { id?: string }
  ) => void;
}

export function DriverManagement({
  drivers,
  onSaveDriver,
}: DriverManagementProps) {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [internalCode, setInternalCode] = useState('');
  const [availability, setAvailability] =
    useState<DeliveryDriver['availability']>('Disponível');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const startEdit = (d?: DeliveryDriver) => {
    setEditingId(d?.id);
    setName(d?.name ?? '');
    setPhone(d?.phone ?? '');
    setWhatsapp(d?.whatsapp ?? '');
    setInternalCode(d?.internalCode ?? `MOT-0${drivers.length + 1}`);
    setAvailability(d?.availability ?? 'Disponível');
    setStatus(d?.status ?? 'active');
    setOpen(true);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-brand-900" />
            Motoristas (Frota Própria — Dados Fictícios)
          </h3>
        </div>
        <button
          type="button"
          onClick={() => startEdit()}
          className="h-9 px-3 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" />
          Novo Motorista
        </button>
      </div>

      {open && (
        <div className="p-4 rounded-xl bg-cream-50 border border-stone-200 space-y-3">
          <div className="flex justify-between items-center">
            <strong>{editingId ? 'Editar Motorista' : 'Novo Motorista'}</strong>
            <button type="button" onClick={() => setOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              placeholder="Nome completo (demo) *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <input
              placeholder="Código interno"
              value={internalCode}
              onChange={(e) => setInternalCode(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <input
              placeholder="Telefone / WhatsApp"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setWhatsapp(e.target.value);
              }}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <select
              value={availability}
              onChange={(e) =>
                setAvailability(e.target.value as DeliveryDriver['availability'])
              }
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            >
              <option value="Disponível">Disponível</option>
              <option value="Em rota">Em rota</option>
              <option value="Folga">Folga</option>
            </select>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'active' | 'inactive')
              }
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            >
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!name.trim()) return;
                onSaveDriver({
                  id: editingId,
                  name: name.trim(),
                  phone,
                  whatsapp,
                  internalCode,
                  availability,
                  status,
                });
                setOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-brand-900 text-white font-bold"
            >
              Salvar motorista
            </button>
          </div>
        </div>
      )}

      <div className="divide-y divide-stone-100">
        {drivers.map((d) => (
          <div key={d.id} className="py-3 flex items-center justify-between">
            <div>
              <p className="font-bold text-brand-950">
                {d.name}{' '}
                <span className="text-[11px] font-mono text-stone-400">
                  ({d.internalCode})
                </span>
              </p>
              <p className="text-stone-500">
                {d.whatsapp || d.phone} • {d.availability}
              </p>
            </div>
            <button
              type="button"
              onClick={() => startEdit(d)}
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
