import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supplierRepository } from '../services/supplierRepository';
import type { SupplierRating, SupplierUpsertPayload } from '../types/supplier';
import { useToast } from '../contexts/ToastContext';

export function useAdminSuppliersQuery() {
  return useQuery({
    queryKey: ['admin', 'suppliers'],
    queryFn: async () => supplierRepository.getAll(),
  });
}

export function useAdminSupplierMutations() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
  }

  const createSupplier = useMutation({
    mutationFn: async (payload: SupplierUpsertPayload) =>
      supplierRepository.create(payload),
    onSuccess: (created) => {
      invalidateAll();
      showToast(`Fornecedor "${created.tradeName}" cadastrado com sucesso!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao cadastrar fornecedor.', 'error');
    },
  });

  const updateSupplier = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: SupplierUpsertPayload;
    }) => supplierRepository.update(id, payload),
    onSuccess: (updated) => {
      invalidateAll();
      showToast(`Fornecedor "${updated.tradeName}" atualizado com sucesso!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao atualizar fornecedor.', 'error');
    },
  });

  const toggleStatus = useMutation({
    mutationFn: async (id: string) => supplierRepository.toggleStatus(id),
    onSuccess: (updated) => {
      invalidateAll();
      showToast(
        updated.status === 'active'
          ? `Fornecedor "${updated.tradeName}" ativado.`
          : `Fornecedor "${updated.tradeName}" desativado (vínculos preservados).`,
        'info'
      );
    },
  });

  const updateRating = useMutation({
    mutationFn: async ({ id, rating }: { id: string; rating: SupplierRating }) =>
      supplierRepository.updateRating(id, rating),
    onSuccess: () => {
      invalidateAll();
      showToast('Avaliação interna salva com sucesso.', 'success');
    },
  });

  const addNote = useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: { author: string; type: 'comentario' | 'ocorrencia'; text: string };
    }) => supplierRepository.addInternalNote(id, input),
    onSuccess: () => {
      invalidateAll();
      showToast('Registro adicionado às observações internas.', 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao registrar observação.', 'error');
    },
  });

  const removeNote = useMutation({
    mutationFn: async ({ id, noteId }: { id: string; noteId: string }) =>
      supplierRepository.removeInternalNote(id, noteId),
    onSuccess: () => {
      invalidateAll();
      showToast('Observação removida.', 'info');
    },
  });

  const deleteSupplier = useMutation({
    mutationFn: async (id: string) => supplierRepository.remove(id),
    onSuccess: () => {
      invalidateAll();
      showToast('Fornecedor excluído com sucesso.', 'info');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Não foi possível excluir o fornecedor.', 'error');
    },
  });

  return {
    createSupplier: createSupplier.mutateAsync,
    updateSupplier: updateSupplier.mutateAsync,
    toggleStatus: toggleStatus.mutateAsync,
    updateRating: updateRating.mutateAsync,
    addNote: addNote.mutateAsync,
    removeNote: removeNote.mutateAsync,
    deleteSupplier: deleteSupplier.mutateAsync,
    isSaving: createSupplier.isPending || updateSupplier.isPending,
  };
}
