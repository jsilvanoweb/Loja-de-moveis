import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  productRepository,
  type ProductUpsertPayload,
} from '../services/productRepository';
import { useToast } from '../contexts/ToastContext';

export function useAdminProductsQuery() {
  return useQuery({
    queryKey: ['admin', 'products'],
    queryFn: async () => productRepository.getAll(),
  });
}

export function useAdminProductMutations() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  function invalidateCatalog() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['product'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  }

  const createMutation = useMutation({
    mutationFn: async (payload: ProductUpsertPayload) => productRepository.create(payload),
    onSuccess: (created) => {
      invalidateCatalog();
      showToast(`Produto "${created.name}" cadastrado com sucesso!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao cadastrar produto.', 'error');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: ProductUpsertPayload;
    }) => productRepository.update(id, payload),
    onSuccess: (updated) => {
      invalidateCatalog();
      showToast(`Produto "${updated.name}" atualizado e sincronizado com a loja!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao atualizar produto.', 'error');
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: async (id: string) => productRepository.duplicate(id),
    onSuccess: (copy) => {
      invalidateCatalog();
      showToast(`Cópia "${copy.name}" criada como inativa para revisão.`, 'info');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      productRepository.remove(id);
    },
    onSuccess: () => {
      invalidateCatalog();
      showToast('Produto excluído com sucesso.', 'info');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async (id: string) => productRepository.toggleStatus(id),
    onSuccess: (updated) => {
      invalidateCatalog();
      showToast(
        updated.status === 'inactive'
          ? `"${updated.name}" desativado na loja pública.`
          : `"${updated.name}" ativado na loja pública!`,
        'success'
      );
    },
  });

  const toggleFlagMutation = useMutation({
    mutationFn: async ({
      id,
      flag,
    }: {
      id: string;
      flag: 'featured' | 'isLaunch' | 'isPromotion';
    }) => productRepository.toggleFlag(id, flag),
    onSuccess: () => {
      invalidateCatalog();
      showToast('Selo do produto atualizado e refletido na loja.', 'success');
    },
  });

  return {
    createProduct: createMutation.mutateAsync,
    updateProduct: updateMutation.mutateAsync,
    duplicateProduct: duplicateMutation.mutateAsync,
    deleteProduct: deleteMutation.mutateAsync,
    toggleStatus: toggleStatusMutation.mutateAsync,
    toggleFlag: toggleFlagMutation.mutateAsync,
    isSaving: createMutation.isPending || updateMutation.isPending,
  };
}
