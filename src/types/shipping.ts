import type { CustomerAddress } from './customer';
import type { DeliveryType } from './order';

export type DeliveryStatus =
  | 'Aguardando preparação'
  | 'Aguardando agendamento'
  | 'Agendada'
  | 'Em separação'
  | 'Pronta para envio'
  | 'Coletada'
  | 'Em transporte'
  | 'Saiu para entrega'
  | 'Entregue'
  | 'Tentativa de entrega sem sucesso'
  | 'Reagendada'
  | 'Devolvida'
  | 'Cancelada';

export type ShippingMethodCode =
  | 'own_delivery'
  | 'carrier'
  | 'correios'
  | 'store_pickup'
  | 'express'
  | 'scheduled'
  | 'assembly_delivery'
  | 'free_shipping'
  | 'custom';

export interface PackageDimensionsCm {
  height: number;
  width: number;
  depth: number;
}

export interface ShippingMethodConfig {
  id: string;
  code: ShippingMethodCode;
  name: string;
  description: string;
  orderDeliveryType: DeliveryType;
  minDays: number;
  maxDays: number;
  basePriceCents: number;
  supportedRegionIds: string[];
  maxWeightKg: number;
  maxDimensionsCm: PackageDimensionsCm;
  enabled: boolean;
  displayOrder: number;
  requiresAddress: boolean;
  includesAssemblyOption: boolean;
}

