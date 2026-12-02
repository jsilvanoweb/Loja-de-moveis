import {
  ALLOWED_DELIVERY_TRANSITIONS,
  DELIVERY_STATUS_COLORS,
  DELIVERY_STATUS_LIST,
  INITIAL_ASSEMBLY_SERVICES,
  INITIAL_COMMERCIAL_SHIPPING_SETTINGS,
  INITIAL_DELIVERY_REGIONS,
  INITIAL_FREE_SHIPPING_CAMPAIGNS,
  INITIAL_FREIGHT_RULES,
  INITIAL_LOGISTICS_INTEGRATIONS,
  INITIAL_SHIPPING_METHODS,
} from '../data/shippingConfig';
import {
  DEMO_CARRIERS,
  DEMO_DRIVERS,
  DEMO_SHIPMENTS,
  DEMO_VEHICLES,
} from '../data/shippingSeed';
import type { Order } from '../types/order';
import type {
  AssemblyServiceConfig,
  Carrier,
  CommercialShippingSettings,
  DeliveryDriver,
  DeliveryOccurrenceReason,
  DeliveryProofRecord,
  DeliveryRegion,
  DeliveryStatus,
  DeliveryTimelineEvent,
  DeliveryVehicle,
  FreeShippingCampaign,
  FreightRule,
  LogisticsIntegrationConfig,
  LogisticsIntegrationId,
  Shipment,
  ShipmentItemSnapshot,
  ShippingDashboardMetrics,
  ShippingMethodConfig,
} from '../types/shipping';
import {
  addBusinessDaysIso,
  resolveProductDimensionsCm,
  resolveProductWeightKg,
} from './freightCalculator';
import { formatCentsBRL } from './installmentCalculator';
import { orderRepository } from './orderRepository';
import { productRepository } from './productRepository';

const KEYS = {
  methods: 'meular_demo_shipping_methods_v1',
  carriers: 'meular_demo_carriers_v1',
  drivers: 'meular_demo_drivers_v1',
  vehicles: 'meular_demo_vehicles_v1',
  regions: 'meular_demo_delivery_regions_v1',
  rules: 'meular_demo_freight_rules_v1',
  campaigns: 'meular_demo_free_shipping_campaigns_v1',
  assembly: 'meular_demo_assembly_services_v1',
  settings: 'meular_demo_shipping_settings_v1',
  integrations: 'meular_demo_logistics_integrations_v1',
  shipments: 'meular_demo_shipments_v1',
};

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return structuredClone(fallback);
    }
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(fallback);
  }
}

function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19);
}

