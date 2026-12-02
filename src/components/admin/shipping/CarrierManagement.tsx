import { useState } from 'react';
import { Building2, Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import type { Carrier, Shipment } from '../../../types/shipping';

interface CarrierManagementProps {
  carriers: Carrier[];
  shipments: Shipment[];
  onSaveCarrier: (
    carrier: Omit<Carrier, 'id' | 'createdAt'> & { id?: string }
  ) => void;
  onDeleteCarrier: (id: string) => void;
}

export function CarrierManagement({
  carriers,
  shipments,
  onSaveCarrier,
  onDeleteCarrier,
}: CarrierManagementProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [historyTarget, setHistoryTarget] = useState<Carrier | null>(null);

  const [legalName, setLegalName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [servedRegions, setServedRegions] = useState('São Paulo, Sudeste');
  const [transportTypes, setTransportTypes] = useState('Móveis embalados');
  const [averageDays, setAverageDays] = useState(5);
  const [commercialTerms, setCommercialTerms] = useState('');
  const [minFreightReais, setMinFreightReais] = useState('79');
  const [maxWeightKg, setMaxWeightKg] = useState(1000);
  const [maxVolumeM3, setMaxVolumeM3] = useState(12);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const openEdit = (c?: Carrier) => {
    setEditingId(c?.id);
    setLegalName(c?.legalName ?? '');
    setTradeName(c?.tradeName ?? '');
    setCnpj(c?.cnpj ?? '');
    setContactName(c?.contactName ?? '');
    setPhone(c?.phone ?? '');
    setWhatsapp(c?.whatsapp ?? '');
    setEmail(c?.email ?? '');
    setWebsite(c?.website ?? '');
    setAddress(c?.address ?? '');
    setServedRegions(c ? c.servedRegions.join(', ') : 'São Paulo, Sudeste');
    setTransportTypes(c ? c.transportTypes.join(', ') : 'Móveis embalados');
    setAverageDays(c?.averageDays ?? 5);
    setCommercialTerms(c?.commercialTerms ?? '');
    setMinFreightReais(c ? String(fromCents(c.minFreightCents)) : '79');
    setMaxWeightKg(c?.maxWeightKg ?? 1000);
    setMaxVolumeM3(c?.maxVolumeM3 ?? 12);
    setNotes(c?.notes ?? '');
    setStatus(c?.status ?? 'active');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!legalName.trim() || !tradeName.trim()) return;
    onSaveCarrier({
      id: editingId,
      legalName: legalName.trim(),
      tradeName: tradeName.trim(),
      cnpj: cnpj.trim(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      website: website.trim() || undefined,
      address: address.trim(),
      servedRegions: servedRegions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      transportTypes: transportTypes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      averageDays,
      commercialTerms: commercialTerms.trim(),
      minFreightCents: toCents(Number(minFreightReais) || 0),
      maxWeightKg,
      maxVolumeM3,
      notes: notes.trim(),
      status,
    });
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-brand-950">
            Transportadoras e Parceiros Logísticos
          </h3>
          <p className="text-xs text-stone-500">
            Cadastro completo preparado para futuras cotações e webhooks de
            transporte no Laravel.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEdit()}
          className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 text-white text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nova Transportadora
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-brand-300 p-5 space-y-4 shadow-sm text-xs"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-extrabold text-brand-950">
              {editingId ? 'Editar Transportadora' : 'Cadastrar Transportadora'}
            </h4>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 rounded-lg hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Razão Social *"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              required
              placeholder="Nome Fantasia *"
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="CNPJ demonstrativo"
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="Responsável"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="Telefone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="WhatsApp"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="Site"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="Endereço"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="Regiões atendidas (vírgula)"
              value={servedRegions}
              onChange={(e) => setServedRegions(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="Tipos de transporte (vírgula)"
              value={transportTypes}
              onChange={(e) => setTransportTypes(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              min={1}
              placeholder="Prazo médio (dias)"
              value={averageDays}
              onChange={(e) => setAverageDays(Number(e.target.value) || 1)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              placeholder="Condições comerciais"
              value={commercialTerms}
              onChange={(e) => setCommercialTerms(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Frete mínimo (R$)"
              value={minFreightReais}
              onChange={(e) => setMinFreightReais(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'active' | 'inactive')
              }
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
            >
              <option value="active">Ativa</option>
              <option value="inactive">Inativa</option>
            </select>
            <textarea
              rows={2}
              placeholder="Observações..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="sm:col-span-3 rounded-lg border border-stone-200 p-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="h-9 px-4 rounded-xl border border-stone-200 font-semibold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold"
            >
              Salvar transportadora
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {carriers.map((c) => {
          const count = shipments.filter((s) => s.carrierId === c.id).length;
          return (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-brand-50 text-brand-900 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </span>
                  <div>
                    <h4 className="text-sm font-extrabold text-brand-950">
                      {c.tradeName}
                    </h4>
                    <p className="text-[11px] text-stone-500">
                      {c.legalName} • {c.cnpj}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setHistoryTarget(c)}
                    title="Histórico de entregas"
                    className="p-1.5 rounded-lg text-brand-900 hover:bg-brand-50"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCarrier(c.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-stone-100 text-[11px]">
                <div>
                  <span className="text-stone-400 block">Contato</span>
                  <strong>{c.contactName || '—'}</strong>
                </div>
                <div>
                  <span className="text-stone-400 block">Prazo médio</span>
                  <strong>{c.averageDays} dias</strong>
                </div>
                <div>
                  <span className="text-stone-400 block">Frete mínimo</span>
                  <strong>{formatCentsBRL(c.minFreightCents)}</strong>
                </div>
                <div>
                  <span className="text-stone-400 block">Entregas (Demo)</span>
                  <strong>{count}</strong>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {historyTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h4 className="text-sm font-extrabold text-brand-950">
                Histórico — {historyTarget.tradeName}
              </h4>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="p-1 rounded-lg hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-stone-100 text-xs max-h-80 overflow-y-auto">
              {shipments
                .filter((s) => s.carrierId === historyTarget.id)
                .map((s) => (
                  <div key={s.id} className="py-2.5 flex justify-between">
                    <div>
                      <strong className="text-brand-950">
                        {s.deliveryCode} ({s.orderNumber})
                      </strong>
                      <p className="text-stone-500">
                        {s.customerNameSnapshot} • {s.status}
                      </p>
                    </div>
                    <span className="font-bold">
                      {formatCentsBRL(s.freightChargedCents)}
                    </span>
                  </div>
                ))}
              {shipments.filter((s) => s.carrierId === historyTarget.id)
                .length === 0 && (
                <p className="py-6 text-center text-stone-500">
                  Nenhuma entrega vinculada a esta transportadora ainda.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
