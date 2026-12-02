import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Customer, CustomerAddress, CustomerUpsertPayload } from '../types/customer';
import { customerRepository } from '../services/customerRepository';
import { useToast } from './ToastContext';

interface CustomerSessionContextValue {
  currentCustomer: Customer | null;
  loginDemoByEmail: (email: string) => void;
  loginDemoDefault: () => void;
  registerStoreCustomer: (input: {
    name: string;
    email: string;
    phone: string;
    marketingOptIn: boolean;
  }) => Customer;
  updateCurrentCustomerProfile: (payload: CustomerUpsertPayload) => void;
  saveCurrentCustomerAddresses: (addresses: CustomerAddress[]) => void;
  requestPrivacyAction: (kind: 'update' | 'anonymization') => void;
  logoutDemo: () => void;
}

const SESSION_ID_KEY = 'meular_demo_active_customer_id';

const CustomerSessionContext = createContext<
  CustomerSessionContextValue | undefined
>(undefined);

/**
 * Sessão demonstrativa da loja pública (sem senhas ou autenticação real).
 * Sincroniza ações do cliente na loja com o módulo administrativo de Clientes.
 */
export function CustomerSessionProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(SESSION_ID_KEY);
    } catch {
      return null;
    }
  });

  const currentCustomer = activeCustomerId
    ? customerRepository.getById(activeCustomerId) ?? null
    : null;

  const syncQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  }, [queryClient]);

  const setSessionId = useCallback((id: string | null) => {
    setActiveCustomerId(id);
    try {
      if (id) sessionStorage.setItem(SESSION_ID_KEY, id);
      else sessionStorage.removeItem(SESSION_ID_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loginDemoByEmail = useCallback(
    (email: string) => {
      const existing = customerRepository.findByEmail(email);
      if (existing) {
        setSessionId(existing.id);
        showToast(`Sessão demonstrativa iniciada como ${existing.name}.`, 'success');
        return;
      }
      const fallback = customerRepository.getAll()[0];
      if (fallback) {
        setSessionId(fallback.id);
        showToast(
          `Modo demonstração: exibindo conta fictícia "${fallback.name}".`,
          'info'
        );
      }
    },
    [setSessionId, showToast]
  );

  const loginDemoDefault = useCallback(() => {
    const first = customerRepository.getAll()[0];
    if (first) {
      setSessionId(first.id);
      showToast(`Conectado em modo demonstração (${first.name}).`, 'success');
    }
  }, [setSessionId, showToast]);

  const registerStoreCustomer = useCallback(
    (input: {
      name: string;
      email: string;
      phone: string;
      marketingOptIn: boolean;
    }) => {
      const created = customerRepository.create(
        {
          personType: 'PF',
          name: input.name,
          document: '',
          status: 'active',
          phone: input.phone,
          whatsapp: input.phone,
          email: input.email,
          contactPreference: 'WhatsApp',
          addresses: [],
          origin: 'Loja Virtual',
          internalNotes: 'Cliente cadastrado pela loja pública (demo).',
          purchasePreferences: '',
          marketingOptIn: input.marketingOptIn,
          tagIds: ['tag-new'],
        },
        'Auto-cadastro Loja'
      );
      setSessionId(created.id);
      syncQueries();
      showToast(
        `Cadastro demonstrativo criado (${created.code}) e sincronizado com o painel!`,
        'success'
      );
      return created;
    },
    [setSessionId, showToast, syncQueries]
  );

  const updateCurrentCustomerProfile = useCallback(
    (payload: CustomerUpsertPayload) => {
      if (!currentCustomer) return;
      customerRepository.update(currentCustomer.id, payload, 'Portal do Cliente');
      syncQueries();
      showToast('Seus dados foram atualizados (sincronizado com o painel).', 'success');
    },
    [currentCustomer, showToast, syncQueries]
  );

  const saveCurrentCustomerAddresses = useCallback(
    (addresses: CustomerAddress[]) => {
      if (!currentCustomer) return;
      customerRepository.saveAddresses(
        currentCustomer.id,
        addresses,
        'Portal do Cliente'
      );
      syncQueries();
      showToast('Endereços salvos na sua conta.', 'success');
    },
    [currentCustomer, showToast, syncQueries]
  );

  const requestPrivacyAction = useCallback(
    (kind: 'update' | 'anonymization') => {
      if (!currentCustomer) return;
      customerRepository.requestUpdateOrAnonymization(currentCustomer.id, kind);
      syncQueries();
      showToast(
        kind === 'update'
          ? 'Solicitação de atualização cadastral enviada.'
          : 'Solicitação de exclusão/anonimização registrada.',
        'info'
      );
    },
    [currentCustomer, showToast, syncQueries]
  );

  const logoutDemo = useCallback(() => {
    setSessionId(null);
    showToast('Sessão demonstrativa encerrada.', 'info');
  }, [setSessionId, showToast]);

  return (
    <CustomerSessionContext.Provider
      value={{
        currentCustomer,
        loginDemoByEmail,
        loginDemoDefault,
        registerStoreCustomer,
        updateCurrentCustomerProfile,
        saveCurrentCustomerAddresses,
        requestPrivacyAction,
        logoutDemo,
      }}
    >
      {children}
    </CustomerSessionContext.Provider>
  );
}

export function useCustomerSession() {
  const ctx = useContext(CustomerSessionContext);
  if (!ctx) {
    throw new Error(
      'useCustomerSession deve ser usado dentro de CustomerSessionProvider'
    );
  }
  return ctx;
}
