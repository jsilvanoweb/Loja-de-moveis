import { useMemo, useState } from 'react';
import { Calendar, Plus, Save } from 'lucide-react';
import type { Order } from '../../../types/order';
import type {
  Carrier,
  CommercialShippingSettings,
  DeliveryDriver,
  DeliveryVehicle,
  Shipment,
} from '../../../types/shipping';
import { DELIVERY_STATUS_STYLES } from '../../../data/shippingConfig';

interface DeliveryCalendarProps {
  shipments: Shipment[];
  orders: Order[];
  carriers: Carrier[];
  drivers: DeliveryDriver[];
  vehicles: DeliveryVehicle[];
  settings: CommercialShippingSettings;
  onSelectShipment: (s: Shipment) => void;
  onCreateShipmentFromOrder: (params: {
    order: Order;
    carrierId?: string;
    driverId?: string;
    vehicleId?: string;
    scheduledDate?: string;
    scheduledSlot?: string;
  }) => void;
  onUpdateSettings: (patch: Partial<CommercialShippingSettings>) => void;
}

type CalendarViewMode = 'daily' | 'weekly' | 'monthly' | 'list';

export function DeliveryCalendar({
  shipments,
  orders,
  carriers,
  drivers,
  vehicles,
  settings,
  onSelectShipment,
  onCreateShipmentFromOrder,
  onUpdateSettings,
}: DeliveryCalendarProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('list');
  const [focusDate, setFocusDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [dailyCap, setDailyCap] = useState(settings.scheduling.dailyCapacity);
  const [blockedInput, setBlockedInput] = useState(
    settings.scheduling.blockedDates.join(', ')
  );

  // Novo agendamento rápido
  const ordersWithoutDelivery = orders.filter(
    (o) =>
      o.orderStatus !== 'Cancelado' &&
      !shipments.some((s) => s.orderId === o.id && s.status !== 'Cancelada')
  );
  const [newOrderId, setNewOrderId] = useState(
    () => ordersWithoutDelivery[0]?.id ?? ''
  );
  const [newDate, setNewDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [newSlot, setNewSlot] = useState(
    settings.scheduling.timeSlots[0] ?? '08:00 - 12:00'
  );
  const [newDriverId, setNewDriverId] = useState('');
  const [newVehicleId, setNewVehicleId] = useState('');
  const [newCarrierId, setNewCarrierId] = useState('');

  const filteredByView = useMemo(() => {
    const active = shipments.filter((s) => s.status !== 'Cancelada');
    if (viewMode === 'daily') {
      return active.filter((s) => (s.scheduledDate || s.estimatedDate) === focusDate);
    }
    if (viewMode === 'weekly') {
      const base = new Date(`${focusDate}T12:00:00`).getTime();
      return active.filter((s) => {
        const dt = new Date(`${s.scheduledDate || s.estimatedDate}T12:00:00`).getTime();
        const diffDays = (dt - base) / (1000 * 60 * 60 * 24);
        return diffDays >= 0 && diffDays <= 7;
      });
    }
    if (viewMode === 'monthly') {
      const ym = focusDate.slice(0, 7);
      return active.filter((s) => (s.scheduledDate || s.estimatedDate).startsWith(ym));
    }
    return active;
  }, [shipments, viewMode, focusDate]);

  return (
    <div className="space-y-6 text-xs">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Agendar Entrega */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3.5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-900" />
            Agendar Entrega para Pedido
          </h3>
          {ordersWithoutDelivery.length === 0 ? (
            <p className="text-stone-500">
              Todos os pedidos ativos já possuem registro logístico vinculado.
              Use os detalhes da entrega para reagendar.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={newOrderId}
                onChange={(e) => setNewOrderId(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white sm:col-span-2 font-semibold"
              >
                {ordersWithoutDelivery.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} — {o.customerNameSnapshot}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200"
              />
              <select
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              >
                {settings.scheduling.timeSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
              <select
                value={newDriverId}
                onChange={(e) => setNewDriverId(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              >
                <option value="">-- Motorista (opcional) --</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={newVehicleId}
                onChange={(e) => setNewVehicleId(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              >
                <option value="">-- Veículo (opcional) --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.code} — {v.model}
                  </option>
                ))}
              </select>
              <select
                value={newCarrierId}
                onChange={(e) => setNewCarrierId(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              >
                <option value="">-- Transportadora (opcional) --</option>
                {carriers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.tradeName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const order = ordersWithoutDelivery.find(
                    (o) => o.id === newOrderId
                  );
                  if (!order) return;
                  onCreateShipmentFromOrder({
                    order,
                    carrierId: newCarrierId || undefined,
                    driverId: newDriverId || undefined,
                    vehicleId: newVehicleId || undefined,
                    scheduledDate: newDate,
                    scheduledSlot: newSlot,
                  });
                }}
                className="h-9 px-4 rounded-lg bg-brand-900 text-white font-bold"
              >
                Criar e agendar entrega
              </button>
            </div>
          )}
        </div>

        {/* Configuração de Capacidade e Bloqueios */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3.5 shadow-xs">
          <h3 className="text-sm font-extrabold text-brand-950">
            Regras da Agenda Logística
          </h3>
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Capacidade máxima diária (entregas)
              </label>
              <input
                type="number"
                min={1}
                value={dailyCap}
                onChange={(e) => setDailyCap(Number(e.target.value) || 1)}
                className="w-full h-9 px-3 rounded-lg border border-stone-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Datas bloqueadas (YYYY-MM-DD, vírgula)
              </label>
              <input
                value={blockedInput}
                onChange={(e) => setBlockedInput(e.target.value)}
                placeholder="Ex.: 2026-12-25, 2027-01-01"
                className="w-full h-9 px-3 rounded-lg border border-stone-200"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  scheduling: {
                    ...settings.scheduling,
                    dailyCapacity: dailyCap,
                    blockedDates: blockedInput
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  },
                })
              }
              className="h-9 px-4 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Salvar regras da agenda
            </button>
          </div>
        </div>
      </div>

      {/* Visualizações Diária / Semanal / Mensal / Lista */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['daily', 'Diária'],
                ['weekly', 'Semanal (7d)'],
                ['monthly', 'Mensal'],
                ['list', 'Todos agendamentos'],
              ] as [CalendarViewMode, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`px-3 py-1.5 rounded-xl font-bold border ${
                  viewMode === id
                    ? 'bg-brand-900 text-white border-brand-900'
                    : 'bg-cream-50 text-stone-700 border-stone-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {viewMode !== 'list' && (
            <input
              type="date"
              value={focusDate}
              onChange={(e) => setFocusDate(e.target.value)}
              className="h-9 px-3 rounded-xl border border-stone-200 font-semibold"
            />
          )}
        </div>

        <div className="divide-y divide-stone-100">
          {filteredByView.length === 0 ? (
            <p className="py-8 text-center text-stone-500">
              Nenhuma entrega para o recorte selecionado.
            </p>
          ) : (
            filteredByView.map((s) => (
              <div
                key={s.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-brand-900 shrink-0" />
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectShipment(s)}
                      className="font-bold text-brand-950 hover:underline text-left"
                    >
                      {s.deliveryCode} ({s.orderNumber}) —{' '}
                      {s.customerNameSnapshot}
                    </button>
                    <p className="text-stone-500">
                      Data:{' '}
                      <strong>
                        {new Date(
                          `${s.scheduledDate || s.estimatedDate}T12:00:00`
                        ).toLocaleDateString('pt-BR')}
                      </strong>{' '}
                      {s.scheduledSlot ? `(${s.scheduledSlot})` : ''} •{' '}
                      {s.driverName || s.carrierName || s.methodName}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    DELIVERY_STATUS_STYLES[s.status]
                  }`}
                >
                  {s.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