function nextDeliveryCode(existing: Shipment[]): string {
  let maxNum = 2048;
  for (const s of existing) {
    const m = s.deliveryCode.match(/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `ENT-DEMO-${maxNum + 1}`;
}

export interface CreateShipmentFromOrderInput {
  order: Order;
  methodId?: string;
  carrierId?: string;
  driverId?: string;
  vehicleId?: string;
  scheduledDate?: string;
  scheduledSlot?: string;
  estimatedDate?: string;
  freightChargedCents?: number;
  freightDiscountCents?: number;
  assemblyCostCents?: number;
  selectedAssemblyServiceNames?: string[];
  itemQuantities?: { orderItemId: string; quantity: number }[];
  actor?: string;
}

export const ShippingService = {
  // --- Modalidades ---
  getMethods(): ShippingMethodConfig[] {
    return readStore(KEYS.methods, INITIAL_SHIPPING_METHODS).sort(
      (a, b) => a.displayOrder - b.displayOrder
    );
  },

  upsertMethod(method: ShippingMethodConfig): ShippingMethodConfig[] {
    const list = readStore(KEYS.methods, INITIAL_SHIPPING_METHODS);
    const exists = list.some((m) => m.id === method.id);
    const next = exists
      ? list.map((m) => (m.id === method.id ? method : m))
      : [...list, method];
    writeStore(KEYS.methods, next);
    return next.sort((a, b) => a.displayOrder - b.displayOrder);
  },

  // --- Transportadoras ---
  getCarriers(): Carrier[] {
    return readStore(KEYS.carriers, DEMO_CARRIERS);
  },

  upsertCarrier(
    carrier: Omit<Carrier, 'id' | 'createdAt'> & { id?: string }
  ): Carrier[] {
    const list = readStore(KEYS.carriers, DEMO_CARRIERS);
    const record: Carrier = {
      ...carrier,
      id: carrier.id || `car-${Date.now()}`,
      createdAt:
        list.find((c) => c.id === carrier.id)?.createdAt ??
        new Date().toISOString().slice(0, 10),
    };
    const next = carrier.id
      ? list.map((c) => (c.id === carrier.id ? record : c))
      : [record, ...list];
    writeStore(KEYS.carriers, next);
    return next;
  },

  deleteCarrier(id: string): Carrier[] {
    const next = readStore(KEYS.carriers, DEMO_CARRIERS).filter(
      (c) => c.id !== id
    );
    writeStore(KEYS.carriers, next);
    return next;
  },

  // --- Frota Própria: Motoristas & Veículos ---
  getDrivers(): DeliveryDriver[] {
    return readStore(KEYS.drivers, DEMO_DRIVERS);
  },

  upsertDriver(
    driver: Omit<DeliveryDriver, 'id'> & { id?: string }
  ): DeliveryDriver[] {
    const list = readStore(KEYS.drivers, DEMO_DRIVERS);
    const record: DeliveryDriver = {
      ...driver,
      id: driver.id || `drv-${Date.now()}`,
    };
    const next = driver.id
      ? list.map((d) => (d.id === driver.id ? record : d))
      : [record, ...list];
    writeStore(KEYS.drivers, next);
    return next;
  },

  getVehicles(): DeliveryVehicle[] {
    return readStore(KEYS.vehicles, DEMO_VEHICLES);
  },

  upsertVehicle(
    vehicle: Omit<DeliveryVehicle, 'id'> & { id?: string }
  ): DeliveryVehicle[] {
    const list = readStore(KEYS.vehicles, DEMO_VEHICLES);
    const record: DeliveryVehicle = {
      ...vehicle,
      id: vehicle.id || `veh-${Date.now()}`,
    };
    const next = vehicle.id
      ? list.map((v) => (v.id === vehicle.id ? record : v))
      : [record, ...list];
    writeStore(KEYS.vehicles, next);
    return next;
  },

  // --- Regiões ---
  getRegions(): DeliveryRegion[] {
    return readStore(KEYS.regions, INITIAL_DELIVERY_REGIONS).sort(
      (a, b) => b.priority - a.priority
    );
  },

  upsertRegion(
    region: Omit<DeliveryRegion, 'id'> & { id?: string }
  ): DeliveryRegion[] {
    const list = readStore(KEYS.regions, INITIAL_DELIVERY_REGIONS);
    const record: DeliveryRegion = {
      ...region,
      id: region.id || `reg-${Date.now()}`,
    };
    const next = region.id
      ? list.map((r) => (r.id === region.id ? record : r))
      : [record, ...list];
    writeStore(KEYS.regions, next);
    return next.sort((a, b) => b.priority - a.priority);
  },

  deleteRegion(id: string): DeliveryRegion[] {
    const next = readStore(KEYS.regions, INITIAL_DELIVERY_REGIONS).filter(
      (r) => r.id !== id
    );
    writeStore(KEYS.regions, next);
    return next.sort((a, b) => b.priority - a.priority);
  },

  // --- Regras de Frete & Campanhas de Frete Grátis ---
  getFreightRules(): FreightRule[] {
    return readStore(KEYS.rules, INITIAL_FREIGHT_RULES).sort(
      (a, b) => b.priority - a.priority
    );
  },

  upsertFreightRule(
    rule: Omit<FreightRule, 'id'> & { id?: string }
  ): FreightRule[] {
    const list = readStore(KEYS.rules, INITIAL_FREIGHT_RULES);
    const record: FreightRule = {
      ...rule,
      id: rule.id || `rule-${Date.now()}`,
    };
    const next = rule.id
      ? list.map((r) => (r.id === rule.id ? record : r))
      : [record, ...list];
    writeStore(KEYS.rules, next);
    return next.sort((a, b) => b.priority - a.priority);
  },

  deleteFreightRule(id: string): FreightRule[] {
    const next = readStore(KEYS.rules, INITIAL_FREIGHT_RULES).filter(
      (r) => r.id !== id
    );
    writeStore(KEYS.rules, next);
    return next;
  },

  getCampaigns(): FreeShippingCampaign[] {
    return readStore(KEYS.campaigns, INITIAL_FREE_SHIPPING_CAMPAIGNS);
  },

  upsertCampaign(
    camp: Omit<FreeShippingCampaign, 'id'> & { id?: string }
  ): FreeShippingCampaign[] {
    const list = readStore(KEYS.campaigns, INITIAL_FREE_SHIPPING_CAMPAIGNS);
    const record: FreeShippingCampaign = {
      ...camp,
      id: camp.id || `camp-${Date.now()}`,
    };
    const next = camp.id
      ? list.map((c) => (c.id === camp.id ? record : c))
      : [record, ...list];
    writeStore(KEYS.campaigns, next);
    return next;
  },

  // --- Serviços de Montagem ---
  getAssemblyServices(): AssemblyServiceConfig[] {
    return readStore(KEYS.assembly, INITIAL_ASSEMBLY_SERVICES);
  },

  upsertAssemblyService(
    svc: Omit<AssemblyServiceConfig, 'id'> & { id?: string }
  ): AssemblyServiceConfig[] {
    const list = readStore(KEYS.assembly, INITIAL_ASSEMBLY_SERVICES);
    const record: AssemblyServiceConfig = {
      ...svc,
      id: svc.id || `asm-${Date.now()}`,
    };
    const next = svc.id
      ? list.map((s) => (s.id === svc.id ? record : s))
      : [record, ...list];
    writeStore(KEYS.assembly, next);
    return next;
  },

  // --- Configurações & Integrações ---
  getSettings(): CommercialShippingSettings {
    return readStore(KEYS.settings, INITIAL_COMMERCIAL_SHIPPING_SETTINGS);
  },

  updateSettings(
    patch: Partial<CommercialShippingSettings>
  ): CommercialShippingSettings {
    const curr = this.getSettings();
    const updated: CommercialShippingSettings = {
      ...curr,
      ...patch,
      scheduling: patch.scheduling
        ? { ...curr.scheduling, ...patch.scheduling }
        : curr.scheduling,
    };
    writeStore(KEYS.settings, updated);
    return updated;
  },

  getIntegrations(): LogisticsIntegrationConfig[] {
    return readStore(KEYS.integrations, INITIAL_LOGISTICS_INTEGRATIONS);
  },

  updateIntegration(
    id: LogisticsIntegrationId,
    updates: {
      environment?: 'demonstracao' | 'sandbox' | 'producao';
      activeInDemo?: boolean;
      notes?: string;
    }
  ): LogisticsIntegrationConfig[] {
    const list = this.getIntegrations();
    const next: LogisticsIntegrationConfig[] = list.map((i) =>
      i.id === id
        ? {
            ...i,
            environment: updates.environment ?? i.environment,
            activeInDemo:
              updates.activeInDemo !== undefined
                ? updates.activeInDemo
                : i.activeInDemo,
            notes: updates.notes !== undefined ? updates.notes : i.notes,
            connectionStatus: 'not_connected_demo',
          }
        : i
    );
    writeStore(KEYS.integrations, next);
    return next;
  },

  // --- Entregas (Shipments) ---
  getShipments(): Shipment[] {
    return readStore(KEYS.shipments, DEMO_SHIPMENTS).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  getShipmentById(id: string): Shipment | undefined {
    return this.getShipments().find((s) => s.id === id);
  },

  getShipmentsByOrderId(orderId: string): Shipment[] {
    return this.getShipments().filter((s) => s.orderId === orderId);
  },

  getShipmentsByCarrierId(carrierId: string): Shipment[] {
    return this.getShipments().filter((s) => s.carrierId === carrierId);
  },

  checkFleetConflict(params: {
    driverId?: string;
    vehicleId?: string;
    scheduledDate?: string;
    scheduledSlot?: string;
    excludeShipmentId?: string;
  }): string | null {
    if (!params.scheduledDate || !params.scheduledSlot) return null;
    const active = this.getShipments().filter(
      (s) =>
        s.id !== params.excludeShipmentId &&
        s.status !== 'Cancelada' &&
        s.status !== 'Entregue' &&
        s.scheduledDate === params.scheduledDate &&
        s.scheduledSlot === params.scheduledSlot
    );

    if (params.driverId) {
      const driverClash = active.find((s) => s.driverId === params.driverId);
      if (driverClash) {
        return `Conflito de agenda: o motorista já está alocado na entrega ${driverClash.deliveryCode} em ${params.scheduledDate} (${params.scheduledSlot}).`;
      }
    }
    if (params.vehicleId) {
      const vehicleClash = active.find((s) => s.vehicleId === params.vehicleId);
      if (vehicleClash) {
        return `Conflito de frota: o veículo já está alocado na entrega ${vehicleClash.deliveryCode} em ${params.scheduledDate} (${params.scheduledSlot}).`;
      }
    }
    return null;
  },

  createShipmentFromOrder(input: CreateShipmentFromOrderInput): Shipment {
    const existing = this.getShipments();
    const methods = this.getMethods();
    const method =
      methods.find((m) => m.id === input.methodId) ??
      methods.find((m) => m.orderDeliveryType === input.order.deliveryType) ??
      methods[0];

    if (input.scheduledDate && input.scheduledSlot) {
      const clash = this.checkFleetConflict({
        driverId: input.driverId,
        vehicleId: input.vehicleId,
        scheduledDate: input.scheduledDate,
        scheduledSlot: input.scheduledSlot,
      });
      if (clash) throw new Error(clash);
    }

    const shipmentItems: ShipmentItemSnapshot[] = [];
    let totalWeightKg = 0;
    let totalVolumeM3 = 0;

    for (const oi of input.order.items) {
      const overrideQty = input.itemQuantities?.find(
        (q) => q.orderItemId === oi.id
      )?.quantity;
      const qty = overrideQty !== undefined ? overrideQty : oi.quantity;
      if (qty <= 0) continue;

      const product = productRepository.getById(oi.productId);
      const unitWeight = product ? resolveProductWeightKg(product) : 25;
      const dims = product
        ? resolveProductDimensionsCm(product)
        : { height: 85, width: 120, depth: 75 };

      totalWeightKg += unitWeight * qty;
      totalVolumeM3 +=
        ((dims.height * dims.width * dims.depth) / 1_000_000) * qty;

      shipmentItems.push({
        orderItemId: oi.id,
        productId: oi.productId,
        productName: oi.productName,
        productSku: oi.productSku,
        quantity: qty,
        weightKg: Number((unitWeight * qty).toFixed(2)),
        dimensionsCm: dims,
      });
    }

    const deliveryCode = nextDeliveryCode(existing);
    const trackingCode = `ML-TRK-${deliveryCode.replace('ENT-DEMO-', '')}-DEMO`;
    const carrier = input.carrierId
      ? this.getCarriers().find((c) => c.id === input.carrierId)
      : undefined;
    const driver = input.driverId
      ? this.getDrivers().find((d) => d.id === input.driverId)
      : undefined;
    const vehicle = input.vehicleId
      ? this.getVehicles().find((v) => v.id === input.vehicleId)
      : undefined;

    const totalOrderedQty = input.order.items.reduce((a, i) => a + i.quantity, 0);
    const shippedQty = shipmentItems.reduce((a, i) => a + i.quantity, 0);
    const isPartialDelivery = shippedQty < totalOrderedQty;

    const freightChargedCents =
      input.freightChargedCents ?? Math.round(input.order.shippingFee * 100);
    const isOwn = method.orderDeliveryType === 'Entrega própria';
    const carrierCostCents = !isOwn && method.requiresAddress ? Math.round(freightChargedCents * 0.72 + 2500) : 0;
    const ownDeliveryCostCents = isOwn ? Math.round(5500 + totalWeightKg * 35) : 0;

    const initialStatus: DeliveryStatus = input.scheduledDate
      ? 'Agendada'
      : method.code === 'store_pickup'
      ? 'Aguardando preparação'
      : 'Aguardando preparação';

    const estimatedDate =
      input.estimatedDate ||
      input.scheduledDate ||
      input.order.estimatedDeliveryDate ||
      addBusinessDaysIso(method.maxDays);

    const stamp = nowIso();
    const actor = input.actor ?? 'Logística';

    const record: Shipment = {
      id: `shp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      deliveryCode,
      orderId: input.order.id,
      orderNumber: input.order.orderNumber,
      isPartialDelivery,
      customerId: input.order.customerId,
      customerNameSnapshot: input.order.customerNameSnapshot,
      customerPhoneSnapshot: input.order.customerPhoneSnapshot,
      deliveryAddressSnapshot: input.order.deliveryAddress,
      items: shipmentItems,
      totalWeightKg: Number(totalWeightKg.toFixed(2)),
      totalVolumeM3: Number(totalVolumeM3.toFixed(3)),
      methodId: method.id,
      methodName: method.name,
      orderDeliveryType: method.orderDeliveryType,
      carrierId: carrier?.id,
      carrierName: carrier?.tradeName,
      driverId: driver?.id,
      driverName: driver?.name,
      vehicleId: vehicle?.id,
      vehicleLabel: vehicle ? `${vehicle.code} • ${vehicle.model}` : undefined,
      scheduledDate: input.scheduledDate,
      scheduledSlot: input.scheduledSlot,
      estimatedDate,
      trackingCode,
      status: initialStatus,
      freightChargedCents,
      carrierCostCents,
      ownDeliveryCostCents,
      assemblyCostCents: input.assemblyCostCents ?? 0,
      freightDiscountCents: input.freightDiscountCents ?? 0,
      additionalCostCents: 0,
      selectedAssemblyServiceNames: input.selectedAssemblyServiceNames ?? [],
      timeline: [
        {
          id: `dtl-${Date.now()}`,
          title: 'Registro logístico criado',
          description: `${deliveryCode} (${method.name}) vinculada ao pedido ${input.order.orderNumber} (${formatCentsBRL(freightChargedCents)}).`,
          status: initialStatus,
          actor,
          createdAt: stamp,
        },
      ],
      rescheduleHistory: [],
      adminNotes: input.order.deliveryNotes ?? '',
      createdAt: stamp,
    };

    writeStore(KEYS.shipments, [record, ...existing]);
    return record;
  },

  updateShipmentStatus(
    shipmentId: string,
    nextStatus: DeliveryStatus,
    options?: { actor?: string; notes?: string; bypassCheck?: boolean }
  ): Shipment {
    const list = this.getShipments();
    const target = list.find((s) => s.id === shipmentId);
    if (!target) throw new Error('Entrega não encontrada.');
    if (target.status === nextStatus) return target;

    if (!options?.bypassCheck) {
      const allowed = ALLOWED_DELIVERY_TRANSITIONS[target.status] ?? [];
      if (!allowed.includes(nextStatus)) {
        throw new Error(
          `Transição inválida de "${target.status}" para "${nextStatus}".`
        );
      }
    }

    const stamp = nowIso();
    const actor = options?.actor ?? 'Logística';
    const event: DeliveryTimelineEvent = {
      id: `dtl-${Date.now()}`,
      title: `Situação logística: ${nextStatus}`,
      description: options?.notes?.trim()
        ? options.notes.trim()
        : `Alterado de "${target.status}" para "${nextStatus}".`,
      status: nextStatus,
      actor,
      createdAt: stamp,
    };

    const updated: Shipment = {
      ...target,
      status: nextStatus,
      deliveredAt: nextStatus === 'Entregue' ? stamp : target.deliveredAt,
      timeline: [event, ...target.timeline],
    };

    const nextList = list.map((s) => (s.id === shipmentId ? updated : s));
    writeStore(KEYS.shipments, nextList);

    // Sincronização com Pedidos (sem nunca duplicar baixa nem devolver estoque automaticamente)
    this.syncOrderFromShipments(updated.orderId, nextList, actor);
    return updated;
  },

  assignLogisticsAndReschedule(
    shipmentId: string,
    params: {
      carrierId?: string;
      driverId?: string;
      vehicleId?: string;
      scheduledDate?: string;
      scheduledSlot?: string;
      reason?: string;
      actor?: string;
    }
  ): Shipment {
    const list = this.getShipments();
    const target = list.find((s) => s.id === shipmentId);
    if (!target) throw new Error('Entrega não encontrada.');

    const settings = this.getSettings();
    if (
      params.scheduledDate &&
      settings.scheduling.blockedDates.includes(params.scheduledDate)
    ) {
      throw new Error(
        `A data ${params.scheduledDate} está bloqueada na agenda logística.`
      );
    }

    if (params.scheduledDate) {
      const countSameDay = list.filter(
        (s) =>
          s.id !== shipmentId &&
          s.status !== 'Cancelada' &&
          s.scheduledDate === params.scheduledDate
      ).length;
      if (countSameDay >= settings.scheduling.dailyCapacity) {
        throw new Error(
          `Capacidade diária de entregas (${settings.scheduling.dailyCapacity}) atingida para ${params.scheduledDate}.`
        );
      }
    }

    const conflict = this.checkFleetConflict({
      driverId: params.driverId ?? target.driverId,
      vehicleId: params.vehicleId ?? target.vehicleId,
      scheduledDate: params.scheduledDate ?? target.scheduledDate,
      scheduledSlot: params.scheduledSlot ?? target.scheduledSlot,
      excludeShipmentId: shipmentId,
    });
    if (conflict) throw new Error(conflict);

    const carrier = params.carrierId
      ? this.getCarriers().find((c) => c.id === params.carrierId)
      : target.carrierId
      ? this.getCarriers().find((c) => c.id === target.carrierId)
      : undefined;
    const driver = params.driverId
      ? this.getDrivers().find((d) => d.id === params.driverId)
      : undefined;
    const vehicle = params.vehicleId
      ? this.getVehicles().find((v) => v.id === params.vehicleId)
      : undefined;

    const stamp = nowIso();
    const actor = params.actor ?? 'Administrador';
    const isReschedule =
      Boolean(target.scheduledDate) &&
      Boolean(params.scheduledDate) &&
      target.scheduledDate !== params.scheduledDate;

    const nextStatus: DeliveryStatus = isReschedule
      ? 'Reagendada'
      : params.scheduledDate &&
        (target.status === 'Aguardando preparação' ||
          target.status === 'Aguardando agendamento')
      ? 'Agendada'
      : target.status;

    const rescheduleRecord = isReschedule
      ? [
          {
            id: `res-${Date.now()}`,
            fromDate: target.scheduledDate,
            toDate: params.scheduledDate!,
            toSlot: params.scheduledSlot,
            reason: params.reason?.trim() || 'Ajuste operacional de rota',
            actor,
            createdAt: stamp,
          },
          ...target.rescheduleHistory,
        ]
      : target.rescheduleHistory;

    const updated: Shipment = {
      ...target,
      carrierId: carrier?.id,
      carrierName: carrier?.tradeName,
      driverId: driver?.id ?? (params.driverId === '' ? undefined : target.driverId),
      driverName:
        driver?.name ?? (params.driverId === '' ? undefined : target.driverName),
      vehicleId:
        vehicle?.id ?? (params.vehicleId === '' ? undefined : target.vehicleId),
      vehicleLabel: vehicle
        ? `${vehicle.code} • ${vehicle.model}`
        : params.vehicleId === ''
        ? undefined
        : target.vehicleLabel,
      scheduledDate: params.scheduledDate ?? target.scheduledDate,
      scheduledSlot: params.scheduledSlot ?? target.scheduledSlot,
      estimatedDate: params.scheduledDate ?? target.estimatedDate,
      status: nextStatus,
      rescheduleHistory: rescheduleRecord,
      timeline: [
        {
          id: `dtl-${Date.now()}`,
          title: isReschedule
            ? 'Entrega reagendada'
            : 'Agendamento / logística atualizada',
          description: `${
            params.scheduledDate
              ? `Data: ${params.scheduledDate} (${params.scheduledSlot || 'horário comercial'}). `
              : ''
          }${params.reason ? `Motivo: ${params.reason}` : ''}`.trim(),
          status: nextStatus,
          actor,
          createdAt: stamp,
        },
        ...target.timeline,
      ],
    };

    writeStore(
      KEYS.shipments,
      list.map((s) => (s.id === shipmentId ? updated : s))
    );
    return updated;
  },

  registerProof(
    shipmentId: string,
    input: {
      deliveredAt: string;
      receiverName: string;
      responsibleActor: string;
      outcomeStatus: 'Entregue' | 'Tentativa de entrega sem sucesso' | 'Devolvida';
      occurrenceReason?: DeliveryOccurrenceReason;
      notes?: string;
      demoPhotoRef?: string;
      demoSignatureLabel?: string;
    }
  ): Shipment {
    const list = this.getShipments();
    const target = list.find((s) => s.id === shipmentId);
    if (!target) throw new Error('Entrega não encontrada.');
    if (!input.receiverName.trim() || !input.responsibleActor.trim()) {
      throw new Error('Informe quem recebeu e o responsável pela entrega.');
    }

    const proof: DeliveryProofRecord = {
      id: `prf-${Date.now()}`,
      deliveredAt: input.deliveredAt || nowIso(),
      receiverName: input.receiverName.trim(),
      responsibleActor: input.responsibleActor.trim(),
      notes: input.notes?.trim() || undefined,
      demoPhotoRef: input.demoPhotoRef?.trim() || 'foto-comprovante-demo.jpg',
      demoSignatureLabel:
        input.demoSignatureLabel?.trim() || 'Assinatura demonstrativa',
      outcomeStatus: input.outcomeStatus,
      occurrenceReason: input.occurrenceReason,
      isDemoOnly: true,
    };

    const stamp = nowIso();
    const updated: Shipment = {
      ...target,
      status: input.outcomeStatus,
      deliveredAt:
        input.outcomeStatus === 'Entregue' ? proof.deliveredAt : target.deliveredAt,
      proof,
      timeline: [
        {
          id: `dtl-${Date.now()}`,
          title:
            input.outcomeStatus === 'Entregue'
              ? 'Comprovante de entrega registrado'
              : `Ocorrência: ${input.occurrenceReason || input.outcomeStatus}`,
          description: `Recebedor: ${proof.receiverName} • Resp.: ${proof.responsibleActor}.${
            proof.notes ? ` Obs.: ${proof.notes}` : ''
          }`,
          status: input.outcomeStatus,
          actor: proof.responsibleActor,
          createdAt: stamp,
        },
        ...target.timeline,
      ],
    };

    const nextList = list.map((s) => (s.id === shipmentId ? updated : s));
    writeStore(KEYS.shipments, nextList);
    this.syncOrderFromShipments(updated.orderId, nextList, proof.responsibleActor);
    return updated;
  },

  syncOrderFromShipments(
    orderId: string,
    allShipments: Shipment[],
    actor = 'Logística'
  ): void {
    const order = orderRepository.getById(orderId);
    if (!order || order.orderStatus === 'Cancelado') return;

    const orderShipments = allShipments.filter(
      (s) => s.orderId === orderId && s.status !== 'Cancelada'
    );
    if (orderShipments.length === 0) return;

    const deliveredQtyByItem = new Map<string, number>();
    for (const s of orderShipments) {
      if (s.status !== 'Entregue') continue;
      for (const item of s.items) {
        deliveredQtyByItem.set(
          item.orderItemId,
          (deliveredQtyByItem.get(item.orderItemId) ?? 0) + item.quantity
        );
      }
    }

    const allItemsDelivered = order.items.every(
      (oi) => (deliveredQtyByItem.get(oi.id) ?? 0) >= oi.quantity
    );

    if (allItemsDelivered && order.orderStatus !== 'Entregue') {
      try {
        // Percorre transições válidas sem duplicar baixa no estoque
        if (order.orderStatus === 'Aguardando pagamento') {
          orderRepository.updateOrderStatus(order.id, 'Confirmado', actor);
        }
        const curr = orderRepository.getById(orderId);
        if (
          curr &&
          (curr.orderStatus === 'Confirmado' ||
            curr.orderStatus === 'Em preparação')
        ) {
          orderRepository.updateOrderStatus(order.id, 'Enviado', actor);
        }
        const curr2 = orderRepository.getById(orderId);
        if (
          curr2 &&
          (curr2.orderStatus === 'Enviado' ||
            curr2.orderStatus === 'Em transporte' ||
            curr2.orderStatus === 'Pronto para retirada')
        ) {
          orderRepository.updateOrderStatus(order.id, 'Entregue', actor);
        }
      } catch {
        // Mantém segurança caso alguma transição já tenha sido feita
      }
    } else if (
      orderShipments.some(
        (s) => s.status === 'Em transporte' || s.status === 'Saiu para entrega'
      ) &&
      (order.orderStatus === 'Confirmado' ||
        order.orderStatus === 'Em preparação')
    ) {
      try {
        orderRepository.updateOrderStatus(order.id, 'Em transporte', actor);
      } catch {
        // Ignora se transição direta não aplicável
      }
    }
  },

  getDashboardMetrics(): ShippingDashboardMetrics {
    const list = this.getShipments();
    const todayIso = new Date().toISOString().slice(0, 10);

    const isDelayed = (s: Shipment) =>
      s.status !== 'Entregue' &&
      s.status !== 'Cancelada' &&
      s.status !== 'Devolvida' &&
      s.estimatedDate < todayIso;

    const deliveredList = list.filter((s) => s.status === 'Entregue');
    let totalDays = 0;
    let onTimeCount = 0;

    for (const d of deliveredList) {
      const start = new Date(d.createdAt).getTime();
      const end = new Date(d.deliveredAt || d.estimatedDate).getTime();
      const diffDays = Math.max(
        1,
        Math.round((end - start) / (1000 * 60 * 60 * 24))
      );
      totalDays += diffDays;
      if ((d.deliveredAt || todayIso).slice(0, 10) <= d.estimatedDate) {
        onTimeCount += 1;
      }
    }

    const averageDeliveryDays =
      deliveredList.length > 0
        ? Number((totalDays / deliveredList.length).toFixed(1))
        : 0;
    const onTimeRatePercent =
      deliveredList.length > 0
        ? Math.round((onTimeCount / deliveredList.length) * 100)
        : 100;

    const totalDeliveryCostCents = list
      .filter((s) => s.status !== 'Cancelada')
      .reduce(
        (acc, s) =>
          acc +
          s.carrierCostCents +
          s.ownDeliveryCostCents +
          s.additionalCostCents,
        0
      );

    const totalFreightRevenueCents = list
      .filter((s) => s.status !== 'Cancelada')
      .reduce((acc, s) => acc + s.freightChargedCents, 0);

    const byStatus = DELIVERY_STATUS_LIST.map((st) => ({
      status: st,
      count: list.filter((s) => s.status === st).length,
      color: DELIVERY_STATUS_COLORS[st],
    })).filter((s) => s.count > 0);

    const periodMap = new Map<
      string,
      { entregas: number; concluidas: number; rev: number; cost: number }
    >();
    const asc = [...list].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );
    for (const s of asc) {
      const label = new Date(s.createdAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      });
      const prev = periodMap.get(label) ?? {
        entregas: 0,
        concluidas: 0,
        rev: 0,
        cost: 0,
      };
      periodMap.set(label, {
        entregas: prev.entregas + 1,
        concluidas: prev.concluidas + (s.status === 'Entregue' ? 1 : 0),
        rev: prev.rev + Number((s.freightChargedCents / 100).toFixed(2)),
        cost:
          prev.cost +
          Number(
            (
              (s.carrierCostCents +
                s.ownDeliveryCostCents +
                s.additionalCostCents) /
              100
            ).toFixed(2)
          ),
      });
    }

    const byPeriod = Array.from(periodMap.entries()).map(([label, d]) => ({
      label,
      entregas: d.entregas,
      concluidas: d.concluidas,
    }));

    const costVsRevenue = Array.from(periodMap.entries()).map(([label, d]) => ({
      label,
      receitaFrete: Number(d.rev.toFixed(2)),
      custoLogistico: Number(d.cost.toFixed(2)),
    }));

    return {
      totalDeliveries: list.length,
      pendingCount: list.filter(
        (s) =>
          s.status === 'Aguardando preparação' ||
          s.status === 'Aguardando agendamento'
      ).length,
      scheduledCount: list.filter(
        (s) => s.status === 'Agendada' || s.status === 'Reagendada'
      ).length,
      inPreparationCount: list.filter(
        (s) => s.status === 'Em separação' || s.status === 'Pronta para envio'
      ).length,
      inTransitCount: list.filter(
        (s) =>
          s.status === 'Coletada' ||
          s.status === 'Em transporte' ||
          s.status === 'Saiu para entrega'
      ).length,
      deliveredCount: deliveredList.length,
      delayedCount: list.filter(isDelayed).length,
      cancelledCount: list.filter(
        (s) => s.status === 'Cancelada' || s.status === 'Devolvida'
      ).length,
      totalDeliveryCostCents,
      totalFreightRevenueCents,
      averageDeliveryDays,
      onTimeRatePercent,
      byStatus,
      byPeriod,
      costVsRevenue,
    };
  },
};