export interface Carrier {
  id: string;
  legalName: string;
  tradeName: string;
  cnpj: string;
  contactName: string;
  phone: string;
  whatsapp: string;
  email: string;
  website?: string;
  address: string;
  servedRegions: string[];
  transportTypes: string[];
  averageDays: number;
  commercialTerms: string;
  minFreightCents: number;
  maxWeightKg: number;
  maxVolumeM3: number;
  notes: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface DeliveryDriver {
  id: string;
  name: string;
  phone: string;
  whatsapp: string;
  internalCode: string;
  availability: 'Disponível' | 'Em rota' | 'Folga';
  status: 'active' | 'inactive';
}

export interface DeliveryVehicle {
  id: string;
  code: string;
  model: string;
  demoPlate: string;
  capacityDescription: string;
  maxWeightKg: number;
  dimensionsCm: PackageDimensionsCm;
  status: 'active' | 'inactive';
}

export type RegionScopeType =
  | 'state'
  | 'city'
  | 'neighborhood'
  | 'zip_range'
  | 'custom';

export interface DeliveryRegion {
  id: string;
  name: string;
  scopeType: RegionScopeType;
  state?: string;
  city?: string;
  neighborhood?: string;
  zipStart?: string;
  zipEnd?: string;
  priority: number;
  fixedFeeCents: number;
  perKgCents: number;
  perCubicMeterCents: number;
  minDays: number;
  maxDays: number;
  minOrderCents: number;
  maxWeightKg: number;
  availableMethodIds: string[];
  assemblyAvailable: boolean;
  freeShippingMinCents: number | null;
  status: 'active' | 'inactive';
}

export type FreightRuleType =
  | 'fixed'
  | 'region'
  | 'weight_range'
  | 'volume'
  | 'order_value'
  | 'free_above'
  | 'free_pickup';

export interface FreightRule {
  id: string;
  name: string;
  type: FreightRuleType;
  active: boolean;
  priority: number;
  minWeightKg?: number;
  maxWeightKg?: number;
  minVolumeM3?: number;
  maxVolumeM3?: number;
  minOrderCents?: number;
  maxOrderCents?: number;
  baseFeeCents: number;
  extraFeeCents: number;
  regionId?: string;
  methodIds: string[];
  description: string;
}

export interface FreeShippingCampaign {
  id: string;
  name: string;
  active: boolean;
  minOrderCents: number;
  productIds: string[];
  categorySlugs: string[];
  regionIds: string[];
  methodIds: string[];
  startDate: string;
  endDate: string;
}

export interface AssemblyServiceConfig {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  regionIds: string[];
  categorySlugs: string[];
  productIds: string[];
  extraDays: number;
  enabled: boolean;
}

export interface SchedulingSettings {
  availableWeekdays: number[];
  timeSlots: string[];
  dailyCapacity: number;
  blockedDates: string[];
}

export type LogisticsIntegrationId =
  | 'correios'
  | 'melhor_envio'
  | 'frenet'
  | 'jadlog'
  | 'custom_carrier'
  | 'cep_lookup'
  | 'route_calc';

export interface LogisticsIntegrationConfig {
  id: LogisticsIntegrationId;
  name: string;
  shortLabel: string;
  description: string;
  environment: 'demonstracao' | 'sandbox' | 'producao';
  activeInDemo: boolean;
  connectionStatus: 'not_connected_demo';
  endpointHint: string;
  notes: string;
}

export interface CommercialShippingSettings {
  assemblyServicesModuleEnabled: boolean;
  storePickupAddress: string;
  demoDisclaimer: string;
  scheduling: SchedulingSettings;
}

export type DeliveryOccurrenceReason =
  | 'Cliente ausente'
  | 'Endereço incorreto'
  | 'Produto avariado'
  | 'Entrega recusada'
  | 'Dificuldade de acesso'
  | 'Necessidade de reagendamento';

export interface DeliveryProofRecord {
  id: string;
  deliveredAt: string;
  receiverName: string;
  responsibleActor: string;
  notes?: string;
  demoPhotoRef?: string;
  demoSignatureLabel?: string;
  outcomeStatus: DeliveryStatus;
  occurrenceReason?: DeliveryOccurrenceReason;
  isDemoOnly: true;
}

export interface DeliveryTimelineEvent {
  id: string;
  title: string;
  description: string;
  status?: DeliveryStatus;
  actor: string;
  createdAt: string;
}

export interface ShipmentItemSnapshot {
  orderItemId: string;
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  weightKg: number;
  dimensionsCm: PackageDimensionsCm;
}

export interface ShipmentRescheduleRecord {
  id: string;
  fromDate?: string;
  toDate: string;
  toSlot?: string;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface Shipment {
  id: string;
  deliveryCode: string;
  orderId: string;
  orderNumber: string;
  isPartialDelivery: boolean;
  customerId: string;
  customerNameSnapshot: string;
  customerPhoneSnapshot: string;
  deliveryAddressSnapshot: CustomerAddress | null;

  items: ShipmentItemSnapshot[];
  totalWeightKg: number;
  totalVolumeM3: number;

  methodId: string;
  methodName: string;
  orderDeliveryType: DeliveryType;
  carrierId?: string;
  carrierName?: string;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  vehicleLabel?: string;

  scheduledDate?: string;
  scheduledSlot?: string;
  estimatedDate: string;
  trackingCode: string;
  status: DeliveryStatus;

  freightChargedCents: number;
  carrierCostCents: number;
  ownDeliveryCostCents: number;
  assemblyCostCents: number;
  freightDiscountCents: number;
  additionalCostCents: number;

  selectedAssemblyServiceNames: string[];
  timeline: DeliveryTimelineEvent[];
  proof?: DeliveryProofRecord;
  rescheduleHistory: ShipmentRescheduleRecord[];
  adminNotes: string;
  createdAt: string;
  deliveredAt?: string;
}

export interface FreightQuoteMethodOption {
  methodId: string;
  methodCode: ShippingMethodCode;
  methodName: string;
  orderDeliveryType: DeliveryType;
  description: string;
  priceCents: number;
  originalPriceCents: number;
  discountCents: number;
  minDays: number;
  maxDays: number;
  estimatedDateIso: string;
  appliedRuleName: string;
  isFreeShipping: boolean;
  requiresAddress: boolean;
}

export interface FreightQuoteResult {
  cepDigits: string;
  matchedRegion: DeliveryRegion | null;
  totalWeightKg: number;
  totalVolumeM3: number;
  maxItemDimensionsCm: PackageDimensionsCm;
  options: FreightQuoteMethodOption[];
  restrictions: string[];
  eligibleAssemblyServices: AssemblyServiceConfig[];
  freeShippingCampaignInfo: {
    campaignName: string;
    minOrderCents: number;
    currentSubtotalCents: number;
    missingCents: number;
    progressPercent: number;
    qualified: boolean;
    reasonIfNotQualified?: string;
  } | null;
  isDemonstrative: true;
}

export interface ShippingDashboardMetrics {
  totalDeliveries: number;
  pendingCount: number;
  scheduledCount: number;
  inPreparationCount: number;
  inTransitCount: number;
  deliveredCount: number;
  delayedCount: number;
  cancelledCount: number;
  totalDeliveryCostCents: number;
  totalFreightRevenueCents: number;
  averageDeliveryDays: number;
  onTimeRatePercent: number;
  byStatus: { status: string; count: number; color: string }[];
  byPeriod: { label: string; entregas: number; concluidas: number }[];
  costVsRevenue: {
    label: string;
    receitaFrete: number;
    custoLogistico: number;
  }[];
}

export interface LaravelFreightQuoteRequest {
  cepDigits: string;
  items: {
    productId: string;
    variationId?: string;
    quantity: number;
  }[];
}

export interface LaravelCreateShipmentContract {
  orderId: string;
  methodId: string;
  carrierId?: string;
  scheduledDate?: string;
  selectedAssemblyServiceIds: string[];
}
