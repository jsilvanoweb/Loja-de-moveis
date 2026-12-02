import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ClipboardCheck,
  ExternalLink,
  MapPin,
  MessageCircle,
  Package,
  Printer,
  Truck,
  User,
} from 'lucide-react';
import {
  ALLOWED_DELIVERY_TRANSITIONS,
  DELIVERY_STATUS_STYLES,
} from '../../../data/shippingConfig';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type {
  Carrier,
  DeliveryDriver,
  DeliveryStatus,
  DeliveryVehicle,
  Shipment,
} from '../../../types/shipping';
import { DeliveryTimeline } from '../../shipping/DeliveryTimeline';

interface ShippingDetailsProps {
  shipment: Shipment;
  carriers: Carrier[];
  drivers: DeliveryDriver[];
  vehicles: DeliveryVehicle[];
  timeSlots: string[];
  isUpdating: boolean;
  onBack: () => void;
  onUpdateStatus: (shipmentId: string, nextStatus: DeliveryStatus) => void;
  onAssignLogistics: (params: {
    shipmentId: string;
    carrierId?: string;
    driverId?: string;
    vehicleId?: string;
    scheduledDate?: string;
    scheduledSlot?: string;
    reason?: string;
  }) => void;
  onOpenProof: (s: Shipment) => void;
  onOpenWhatsApp: (s: Shipment) => void;
  onOpenDocs: (s: Shipment) => void;
}

