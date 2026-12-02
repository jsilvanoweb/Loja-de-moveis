import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryRepository } from '../services/inventoryRepository';
import type {
  StockAdjustmentInput,
  StockEntryInput,
  StockExitInput,
} from '../types/inventory';
import { useToast } from '../contexts/ToastContext';

export function useAdminInventoryQuery() {
  return useQuery({
    queryKey: ['admin', 'inventory'],
    queryFn: async () => ({
      summary: inventoryRepository.getSummary(),
      movements: inventoryRepository.getMovements(),
      lastMovementByProduct: inventoryRepository.getLastMovementByProduct(),
    }),
  });
}

export function useAdminInventoryMutations() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  function invalidateInventoryAndCatalog() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['product'] });
  }

  const entryMutation = useMutation({
    mutationFn: async (input: StockEntryInput) =>
      inventoryRepository.registerEntry(input),
    onSuccess: (mov) => {
      invalidateInventoryAndCatalog();
      showToast(
        `Entrada registrada: +${mov.quantityMoved} un. em "${mov.productName}".`,
        'success'
      );
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao registrar entrada no estoque.', 'error');
    },
  });

  const exitMutation = useMutation({
    mutationFn: async (input: StockExitInput) =>
      inventoryRepository.registerExit(input),
    onSuccess: (mov) => {
      invalidateInventoryAndCatalog();
      showToast(
        `Saída registrada: -${mov.quantityMoved} un. de "${mov.productName}".`,
        'info'
      );
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao registrar saída no estoque.', 'error');
    },
  });

  const adjustmentMutation = useMutation({
    mutationFn: async (input: StockAdjustmentInput) =>
      inventoryRepository.registerAdjustment(input),
    onSuccess: (mov) => {
      invalidateInventoryAndCatalog();
      showToast(
        `Ajuste registrado para "${mov.productName}" (novo saldo: ${mov.newStock} un.).`,
        'success'
      );
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao registrar ajuste de estoque.', 'error');
    },
  });

  const minStockMutation = useMutation({
    mutationFn: async ({
      productId,
      minStock,
    }: {
      productId: string;
      minStock: number;
    }) => inventoryRepository.updateMinStock(productId, minStock),
    onSuccess: (updated) => {
      invalidateInventoryAndCatalog();
      showToast(
        `Estoque mínimo de "${updated.name}" atualizado para ${updated.minStock} un.`,
        'success'
      );
    },
  });

  return {
    registerEntry: entryMutation.mutateAsync,
    registerExit: exitMutation.mutateAsync,
    registerAdjustment: adjustmentMutation.mutateAsync,
    updateMinStock: minStockMutation.mutateAsync,
    isSubmitting:
      entryMutation.isPending ||
      exitMutation.isPending ||
      adjustmentMutation.isPending ||
      minStockMutation.isPending,
  };
}
