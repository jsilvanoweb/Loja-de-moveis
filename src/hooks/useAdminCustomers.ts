import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerRepository } from '../services/customerRepository';
import type {
  ContactPreference,
  CustomerAddress,
  CustomerUpsertPayload,
  TagColorKey,
} from '../types/customer';
import { useToast } from '../contexts/ToastContext';

export function useAdminCustomersQuery() {
  return useQuery({
    queryKey: ['admin', 'customers'],
    queryFn: async () => ({
      customers: customerRepository.getAll(),
      metrics: customerRepository.getMetrics(),
      tags: customerRepository.getTags(),
    }),
  });
}

export function useAdminCustomerMutations() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  }

  const createCustomer = useMutation({
    mutationFn: async (payload: CustomerUpsertPayload) =>
      customerRepository.create(payload),
    onSuccess: (created) => {
      invalidateAll();
      showToast(`Cliente "${created.name}" (${created.code}) cadastrado!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao cadastrar cliente.', 'error');
    },
  });

  const updateCustomer = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: CustomerUpsertPayload;
    }) => customerRepository.update(id, payload),
    onSuccess: (updated) => {
      invalidateAll();
      showToast(`Dados de "${updated.name}" atualizados com sucesso.`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao atualizar cliente.', 'error');
    },
  });

  const importBatch = useMutation({
    mutationFn: async (payloads: CustomerUpsertPayload[]) =>
      customerRepository.importBatch(payloads),
    onSuccess: (count) => {
      invalidateAll();
      showToast(`${count} cliente(s) importado(s) com sucesso via CSV!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro na importação CSV.', 'error');
    },
  });

  const toggleStatus = useMutation({
    mutationFn: async (id: string) => customerRepository.toggleStatus(id),
    onSuccess: (updated) => {
      invalidateAll();
      showToast(
        updated.status === 'active'
          ? `Cliente "${updated.name}" ativado.`
          : `Cliente "${updated.name}" desativado.`,
        'info'
      );
    },
  });

  const deleteCustomer = useMutation({
    mutationFn: async (id: string) => customerRepository.remove(id),
    onSuccess: () => {
      invalidateAll();
      showToast('Cliente excluído com sucesso.', 'info');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Não foi possível excluir o cliente.', 'error');
    },
  });

  const saveAddresses = useMutation({
    mutationFn: async ({
      customerId,
      addresses,
    }: {
      customerId: string;
      addresses: CustomerAddress[];
    }) => customerRepository.saveAddresses(customerId, addresses),
    onSuccess: () => {
      invalidateAll();
      showToast('Endereços atualizados com sucesso.', 'success');
    },
  });

  const createTag = useMutation({
    mutationFn: async (input: {
      name: string;
      color: TagColorKey;
      description?: string;
    }) => customerRepository.createTag(input),
    onSuccess: (tag) => {
      invalidateAll();
      showToast(`Etiqueta "${tag.name}" criada!`, 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao criar etiqueta.', 'error');
    },
  });

  const updateTag = useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: { name: string; color: TagColorKey; description?: string };
    }) => customerRepository.updateTag(id, input),
    onSuccess: () => {
      invalidateAll();
      showToast('Etiqueta atualizada.', 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao atualizar etiqueta.', 'error');
    },
  });

  const deleteTag = useMutation({
    mutationFn: async (id: string) => customerRepository.deleteTag(id),
    onSuccess: () => {
      invalidateAll();
      showToast('Etiqueta removida.', 'info');
    },
  });

  const toggleCustomerTag = useMutation({
    mutationFn: async ({
      customerId,
      tagId,
    }: {
      customerId: string;
      tagId: string;
    }) => customerRepository.toggleCustomerTag(customerId, tagId),
    onSuccess: () => {
      invalidateAll();
    },
  });

  const addSupportLog = useMutation({
    mutationFn: async ({
      customerId,
      input,
    }: {
      customerId: string;
      input: {
        channel: ContactPreference | 'Presencial';
        subject: string;
        notes: string;
        agentName: string;
      };
    }) => customerRepository.addSupportLog(customerId, input),
    onSuccess: () => {
      invalidateAll();
      showToast('Atendimento registrado no histórico do cliente.', 'success');
    },
    onError: (err: Error) => {
      showToast(err.message || 'Erro ao registrar atendimento.', 'error');
    },
  });

  const updateInternalNotes = useMutation({
    mutationFn: async ({
      customerId,
      notes,
    }: {
      customerId: string;
      notes: string;
    }) => customerRepository.updateInternalNotes(customerId, notes),
    onSuccess: () => {
      invalidateAll();
      showToast('Observações internas salvas.', 'success');
    },
  });

  const updatePrivacy = useMutation({
    mutationFn: async ({
      customerId,
      input,
    }: {
      customerId: string;
      input: { marketingOptIn?: boolean; preferredChannel?: ContactPreference };
    }) => customerRepository.updatePrivacy(customerId, input),
    onSuccess: () => {
      invalidateAll();
      showToast('Preferências de privacidade atualizadas.', 'success');
    },
  });

  const requestPrivacyAction = useMutation({
    mutationFn: async ({
      customerId,
      kind,
    }: {
      customerId: string;
      kind: 'update' | 'anonymization';
    }) => customerRepository.requestUpdateOrAnonymization(customerId, kind),
    onSuccess: (_, vars) => {
      invalidateAll();
      showToast(
        vars.kind === 'update'
          ? 'Solicitação de atualização cadastral registrada.'
          : 'Solicitação de anonimização (LGPD) registrada para análise.',
        'info'
      );
    },
  });

  return {
    createCustomer: createCustomer.mutateAsync,
    updateCustomer: updateCustomer.mutateAsync,
    importBatch: importBatch.mutateAsync,
    toggleStatus: toggleStatus.mutateAsync,
    deleteCustomer: deleteCustomer.mutateAsync,
    saveAddresses: saveAddresses.mutateAsync,
    createTag: createTag.mutateAsync,
    updateTag: updateTag.mutateAsync,
    deleteTag: deleteTag.mutateAsync,
    toggleCustomerTag: toggleCustomerTag.mutateAsync,
    addSupportLog: addSupportLog.mutateAsync,
    updateInternalNotes: updateInternalNotes.mutateAsync,
    updatePrivacy: updatePrivacy.mutateAsync,
    requestPrivacyAction: requestPrivacyAction.mutateAsync,
    isSaving:
      createCustomer.isPending ||
      updateCustomer.isPending ||
      importBatch.isPending,
  };
}
