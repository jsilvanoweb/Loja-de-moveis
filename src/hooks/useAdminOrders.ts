import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  orderRepository,
  type CreateOrderReturnInput,
} from '../services/orderRepository';
import type {
  CreateOrderPayload,
  OrderStatus,
  PaymentStatus,
} from '../types/order';

export const ADMIN_ORDERS_QUERY_KEY = ['admin', 'orders'] as const;

export function useAdminOrdersQuery() {
  return useQuery({
    queryKey: ADMIN_ORDERS_QUERY_KEY,
    queryFn: () => orderRepository.getAll(),
  });
}

export function useAdminOrderMetricsQuery() {
  return useQuery({
    queryKey: [...ADMIN_ORDERS_QUERY_KEY, 'metrics'],
    queryFn: () => orderRepository.getMetrics(),
  });
}

export function useAdminOrderMutations() {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ADMIN_ORDERS_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ['payments'] });
    queryClient.invalidateQueries({ queryKey: ['shipping'] });
    queryClient.invalidateQueries({ queryKey: ['promotions'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  const createOrder = useMutation({
    mutationFn: async (payload: CreateOrderPayload) =>
      orderRepository.create(payload),
    onSuccess: invalidateAll,
  });

  const updateOrderStatus = useMutation({
    mutationFn: async (params: { orderId: string; status: OrderStatus }) =>
      orderRepository.updateOrderStatus(params.orderId, params.status),
    onSuccess: invalidateAll,
  });

  const updatePaymentStatus = useMutation({
    mutationFn: async (params: {
      orderId: string;
      paymentStatus: PaymentStatus;
    }) => orderRepository.updatePaymentStatus(params.orderId, params.paymentStatus),
    onSuccess: invalidateAll,
  });

  const updateInternalNotes = useMutation({
    mutationFn: async (params: { orderId: string; notes: string }) =>
      orderRepository.updateInternalNotes(params.orderId, params.notes),
    onSuccess: invalidateAll,
  });

  const cancelOrder = useMutation({
    mutationFn: async (params: { orderId: string; reason: string }) =>
      orderRepository.cancelOrder(params.orderId, params.reason),
    onSuccess: invalidateAll,
  });

  const createReturn = useMutation({
    mutationFn: async (params: {
      orderId: string;
      input: CreateOrderReturnInput;
    }) => orderRepository.createReturn(params.orderId, params.input),
    onSuccess: invalidateAll,
  });

  return {
    createOrder,
    updateOrderStatus,
    updatePaymentStatus,
    updateInternalNotes,
    cancelOrder,
    createReturn,
  };
}
