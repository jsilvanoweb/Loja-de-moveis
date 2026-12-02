import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { checkBackendHealth } from '../services/api';
import {
  BackendCatalogApi,
  BackendFinanceAndBiApi,
  BackendOperationsApi,
  BackendOrdersApi,
  BackendSecuritySettingsWhatsAppApi,
} from '../services/backendApiClient';

export function useBackendHealthQuery() {
  return useQuery({
    queryKey: ['backend', 'health'],
    queryFn: () => checkBackendHealth(),
    staleTime: 30_000,
    retry: false,
  });
}

export function useBackendProductsQuery(params?: {
  category?: string;
  search?: string;
  offers?: boolean;
}) {
  return useQuery({
    queryKey: ['backend', 'products', params ?? {}],
    queryFn: () => BackendCatalogApi.getProducts(params),
    retry: false,
  });
}

export function useBackendOrdersQuery(enabled = true) {
  return useQuery({
    queryKey: ['backend', 'orders'],
    queryFn: () => BackendOrdersApi.list(),
    enabled,
    retry: false,
  });
}

export function useBackendFinanceDashboardQuery(enabled = true) {
  return useQuery({
    queryKey: ['backend', 'finance-dashboard'],
    queryFn: () => BackendFinanceAndBiApi.getFinanceDashboard(),
    enabled,
    retry: false,
  });
}

export function useBackendExecutiveReportQuery(enabled = true) {
  return useQuery({
    queryKey: ['backend', 'executive-report'],
    queryFn: () => BackendFinanceAndBiApi.getExecutiveReport(),
    enabled,
    retry: false,
  });
}

export function useBackendSettingsQuery(enabled = true) {
  return useQuery({
    queryKey: ['backend', 'settings'],
    queryFn: () => BackendSecuritySettingsWhatsAppApi.getSettings(),
    enabled,
    retry: false,
  });
}

export function useBackendMutations() {
  const qc = useQueryClient();

  const createProduct = useMutation({
    mutationFn: (payload: Record<string, unknown>) => BackendCatalogApi.createProduct(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['backend', 'products'] }),
  });

  const confirmPayment = useMutation({
    mutationFn: ({ paymentId, payload }: { paymentId: string; payload?: Record<string, unknown> }) =>
      BackendOperationsApi.confirmPayment(paymentId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['backend', 'orders'] });
      qc.invalidateQueries({ queryKey: ['backend', 'finance-dashboard'] });
    },
  });

  const updateSettingsSection = useMutation({
    mutationFn: ({ section, payload }: { section: string; payload: Record<string, unknown> }) =>
      BackendSecuritySettingsWhatsAppApi.updateSettingsSection(section, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['backend', 'settings'] }),
  });

  return { createProduct, confirmPayment, updateSettingsSection };
}
