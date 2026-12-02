import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PaymentGatewayService } from '../services/paymentGatewayService';
import { PaymentService } from '../services/paymentService';
import type {
  CommercialPaymentSettings,
  GatewayEnvironmentMode,
  ManualPaymentInput,
  PaymentGatewayId,
  PaymentMethodConfig,
  PaymentTransactionStatus,
  RefundRequestInput,
  StorePaymentMethodCode,
} from '../types/payment';

export const PAYMENTS_QUERY_KEY = ['payments'] as const;

export function usePaymentMethodsQuery() {
  return useQuery({
    queryKey: [...PAYMENTS_QUERY_KEY, 'methods'],
    queryFn: () => PaymentService.getMethods(),
  });
}

export function usePaymentSettingsQuery() {
  return useQuery({
    queryKey: [...PAYMENTS_QUERY_KEY, 'settings'],
    queryFn: () => PaymentService.getSettings(),
  });
}

export function usePaymentGatewaysQuery() {
  return useQuery({
    queryKey: [...PAYMENTS_QUERY_KEY, 'gateways'],
    queryFn: () => PaymentGatewayService.getAll(),
  });
}

export function usePaymentTransactionsQuery() {
  return useQuery({
    queryKey: [...PAYMENTS_QUERY_KEY, 'transactions'],
    queryFn: () => PaymentService.getTransactions(),
  });
}

export function usePaymentMetricsQuery() {
  return useQuery({
    queryKey: [...PAYMENTS_QUERY_KEY, 'metrics'],
    queryFn: () => PaymentService.getMetrics(),
  });
}

export function usePaymentMutations() {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: PAYMENTS_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  const updateMethod = useMutation({
    mutationFn: async (params: {
      code: StorePaymentMethodCode;
      patch: Partial<Omit<PaymentMethodConfig, 'code' | 'orderPaymentMethod'>>;
    }) => PaymentService.updateMethod(params.code, params.patch),
    onSuccess: invalidateAll,
  });

  const updateSettings = useMutation({
    mutationFn: async (patch: Partial<CommercialPaymentSettings>) =>
      PaymentService.updateSettings(patch),
    onSuccess: invalidateAll,
  });

  const updateGateway = useMutation({
    mutationFn: async (params: {
      id: PaymentGatewayId;
      updates: {
        environment?: GatewayEnvironmentMode;
        activeInDemo?: boolean;
        notes?: string;
      };
    }) => PaymentGatewayService.updateConfig(params.id, params.updates),
    onSuccess: invalidateAll,
  });

  const updateTransactionStatus = useMutation({
    mutationFn: async (params: {
      txId: string;
      status: PaymentTransactionStatus;
      reason?: string;
    }) =>
      PaymentService.updateStatus(params.txId, params.status, {
        reason: params.reason,
      }),
    onSuccess: invalidateAll,
  });

  const registerManualPayment = useMutation({
    mutationFn: async (input: ManualPaymentInput) =>
      PaymentService.registerManualPayment(input),
    onSuccess: invalidateAll,
  });

  const requestRefund = useMutation({
    mutationFn: async (params: { txId: string; input: RefundRequestInput }) =>
      PaymentService.requestRefund(params.txId, params.input),
    onSuccess: invalidateAll,
  });

  const updateAdminNotes = useMutation({
    mutationFn: async (params: { txId: string; notes: string }) =>
      PaymentService.updateAdminNotes(params.txId, params.notes),
    onSuccess: invalidateAll,
  });

  const simulateOutcome = useMutation({
    mutationFn: async (params: {
      txId: string;
      outcome:
        | 'approve'
        | 'refuse'
        | 'pending'
        | 'expire'
        | 'cancel'
        | 'refund_total'
        | 'refund_partial';
      partialRefundCents?: number;
    }) =>
      PaymentService.simulateOutcome(
        params.txId,
        params.outcome,
        params.partialRefundCents
      ),
    onSuccess: invalidateAll,
  });

  return {
    updateMethod,
    updateSettings,
    updateGateway,
    updateTransactionStatus,
    registerManualPayment,
    requestRefund,
    updateAdminNotes,
    simulateOutcome,
  };
}