export function ShippingDetails({
  shipment,
  carriers,
  drivers,
  vehicles,
  timeSlots,
  isUpdating,
  onBack,
  onUpdateStatus,
  onAssignLogistics,
  onOpenProof,
  onOpenWhatsApp,
  onOpenDocs,
}: ShippingDetailsProps) {
  const [carrierId, setCarrierId] = useState(shipment.carrierId ?? '');
  const [driverId, setDriverId] = useState(shipment.driverId ?? '');
  const [vehicleId, setVehicleId] = useState(shipment.vehicleId ?? '');
  const [scheduledDate, setScheduledDate] = useState(
    shipment.scheduledDate ?? shipment.estimatedDate
  );
  const [scheduledSlot, setScheduledSlot] = useState(
    shipment.scheduledSlot ?? timeSlots[0] ?? '08:00 - 12:00'
  );
  const [reason, setReason] = useState('');

  const allowedTransitions =
    ALLOWED_DELIVERY_TRANSITIONS[shipment.status] ?? [];
  const totalCostCents =
    shipment.carrierCostCents +
    shipment.ownDeliveryCostCents +
    shipment.additionalCostCents;
  const logisticBalanceCents =
    shipment.freightChargedCents - totalCostCents;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-3.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-brand-950">
                {shipment.deliveryCode}
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  DELIVERY_STATUS_STYLES[shipment.status]
                }`}
              >
                {shipment.status}
              </span>
              {shipment.isPartialDelivery && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                  Entrega Parcial
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Rastreio: <strong>{shipment.trackingCode}</strong> • Pedido{' '}
              <Link
                to={`/admin/pedidos?pedido=${shipment.orderId}`}
                className="font-bold text-brand-900 hover:underline"
              >
                {shipment.orderNumber}
              </Link>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenWhatsApp(shipment)}
            className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => onOpenDocs(shipment)}
            className="h-9 px-3.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Documentos
          </button>
          <button
            type="button"
            onClick={() => onOpenProof(shipment)}
            className="h-9 px-3.5 rounded-xl bg-brand-900 hover:bg-brand-950 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ClipboardCheck className="w-4 h-4" />
            Comprovante / Ocorrência
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Coluna Esquerda 2/3 */}
        <div className="xl:col-span-2 space-y-6">
          {/* Fluxo de Status */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950">
              Situação Logística (Separada do Pagamento)
            </h3>
            {allowedTransitions.length === 0 ? (
              <p className="text-xs text-stone-500">
                Estado logístico final ({shipment.status}).
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {allowedTransitions.map((next) => (
                  <button
                    key={next}
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onUpdateStatus(shipment.id, next)}
                    className="px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-brand-900 hover:text-white text-brand-950 text-xs font-bold border border-stone-200 transition-colors"
                  >
                    Mover para: {next}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Alocação e Reagendamento */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs text-xs">
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-brand-900" />
              Agendamento, Frota Própria ou Transportadora
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  Transportadora
                </label>
                <select
                  value={carrierId}
                  onChange={(e) => setCarrierId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="">-- Nenhuma (Frota/Loja) --</option>
                  {carriers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.tradeName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  Motorista (Frota Própria)
                </label>
                <select
                  value={driverId}
                  onChange={(e) => setDriverId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="">-- Não atribuído --</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.availability})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  Veículo
                </label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="">-- Não atribuído --</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.code} — {v.model}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  Data agendada / prevista
                </label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  Período / Horário
                </label>
                <select
                  value={scheduledSlot}
                  onChange={(e) => setScheduledSlot(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white"
                >
                  {timeSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-stone-600 mb-1">
                  Motivo (se reagendamento)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ex.: Solicitação do cliente"
                  className="w-full h-9 px-3 rounded-xl border border-stone-200"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() =>
                  onAssignLogistics({
                    shipmentId: shipment.id,
                    carrierId: carrierId || undefined,
                    driverId,
                    vehicleId,
                    scheduledDate,
                    scheduledSlot,
                    reason,
                  })
                }
                className="h-9 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 text-white font-bold"
              >
                Salvar logística / agenda
              </button>
            </div>
          </section>

          {/* Volumes e Itens Transportados */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                <Package className="w-4 h-4 text-brand-900" />
                Itens e Dimensões ({shipment.totalWeightKg} kg •{' '}
                {shipment.totalVolumeM3} m³)
              </h3>
            </div>
            <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
              {shipment.items.map((item) => (
                <div
                  key={item.orderItemId}
                  className="p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-brand-950">
                      {item.quantity}x {item.productName}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      SKU: {item.productSku} • Dimensões:{' '}
                      {item.dimensionsCm.height}×{item.dimensionsCm.width}×
                      {item.dimensionsCm.depth} cm
                    </p>
                  </div>
                  <span className="font-bold text-stone-700">
                    {item.weightKg} kg
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Comprovante registrado */}
          {shipment.proof && (
            <section className="bg-emerald-50/60 rounded-2xl border border-emerald-200 p-5 space-y-2 text-xs">
              <h3 className="text-sm font-extrabold text-emerald-900">
                Comprovante Demonstrativo Registrado
              </h3>
              <p>
                <strong>Recebedor:</strong> {shipment.proof.receiverName} •{' '}
                <strong>Responsável:</strong> {shipment.proof.responsibleActor}
              </p>
              <p>
                <strong>Data/Hora:</strong>{' '}
                {new Date(shipment.proof.deliveredAt).toLocaleString('pt-BR')} •{' '}
                <strong>Resultado:</strong> {shipment.proof.outcomeStatus}
              </p>
              {shipment.proof.occurrenceReason && (
                <p>
                  <strong>Ocorrência:</strong> {shipment.proof.occurrenceReason}
                </p>
              )}
              {shipment.proof.notes && <p>{shipment.proof.notes}</p>}
            </section>
          )}

          {/* Linha do Tempo */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950">
              Histórico de Movimentações Logísticas
            </h3>
            <DeliveryTimeline events={shipment.timeline} />
          </section>
        </div>

        {/* Coluna Lateral 1/3 */}
        <div className="space-y-6 text-xs">
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                <User className="w-4 h-4 text-brand-800" />
                Cliente e Destino
              </h3>
              <Link
                to={`/admin/clientes?cliente=${shipment.customerId}`}
                className="font-bold text-brand-900 hover:underline inline-flex items-center gap-1"
              >
                Perfil
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
            <p className="font-bold text-brand-950 text-sm">
              {shipment.customerNameSnapshot}
            </p>
            <p className="text-stone-600">{shipment.customerPhoneSnapshot}</p>
            <div className="p-3 rounded-xl bg-cream-50 border border-stone-200 flex items-start gap-2">
              <MapPin className="w-4 h-4 text-brand-900 shrink-0 mt-0.5" />
              {shipment.deliveryAddressSnapshot ? (
                <p className="text-stone-700">
                  {shipment.deliveryAddressSnapshot.street},{' '}
                  {shipment.deliveryAddressSnapshot.number}
                  {shipment.deliveryAddressSnapshot.complement
                    ? ` — ${shipment.deliveryAddressSnapshot.complement}`
                    : ''}
                  <br />
                  {shipment.deliveryAddressSnapshot.neighborhood} —{' '}
                  {shipment.deliveryAddressSnapshot.city}/
                  {shipment.deliveryAddressSnapshot.state}
                  <br />
                  CEP: {shipment.deliveryAddressSnapshot.zipCode}
                </p>
              ) : (
                <p className="text-stone-700 font-semibold">
                  Retirada presencial na loja física.
                </p>
              )}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <Truck className="w-4 h-4 text-gold-600" />
              Resumo Financeiro Logístico (Demo)
            </h3>
            <div className="space-y-1.5 text-stone-600">
              <div className="flex justify-between">
                <span>Frete cobrado do cliente:</span>
                <strong className="text-brand-950">
                  {formatCentsBRL(shipment.freightChargedCents)}
                </strong>
              </div>
              {shipment.freightDiscountCents > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Desconto / subsídio frete:</span>
                  <span>
                    -{formatCentsBRL(shipment.freightDiscountCents)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-rose-600">
                <span>Custo transportadora:</span>
                <span>-{formatCentsBRL(shipment.carrierCostCents)}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>Custo entrega própria:</span>
                <span>-{formatCentsBRL(shipment.ownDeliveryCostCents)}</span>
              </div>
              {shipment.assemblyCostCents > 0 && (
                <div className="flex justify-between">
                  <span>Serviços de montagem:</span>
                  <span>{formatCentsBRL(shipment.assemblyCostCents)}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold border-t border-stone-200 pt-2 text-brand-950">
                <span>Saldo líquido do frete:</span>
                <span
                  className={
                    logisticBalanceCents >= 0
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }
                >
                  {formatCentsBRL(logisticBalanceCents)}
                </span>
              </div>
            </div>
          </section>

          {shipment.selectedAssemblyServiceNames.length > 0 && (
            <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2 shadow-xs">
              <h3 className="text-sm font-extrabold text-brand-950">
                Serviços Adicionais Contratados
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-stone-700">
                {shipment.selectedAssemblyServiceNames.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
