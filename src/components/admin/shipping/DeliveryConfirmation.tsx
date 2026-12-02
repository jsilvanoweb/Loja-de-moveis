import { useState } from 'react';
import { CheckCircle2, ClipboardCheck, ShieldAlert, X } from 'lucide-react';
import { DELIVERY_OCCURRENCE_REASONS } from '../../../data/shippingConfig';
import type {
  DeliveryOccurrenceReason,
  Shipment,
} from '../../../types/shipping';

interface DeliveryConfirmationProps {
  shipment: Shipment | null;
  isSubmitting: boolean;
  onConfirm: (params: {
    shipmentId: string;
    deliveredAt: string;
    receiverName: string;
    responsibleActor: string;
    outcomeStatus: 'Entregue' | 'Tentativa de entrega sem sucesso' | 'Devolvida';
    occurrenceReason?: DeliveryOccurrenceReason;
    notes?: string;
    demoPhotoRef?: string;
    demoSignatureLabel?: string;
  }) => void;
  onClose: () => void;
}

export function DeliveryConfirmation({
  shipment,
  isSubmitting,
  onConfirm,
  onClose,
}: DeliveryConfirmationProps) {
  const [deliveredAt, setDeliveredAt] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [receiverName, setReceiverName] = useState(
    () => shipment?.customerNameSnapshot ?? ''
  );
  const [responsibleActor, setResponsibleActor] = useState(
    () =>
      shipment?.driverName ||
      shipment?.carrierName ||
      'Motorista / Entregador Demo'
  );
  const [outcomeStatus, setOutcomeStatus] = useState<
    'Entregue' | 'Tentativa de entrega sem sucesso' | 'Devolvida'
  >('Entregue');
  const [occurrenceReason, setOccurrenceReason] =
    useState<DeliveryOccurrenceReason>('Cliente ausente');
  const [notes, setNotes] = useState('');
  const [demoPhotoRef, setDemoPhotoRef] = useState(
    'comprovante-foto-ilustrativa.jpg'
  );
  const [demoSignatureLabel, setDemoSignatureLabel] = useState(
    'Assinatura demonstrativa coletada'
  );

  if (!shipment) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiverName.trim() || !responsibleActor.trim()) return;
    onConfirm({
      shipmentId: shipment.id,
      deliveredAt,
      receiverName,
      responsibleActor,
      outcomeStatus,
      occurrenceReason:
        outcomeStatus === 'Entregue' ? undefined : occurrenceReason,
      notes,
      demoPhotoRef,
      demoSignatureLabel,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 bg-brand-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-gold-400" />
            <div>
              <h3 className="text-sm font-bold">
                Comprovante / Ocorrência — {shipment.deliveryCode}
              </h3>
              <p className="text-[11px] text-white/75">
                Pedido {shipment.orderNumber} • {shipment.customerNameSnapshot}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs overflow-y-auto">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              Registro demonstrativo. Assinaturas, fotos e documentos reais serão
              armazenados com segurança no backend Laravel.
            </span>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Resultado da entrega *
            </label>
            <select
              value={outcomeStatus}
              onChange={(e) =>
                setOutcomeStatus(
                  e.target.value as
                    | 'Entregue'
                    | 'Tentativa de entrega sem sucesso'
                    | 'Devolvida'
                )
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
            >
              <option value="Entregue">Entrega concluída com sucesso</option>
              <option value="Tentativa de entrega sem sucesso">
                Tentativa de entrega sem sucesso
              </option>
              <option value="Devolvida">Entrega devolvida ao CD</option>
            </select>
          </div>

          {outcomeStatus !== 'Entregue' && (
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Motivo da ocorrência *
              </label>
              <select
                value={occurrenceReason}
                onChange={(e) =>
                  setOccurrenceReason(e.target.value as DeliveryOccurrenceReason)
                }
                className="w-full h-10 px-3 rounded-xl border border-stone-200 font-semibold"
              >
                {DELIVERY_OCCURRENCE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Data e horário *
              </label>
              <input
                type="datetime-local"
                required
                value={deliveredAt}
                onChange={(e) => setDeliveredAt(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Responsável pela entrega *
              </label>
              <input
                type="text"
                required
                value={responsibleActor}
                onChange={(e) => setResponsibleActor(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Nome de quem recebeu (ou contato no local) *
            </label>
            <input
              type="text"
              required
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Referência de foto (demo)
              </label>
              <input
                type="text"
                value={demoPhotoRef}
                onChange={(e) => setDemoPhotoRef(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-stone-50"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Assinatura demonstrativa
              </label>
              <input
                type="text"
                value={demoSignatureLabel}
                onChange={(e) => setDemoSignatureLabel(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-stone-50"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Observações da entrega
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-stone-200 p-2.5"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-stone-200 font-semibold text-stone-600"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 text-white font-bold inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Salvar registro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
