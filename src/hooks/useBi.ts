import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FINANCE_UPDATED_EVENT } from '../services/financeService';
import { MetricsService } from '../services/metricsService';
import { AnalyticsService, type SalesReportFilter } from '../services/analyticsService';
import { BI_UPDATED_EVENT, ReportService } from '../services/reportService';
import type { BiDateRange, CustomReportConfig } from '../types/bi';

export const BI_QUERY_KEYS = {
  root: ['bi'] as const,
  exec: (range: BiDateRange) => ['bi', 'executive', range] as const,
  goals: (range: BiDateRange) => ['bi', 'goals', range] as const,
  sales: (filters: SalesReportFilter) => ['bi', 'sales', filters] as const,
  revenue: (range: BiDateRange) => ['bi', 'revenue', range] as const,
  products: (range: BiDateRange) => ['bi', 'products', range] as const,
  categories: (range: BiDateRange) => ['bi', 'categories', range] as const,
  customers: ['bi', 'customers'] as const,
  orders: (range: BiDateRange) => ['bi', 'orders', range] as const,
  payments: (range: BiDateRange) => ['bi', 'payments', range] as const,
  inventory: (cat: string, sup: string) => ['bi', 'inventory', cat, sup] as const,
  suppliers: ['bi', 'suppliers'] as const,
  deliveries: (range: BiDateRange) => ['bi', 'deliveries', range] as const,
  promotions: (range: BiDateRange) => ['bi', 'promotions', range] as const,
  profitability: (range: BiDateRange, dim: string) =>
    ['bi', 'profitability', range, dim] as const,
  alerts: (range: BiDateRange) => ['bi', 'alerts', range] as const,
  insights: (range: BiDateRange) => ['bi', 'insights', range] as const,
  customReports: ['bi', 'custom-reports'] as const,
  summaryPrefs: ['bi', 'summary-prefs'] as const,
};

export function useBiSyncListener() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: BI_QUERY_KEYS.root });
    };
    window.addEventListener(BI_UPDATED_EVENT, refresh);
    window.addEventListener(FINANCE_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener(BI_UPDATED_EVENT, refresh);
      window.removeEventListener(FINANCE_UPDATED_EVENT, refresh);
    };
  }, [queryClient]);
}

export function useExecutiveDashboardQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.exec(range),
    queryFn: async () => MetricsService.getExecutiveDashboard(range),
  });
}

export function useBusinessGoalsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.goals(range),
    queryFn: async () => ({
      config: MetricsService.getGoals(),
      progress: MetricsService.getGoalsProgress(range),
    }),
  });
}

export function useSalesReportQuery(filters: SalesReportFilter) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.sales(filters),
    queryFn: async () => AnalyticsService.getSalesReport(filters),
  });
}

export function useRevenueReportQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.revenue(range),
    queryFn: async () => AnalyticsService.getRevenueReport(range),
  });
}

export function useProductAnalyticsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.products(range),
    queryFn: async () => AnalyticsService.getProductAnalytics(range),
  });
}

export function useCategoryAnalyticsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.categories(range),
    queryFn: async () => AnalyticsService.getCategoryAnalytics(range),
  });
}

export function useCustomerAnalyticsQuery() {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.customers,
    queryFn: async () => AnalyticsService.getCustomerAnalytics(),
  });
}

export function useOrderAnalyticsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.orders(range),
    queryFn: async () => AnalyticsService.getOrderAnalytics(range),
  });
}

export function usePaymentAnalyticsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.payments(range),
    queryFn: async () => AnalyticsService.getPaymentAnalytics(range),
  });
}

export function useInventoryAnalyticsQuery(cat = '', sup = '') {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.inventory(cat, sup),
    queryFn: async () => AnalyticsService.getInventoryAnalytics(cat, sup),
  });
}

export function useSupplierAnalyticsQuery() {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.suppliers,
    queryFn: async () => AnalyticsService.getSupplierAnalytics(),
  });
}

export function useDeliveryAnalyticsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.deliveries(range),
    queryFn: async () => AnalyticsService.getDeliveryAnalytics(range),
  });
}

export function usePromotionAnalyticsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.promotions(range),
    queryFn: async () => AnalyticsService.getPromotionAnalytics(range),
  });
}

export function useBiProfitabilityQuery(
  range: BiDateRange,
  dim: 'product' | 'category' | 'order' | 'customer' | 'channel'
) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.profitability(range, dim),
    queryFn: async () => AnalyticsService.getProfitabilityByDimension(range, dim),
  });
}

export function useBusinessAlertsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.alerts(range),
    queryFn: async () => AnalyticsService.getBusinessAlerts(range),
  });
}

export function useCommercialInsightsQuery(range: BiDateRange) {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.insights(range),
    queryFn: async () => AnalyticsService.getCommercialInsights(range),
  });
}

export function useCustomReportsQuery() {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.customReports,
    queryFn: async () => ReportService.getSavedReports(),
  });
}

export function useSummaryPrefsQuery() {
  useBiSyncListener();
  return useQuery({
    queryKey: BI_QUERY_KEYS.summaryPrefs,
    queryFn: async () => ReportService.getSummaryPrefs(),
  });
}

export function useBiMutationHelper() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: BI_QUERY_KEYS.root });
  };
  return useMutation({
    mutationFn: async (fn: () => unknown | Promise<unknown>) => await fn(),
    onSuccess: invalidate,
  });
}

export function useExecuteCustomReportQuery(
  report: CustomReportConfig | undefined,
  range: BiDateRange
) {
  useBiSyncListener();
  return useQuery({
    queryKey: ['bi', 'execute-custom', report, range],
    enabled: Boolean(report),
    queryFn: async () =>
      report ? ReportService.executeCustomReport(report, range) : [],
  });
}
