import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ShippingService,
  type CreateShipmentFromOrderInput,
} from '../services/shippingService';
import type {
  AssemblyServiceConfig,
  Carrier,
  CommercialShippingSettings,
  DeliveryDriver,
  DeliveryOccurrenceReason,
  DeliveryRegion,
  DeliveryStatus,
  DeliveryVehicle,
  FreeShippingCampaign,
  FreightRule,
  LogisticsIntegrationId,
  ShippingMethodConfig,
} from '../types/shipping';

export const SHIPPING_QUERY_KEY = ['shipping'] as const;

export function useShippingMethodsQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'methods'],
    queryFn: () => ShippingService.getMethods(),
  });
}

export function useCarriersQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'carriers'],
    queryFn: () => ShippingService.getCarriers(),
  });
}

export function useDriversQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'drivers'],
    queryFn: () => ShippingService.getDrivers(),
  });
}

export function useVehiclesQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'vehicles'],
    queryFn: () => ShippingService.getVehicles(),
  });
}

export function useDeliveryRegionsQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'regions'],
    queryFn: () => ShippingService.getRegions(),
  });
}

export function useFreightRulesQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'rules'],
    queryFn: () => ShippingService.getFreightRules(),
  });
}

export function useFreeShippingCampaignsQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'campaigns'],
    queryFn: () => ShippingService.getCampaigns(),
  });
}

export function useAssemblyServicesQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'assembly'],
    queryFn: () => ShippingService.getAssemblyServices(),
  });
}

export function useShippingSettingsQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'settings'],
    queryFn: () => ShippingService.getSettings(),
  });
}

export function useLogisticsIntegrationsQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'integrations'],
    queryFn: () => ShippingService.getIntegrations(),
  });
}

export function useShipmentsQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'shipments'],
    queryFn: () => ShippingService.getShipments(),
  });
}

export function useShippingMetricsQuery() {
  return useQuery({
    queryKey: [...SHIPPING_QUERY_KEY, 'metrics'],
    queryFn: () => ShippingService.getDashboardMetrics(),
  });
}

export function useShippingMutations() {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: SHIPPING_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
  };

  const upsertMethod = useMutation({
    mutationFn: async (method: ShippingMethodConfig) =>
      ShippingService.upsertMethod(method),
    onSuccess: invalidateAll,
  });

  const upsertCarrier = useMutation({
    mutationFn: async (
      carrier: Omit<Carrier, 'id' | 'createdAt'> & { id?: string }
    ) => ShippingService.upsertCarrier(carrier),
    onSuccess: invalidateAll,
  });

  const deleteCarrier = useMutation({
    mutationFn: async (id: string) => ShippingService.deleteCarrier(id),
    onSuccess: invalidateAll,
  });

  const upsertDriver = useMutation({
    mutationFn: async (driver: Omit<DeliveryDriver, 'id'> & { id?: string }) =>
      ShippingService.upsertDriver(driver),
    onSuccess: invalidateAll,
  });

  const upsertVehicle = useMutation({
    mutationFn: async (
      vehicle: Omit<DeliveryVehicle, 'id'> & { id?: string }
    ) => ShippingService.upsertVehicle(vehicle),
    onSuccess: invalidateAll,
  });

  const upsertRegion = useMutation({
    mutationFn: async (
      region: Omit<DeliveryRegion, 'id'> & { id?: string }
    ) => ShippingService.upsertRegion(region),
    onSuccess: invalidateAll,
  });

  const deleteRegion = useMutation({
    mutationFn: async (id: string) => ShippingService.deleteRegion(id),
    onSuccess: invalidateAll,
  });

  const upsertFreightRule = useMutation({
    mutationFn: async (rule: Omit<FreightRule, 'id'> & { id?: string }) =>
      ShippingService.upsertFreightRule(rule),
    onSuccess: invalidateAll,
  });

  const deleteFreightRule = useMutation({
    mutationFn: async (id: string) => ShippingService.deleteFreightRule(id),
    onSuccess: invalidateAll,
  });

  const upsertCampaign = useMutation({
    mutationFn: async (
      camp: Omit<FreeShippingCampaign, 'id'> & { id?: string }
    ) => ShippingService.upsertCampaign(camp),
    onSuccess: invalidateAll,
  });

  const upsertAssemblyService = useMutation({
    mutationFn: async (
      svc: Omit<AssemblyServiceConfig, 'id'> & { id?: string }
    ) => ShippingService.upsertAssemblyService(svc),
    onSuccess: invalidateAll,
  });

  const updateSettings = useMutation({
    mutationFn: async (patch: Partial<CommercialShippingSettings>) =>
      ShippingService.updateSettings(patch),
    onSuccess: invalidateAll,
  });

  const updateIntegration = useMutation({
    mutationFn: async (params: {
      id: LogisticsIntegrationId;
      updates: {
        environment?: 'demonstracao' | 'sandbox' | 'producao';
        activeInDemo?: boolean;
        notes?: string;
      };
    }) => ShippingService.updateIntegration(params.id, params.updates),
    onSuccess: invalidateAll,
  });

  const createShipment = useMutation({
    mutationFn: async (input: CreateShipmentFromOrderInput) =>
      ShippingService.createShipmentFromOrder(input),
    onSuccess: invalidateAll,
  });

  const updateShipmentStatus = useMutation({
    mutationFn: async (params: {
      shipmentId: string;
      status: DeliveryStatus;
      notes?: string;
    }) =>
      ShippingService.updateShipmentStatus(params.shipmentId, params.status, {
        notes: params.notes,
      }),
    onSuccess: invalidateAll,
  });

  const assignAndReschedule = useMutation({
    mutationFn: async (params: {
      shipmentId: string;
      carrierId?: string;
      driverId?: string;
      vehicleId?: string;
      scheduledDate?: string;
      scheduledSlot?: string;
      reason?: string;
    }) =>
      ShippingService.assignLogisticsAndReschedule(params.shipmentId, params),
    onSuccess: invalidateAll,
  });

  const registerProof = useMutation({
    mutationFn: async (params: {
      shipmentId: string;
      deliveredAt: string;
      receiverName: string;
      responsibleActor: string;
      outcomeStatus:
        | 'Entregue'
        | 'Tentativa de entrega sem sucesso'
        | 'Devolvida';
      occurrenceReason?: DeliveryOccurrenceReason;
      notes?: string;
      demoPhotoRef?: string;
      demoSignatureLabel?: string;
    }) => ShippingService.registerProof(params.shipmentId, params),
    onSuccess: invalidateAll,
  });

  return {
    upsertMethod,
    upsertCarrier,
    deleteCarrier,
    upsertDriver,
    upsertVehicle,
    upsertRegion,
    deleteRegion,
    upsertFreightRule,
    deleteFreightRule,
    upsertCampaign,
    upsertAssemblyService,
    updateSettings,
    updateIntegration,
    createShipment,
    updateShipmentStatus,
    assignAndReschedule,
    registerProof,
  };
}
