import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FINANCE_UPDATED_EVENT,
  FinanceService,
} from '../services/financeService';
import { CashFlowService } from '../services/cashFlowService';
import { ReconciliationService } from '../services/reconciliationService';
import type { FinanceDateRange } from '../types/finance';

export const FINANCE_QUERY_KEYS = {
  root: ['finance'] as const,
  metrics: (range: FinanceDateRange) => ['finance', 'metrics', range] as const,
  charts: (range: FinanceDateRange) => ['finance', 'charts', range] as const,
  cashFlow: (range: FinanceDateRange, mode: string, account: string) =>
    ['finance', 'cashflow', range, mode, account] as const,
  accounts: ['finance', 'accounts'] as const,
  categories: ['finance', 'categories'] as const,
  costCenters: ['finance', 'cost-centers'] as const,
  manualTxs: ['finance', 'manual-transactions'] as const,
  payables: ['finance', 'payables'] as const,
  receivables: ['finance', 'receivables'] as const,
  transfers: ['finance', 'transfers'] as const,
  cashSessions: ['finance', 'cash-sessions'] as const,
  recurring: ['finance', 'recurring'] as const,
  reconciliation: ['finance', 'reconciliation'] as const,
  statements: ['finance', 'statements'] as const,
  dre: (range: FinanceDateRange, regime: string) =>
    ['finance', 'dre', range, regime] as const,
  profitability: (range: FinanceDateRange) =>
    ['finance', 'profitability', range] as const,
  budget: ['finance', 'budget'] as const,
  alerts: ['finance', 'alerts'] as const,
  settings: ['finance', 'settings'] as const,
  audit: ['finance', 'audit'] as const,
};

export function useFinanceSyncListener() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_QUERY_KEYS.root });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    };
    window.addEventListener(FINANCE_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(FINANCE_UPDATED_EVENT, refresh);
  }, [queryClient]);
}

export function useFinanceDashboardMetricsQuery(range: FinanceDateRange) {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.metrics(range),
    queryFn: async () => FinanceService.getDashboardMetrics(range),
  });
}

export function useFinanceChartsQuery(range: FinanceDateRange) {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.charts(range),
    queryFn: async () => CashFlowService.getChartsBundle(range),
  });
}

export function useCashFlowQuery(
  range: FinanceDateRange,
  mode: 'realized' | 'projected',
  accountFilter = 'all'
) {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.cashFlow(range, mode, accountFilter),
    queryFn: async () =>
      CashFlowService.getCashFlowSnapshot(range, mode, accountFilter),
  });
}

export function useFinancialAccountsQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.accounts,
    queryFn: async () => {
      const list = FinanceService.getAccounts();
      return list.map((acc) => ({
        ...acc,
        currentBalanceCents: FinanceService.getAccountBalanceCents(acc.id),
      }));
    },
  });
}

export function useFinancialCategoriesQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.categories,
    queryFn: async () => FinanceService.getCategories(),
  });
}

export function useCostCentersQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.costCenters,
    queryFn: async () => FinanceService.getCostCenters(),
  });
}

export function useManualTransactionsQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.manualTxs,
    queryFn: async () => FinanceService.getManualTransactions(),
  });
}

export function usePayablesQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.payables,
    queryFn: async () => FinanceService.getPayables(),
  });
}

export function useReceivablesQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.receivables,
    queryFn: async () => FinanceService.syncReceivablesWithOrdersAndPayments(),
  });
}

export function useTransfersQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.transfers,
    queryFn: async () => FinanceService.getTransfers(),
  });
}

export function useCashSessionsQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.cashSessions,
    queryFn: async () => FinanceService.getCashSessions(),
  });
}

export function useRecurringRulesQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.recurring,
    queryFn: async () => FinanceService.getRecurringRules(),
  });
}

export function useReconciliationQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.reconciliation,
    queryFn: async () => ReconciliationService.getReconciliationMatrix(),
  });
}

export function useImportedStatementsQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.statements,
    queryFn: async () => ReconciliationService.getImportedStatements(),
  });
}

export function useDreQuery(
  range: FinanceDateRange,
  regime: 'competencia' | 'caixa'
) {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.dre(range, regime),
    queryFn: async () => FinanceService.getDreLines(range, regime),
  });
}

export function useProfitabilityQuery(range: FinanceDateRange) {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.profitability(range),
    queryFn: async () => FinanceService.getProductProfitability(range),
  });
}

export function useFinancialBudgetQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.budget,
    queryFn: async () => FinanceService.getBudgetConfig(),
  });
}

export function useFinancialAlertsQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.alerts,
    queryFn: async () => FinanceService.getFinancialAlerts(),
  });
}

export function useFinancialSettingsQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.settings,
    queryFn: async () => FinanceService.getSettings(),
  });
}

export function useFinanceAuditQuery() {
  useFinanceSyncListener();
  return useQuery({
    queryKey: FINANCE_QUERY_KEYS.audit,
    queryFn: async () => FinanceService.getAuditLogs(),
  });
}

export function useFinanceMutationHelper() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: FINANCE_QUERY_KEYS.root });
    queryClient.invalidateQueries({ queryKey: ['admin'] });
  };

  return useMutation({
    mutationFn: async (fn: () => unknown | Promise<unknown>) => await fn(),
    onSuccess: invalidate,
  });
}
