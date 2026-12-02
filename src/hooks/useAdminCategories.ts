import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  categoryRepository,
  type CategoryUpsertPayload,
  type SubcategoryUpsertPayload,
} from '../services/categoryRepository';
import { useToast } from '../contexts/ToastContext';

export function useAdminCategoriesQuery() {
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: async () => categoryRepository.getAll(),
  });
}

export function useAdminCategoryMutations() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['product'] });
  }

  const createCategory = useMutation({
    mutationFn: async (payload: CategoryUpsertPayload) =>
      categoryRepository.create(payload),
    onSuccess: (created) => {
      invalidateAll();
      showToast(`Categoria "${created.name}" criada com sucesso!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao criar categoria.', 'error');
    },
  });

  const updateCategory = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: CategoryUpsertPayload;
    }) => categoryRepository.update(id, payload),
    onSuccess: (updated) => {
      invalidateAll();
      showToast(`Categoria "${updated.name}" atualizada!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao atualizar categoria.', 'error');
    },
  });

  const toggleActive = useMutation({
    mutationFn: async (id: string) => categoryRepository.toggleActive(id),
    onSuccess: (updated) => {
      invalidateAll();
      showToast(
        updated.active
          ? `Categoria "${updated.name}" ativada na loja.`
          : `Categoria "${updated.name}" desativada na loja.`,
        'info'
      );
    },
  });

  const toggleFeatured = useMutation({
    mutationFn: async (id: string) => categoryRepository.toggleFeatured(id),
    onSuccess: (updated) => {
      invalidateAll();
      showToast(
        updated.featuredOnHome
          ? `"${updated.name}" destacada na Home.`
          : `"${updated.name}" removida dos destaques da Home.`,
        'info'
      );
    },
  });

  const moveOrder = useMutation({
    mutationFn: async ({
      id,
      direction,
    }: {
      id: string;
      direction: 'up' | 'down';
    }) => categoryRepository.moveOrder(id, direction),
    onSuccess: () => {
      invalidateAll();
    },
  });

  const deleteCategory = useMutation({
    mutationFn: async ({
      id,
      transferToCategoryId,
    }: {
      id: string;
      transferToCategoryId?: string;
    }) => categoryRepository.deleteCategory(id, transferToCategoryId),
    onSuccess: () => {
      invalidateAll();
      showToast('Categoria excluída com sucesso.', 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Não foi possível excluir a categoria.', 'error');
    },
  });

  const addSubcategory = useMutation({
    mutationFn: async ({
      categoryId,
      payload,
    }: {
      categoryId: string;
      payload: SubcategoryUpsertPayload;
    }) => categoryRepository.addSubcategory(categoryId, payload),
    onSuccess: () => {
      invalidateAll();
      showToast('Subcategoria adicionada com sucesso!', 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao adicionar subcategoria.', 'error');
    },
  });

  const updateSubcategory = useMutation({
    mutationFn: async ({
      categoryId,
      subId,
      payload,
    }: {
      categoryId: string;
      subId: string;
      payload: SubcategoryUpsertPayload;
    }) => categoryRepository.updateSubcategory(categoryId, subId, payload),
    onSuccess: () => {
      invalidateAll();
      showToast('Subcategoria atualizada com sucesso!', 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao atualizar subcategoria.', 'error');
    },
  });

  const toggleSubcategoryActive = useMutation({
    mutationFn: async ({
      categoryId,
      subId,
    }: {
      categoryId: string;
      subId: string;
    }) => categoryRepository.toggleSubcategoryActive(categoryId, subId),
    onSuccess: () => {
      invalidateAll();
      showToast('Status da subcategoria atualizado.', 'info');
    },
  });

  const deleteSubcategory = useMutation({
    mutationFn: async ({
      categoryId,
      subId,
    }: {
      categoryId: string;
      subId: string;
    }) => categoryRepository.deleteSubcategory(categoryId, subId),
    onSuccess: () => {
      invalidateAll();
      showToast('Subcategoria removida.', 'info');
    },
  });

  return {
    createCategory: createCategory.mutateAsync,
    updateCategory: updateCategory.mutateAsync,
    toggleActive: toggleActive.mutateAsync,
    toggleFeatured: toggleFeatured.mutateAsync,
    moveOrder: moveOrder.mutateAsync,
    deleteCategory: deleteCategory.mutateAsync,
    addSubcategory: addSubcategory.mutateAsync,
    updateSubcategory: updateSubcategory.mutateAsync,
    toggleSubcategoryActive: toggleSubcategoryActive.mutateAsync,
    deleteSubcategory: deleteSubcategory.mutateAsync,
    isSaving: createCategory.isPending || updateCategory.isPending,
  };
}
