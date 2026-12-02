import { CUSTOMER_MODULE_CONFIG, INITIAL_CUSTOMER_TAGS } from '../data/customerConfig';
import { DEMO_CUSTOMERS } from '../data/customersSeed';
import type {
  ContactPreference,
  Customer,
  CustomerActivityLog,
  CustomerAddress,
  CustomerDashboardMetrics,
  CustomerDemoFinancialRecord,
  CustomerDemoOrderRecord,
  CustomerSupportLog,
  CustomerTag,
  CustomerUpsertPayload,
  TagColorKey,
} from '../types/customer';
import type { Order } from '../types/order';
import { isValidEmail } from '../utils/formatters';
import {
  formatDocumentMask,
  isValidDocumentFormat,
  isValidPhone,
  onlyDigits,
} from '../utils/validators';

const CUSTOMERS_STORAGE_KEY = 'meular_demo_customers_v1';
const TAGS_STORAGE_KEY = 'meular_demo_customer_tags_v1';
const sessionDocumentHashes = new Map<string, string>();

function readCustomers(): Customer[] {
  try {
    const raw = localStorage.getItem(CUSTOMERS_STORAGE_KEY);
    if (!raw) {
      writeCustomers([...DEMO_CUSTOMERS]);
      return [...DEMO_CUSTOMERS];
    }
    const parsed = JSON.parse(raw) as Customer[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEMO_CUSTOMERS];
  } catch {
    return [...DEMO_CUSTOMERS];
  }
}

function writeCustomers(list: Customer[]): void {
  try {
    // Nunca persiste documentos brutos ou senhas no localStorage do navegador
    const sanitized = list.map((c) => {
      const digits = onlyDigits(c.document);
      if (digits && !c.document.includes('*')) {
        sessionDocumentHashes.set(c.id, digits);
      }
      return {
        ...c,
        document: c.document ? formatDocumentMask(c.document, false) : '',
      };
    });
    localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
}

function readTags(): CustomerTag[] {
  try {
    const raw = localStorage.getItem(TAGS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(TAGS_STORAGE_KEY, JSON.stringify(INITIAL_CUSTOMER_TAGS));
      return [...INITIAL_CUSTOMER_TAGS];
    }
    const parsed = JSON.parse(raw) as CustomerTag[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [...INITIAL_CUSTOMER_TAGS];
  } catch {
    return [...INITIAL_CUSTOMER_TAGS];
  }
}

function writeTags(tags: CustomerTag[]): void {
  try {
    localStorage.setItem(TAGS_STORAGE_KEY, JSON.stringify(tags));
  } catch {
    // Ignore storage quota errors
  }
}

function appendActivity(
  customer: Customer,
  action: string,
  actor: string
): CustomerActivityLog[] {
  const entry: CustomerActivityLog = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    action,
    actor,
    createdAt: new Date().toISOString().slice(0, 19),
  };
  return [entry, ...(customer.activities ?? [])];
}

function generateNextCode(list: Customer[]): string {
  const maxNum = list.reduce((max, c) => {
    const num = Number(c.code.replace(/\D/g, '')) || 0;
    return Math.max(max, num);
  }, 0);
  return `${CUSTOMER_MODULE_CONFIG.codePrefix}-${String(maxNum + 1).padStart(4, '0')}`;
}

function normalizeAddresses(addresses: CustomerAddress[]): CustomerAddress[] {
  if (addresses.length === 0) return [];
  const hasPrimary = addresses.some((a) => a.isPrimary);
  return addresses.map((addr, idx) => ({
    ...addr,
    isPrimary: hasPrimary ? addr.isPrimary : idx === 0,
  }));
}

/**
 * Serviço centralizado de clientes (dados demonstrativos sem senhas ou PII real).
 * Preparado para conexão futura com API REST em Laravel + MySQL 8.4.
 */
export const customerRepository = {
  getAll(): Customer[] {
    return [...readCustomers()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  getById(id: string): Customer | undefined {
    return readCustomers().find((c) => c.id === id);
  },

  findByEmail(email: string): Customer | undefined {
    const clean = email.trim().toLowerCase();
    return readCustomers().find((c) => c.email.toLowerCase() === clean);
  },

  getMetrics(): CustomerDashboardMetrics {
    const list = readCustomers();
    const currentMonthPrefix = new Date().toISOString().slice(0, 7);

    const newThisMonth = list.filter((c) =>
      c.createdAt.startsWith(currentMonthPrefix)
    ).length;
    const activeCustomers = list.filter((c) => c.status === 'active').length;
    const inactiveCustomers = list.filter((c) => c.status === 'inactive').length;
    const recurringCustomers = list.filter((c) => c.ordersCount > 1).length;
    const withoutPurchases = list.filter((c) => c.ordersCount === 0).length;
    const totalSales = list.reduce((sum, c) => sum + c.totalSpent, 0);
    const buyersCount = list.filter((c) => c.ordersCount > 0).length;
    const averageTicket = buyersCount > 0 ? totalSales / buyersCount : 0;

    return {
      totalCustomers: list.length,
      newThisMonth,
      activeCustomers,
      inactiveCustomers,
      recurringCustomers,
      withoutPurchases,
      averageTicket,
      totalSales,
    };
  },

  create(payload: CustomerUpsertPayload, actor = 'Administrador'): Customer {
    const list = readCustomers();

    if (!payload.name.trim()) {
      throw new Error('Informe o nome completo ou razão social.');
    }
    if (!isValidEmail(payload.email)) {
      throw new Error('Informe um e-mail válido.');
    }
    if (!isValidPhone(payload.phone)) {
      throw new Error('Informe um telefone válido com DDD.');
    }
    if (payload.document && !isValidDocumentFormat(payload.document, payload.personType)) {
      throw new Error(
        payload.personType === 'PF'
          ? 'O CPF deve conter 11 dígitos.'
          : 'O CNPJ deve conter 14 dígitos.'
      );
    }

    const docDigits = onlyDigits(payload.document);
    if (
      docDigits &&
      list.some(
        (c) =>
          onlyDigits(c.document) === docDigits ||
          sessionDocumentHashes.get(c.id) === docDigits
      )
    ) {
      throw new Error(
        `Já existe um cliente cadastrado com este ${payload.personType === 'PF' ? 'CPF' : 'CNPJ'}.`
      );
    }

    const created: Customer = {
      id: `cus-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      code: generateNextCode(list),
      personType: payload.personType,
      name: payload.name.trim(),
      tradeName: payload.tradeName?.trim() || undefined,
      document: payload.document.trim(),
      birthDate: payload.birthDate || undefined,
      stateRegistration: payload.stateRegistration?.trim() || undefined,
      status: payload.status,
      phone: payload.phone.trim(),
      secondaryPhone: payload.secondaryPhone?.trim() || undefined,
      whatsapp: payload.whatsapp.trim() || payload.phone.trim(),
      email: payload.email.trim().toLowerCase(),
      contactPreference: payload.contactPreference,
      addresses: normalizeAddresses(payload.addresses),
      origin: payload.origin || 'Loja Virtual',
      internalNotes: payload.internalNotes.trim(),
      purchasePreferences: payload.purchasePreferences.trim(),
      tagIds: payload.tagIds,
      ordersCount: 0,
      totalSpent: 0,
      demoOrders: [],
      demoFinancials: [],
      supportLogs: [],
      activities: [
        {
          id: `act-${Date.now()}`,
          action: `Cadastro criado (${payload.origin || 'Painel Admin'})`,
          actor,
          createdAt: new Date().toISOString().slice(0, 19),
        },
      ],
      privacy: {
        marketingOptIn: payload.marketingOptIn,
        preferredChannel: payload.contactPreference,
      },
      createdAt: new Date().toISOString().slice(0, 10),
    };

    writeCustomers([created, ...list]);
    return created;
  },

  update(
    id: string,
    payload: CustomerUpsertPayload,
    actor = 'Administrador'
  ): Customer {
    const list = readCustomers();
    const existing = list.find((c) => c.id === id);
    if (!existing) throw new Error('Cliente não encontrado.');

    if (!payload.name.trim()) throw new Error('Informe o nome completo ou razão social.');
    if (!isValidEmail(payload.email)) throw new Error('Informe um e-mail válido.');
    if (!isValidPhone(payload.phone)) throw new Error('Informe um telefone válido com DDD.');
    if (payload.document && !isValidDocumentFormat(payload.document, payload.personType)) {
      throw new Error(
        payload.personType === 'PF'
          ? 'O CPF deve conter 11 dígitos.'
          : 'O CNPJ deve conter 14 dígitos.'
      );
    }

    const docDigits = onlyDigits(payload.document);
    if (
      docDigits &&
      !payload.document.includes('*') &&
      list.some(
        (c) =>
          c.id !== id &&
          (onlyDigits(c.document) === docDigits ||
            sessionDocumentHashes.get(c.id) === docDigits)
      )
    ) {
      throw new Error(
        `Já existe outro cliente cadastrado com este ${payload.personType === 'PF' ? 'CPF' : 'CNPJ'}.`
      );
    }

    const updated: Customer = {
      ...existing,
      personType: payload.personType,
      name: payload.name.trim(),
      tradeName: payload.tradeName?.trim() || undefined,
      document: payload.document.trim(),
      birthDate: payload.birthDate || undefined,
      stateRegistration: payload.stateRegistration?.trim() || undefined,
      status: payload.status,
      phone: payload.phone.trim(),
      secondaryPhone: payload.secondaryPhone?.trim() || undefined,
      whatsapp: payload.whatsapp.trim() || payload.phone.trim(),
      email: payload.email.trim().toLowerCase(),
      contactPreference: payload.contactPreference,
      addresses: normalizeAddresses(payload.addresses),
      origin: payload.origin,
      internalNotes: payload.internalNotes.trim(),
      purchasePreferences: payload.purchasePreferences.trim(),
      tagIds: payload.tagIds,
      privacy: {
        ...existing.privacy,
        marketingOptIn: payload.marketingOptIn,
        preferredChannel: payload.contactPreference,
      },
      activities: appendActivity(existing, 'Dados cadastrais atualizados', actor),
    };

    writeCustomers(list.map((c) => (c.id === id ? updated : c)));
    return updated;
  },

  importBatch(payloads: CustomerUpsertPayload[]): number {
    let imported = 0;
    for (const p of payloads) {
      this.create(p, 'Importação CSV');
      imported += 1;
    }
    return imported;
  },

  toggleStatus(id: string, actor = 'Administrador'): Customer {
    const list = readCustomers();
    const target = list.find((c) => c.id === id);
    if (!target) throw new Error('Cliente não encontrado.');

    const nextStatus = target.status === 'active' ? 'inactive' : 'active';
    const updated: Customer = {
      ...target,
      status: nextStatus,
      activities: appendActivity(
        target,
        nextStatus === 'active' ? 'Cadastro reativado' : 'Cadastro desativado',
        actor
      ),
    };
    writeCustomers(list.map((c) => (c.id === id ? updated : c)));
    return updated;
  },

  remove(id: string): void {
    const list = readCustomers();
    const target = list.find((c) => c.id === id);
    if (!target) throw new Error('Cliente não encontrado.');

    if (target.ordersCount > 0 || target.totalSpent > 0 || target.demoFinancials.length > 0) {
      throw new Error(
        `Não é possível excluir "${target.name}" pois existem ${target.ordersCount} pedido(s) ou registros financeiros vinculados. Desative ou solicite anonimização para preservar o histórico.`
      );
    }

    writeCustomers(list.filter((c) => c.id !== id));
  },

  // --- Endereços ---
  saveAddresses(
    customerId: string,
    addresses: CustomerAddress[],
    actor = 'Administrador'
  ): Customer {
    const list = readCustomers();
    const target = list.find((c) => c.id === customerId);
    if (!target) throw new Error('Cliente não encontrado.');

    const updated: Customer = {
      ...target,
      addresses: normalizeAddresses(addresses),
      activities: appendActivity(target, 'Endereços atualizados', actor),
    };
    writeCustomers(list.map((c) => (c.id === customerId ? updated : c)));
    return updated;
  },

  // --- Etiquetas ---
  getTags(): CustomerTag[] {
    return readTags();
  },

  createTag(input: { name: string; color: TagColorKey; description?: string }): CustomerTag {
    const tags = readTags();
    const cleanName = input.name.trim();
    if (!cleanName) throw new Error('Informe o nome da etiqueta.');
    if (tags.some((t) => t.name.toLowerCase() === cleanName.toLowerCase())) {
      throw new Error(`Já existe uma etiqueta chamada "${cleanName}".`);
    }

    const created: CustomerTag = {
      id: `tag-${Date.now()}`,
      name: cleanName,
      color: input.color,
      description: input.description?.trim(),
    };
    writeTags([...tags, created]);
    return created;
  },

  updateTag(
    id: string,
    input: { name: string; color: TagColorKey; description?: string }
  ): CustomerTag {
    const tags = readTags();
    const existing = tags.find((t) => t.id === id);
    if (!existing) throw new Error('Etiqueta não encontrada.');
    const cleanName = input.name.trim();
    if (!cleanName) throw new Error('Informe o nome da etiqueta.');

    const updated: CustomerTag = {
      ...existing,
      name: cleanName,
      color: input.color,
      description: input.description?.trim(),
    };
    writeTags(tags.map((t) => (t.id === id ? updated : t)));
    return updated;
  },

  deleteTag(id: string): void {
    const tags = readTags();
    writeTags(tags.filter((t) => t.id !== id));
    const list = readCustomers().map((c) => ({
      ...c,
      tagIds: c.tagIds.filter((tid) => tid !== id),
    }));
    writeCustomers(list);
  },

  toggleCustomerTag(customerId: string, tagId: string, actor = 'Administrador'): Customer {
    const list = readCustomers();
    const target = list.find((c) => c.id === customerId);
    if (!target) throw new Error('Cliente não encontrado.');

    const hasTag = target.tagIds.includes(tagId);
    const nextTags = hasTag
      ? target.tagIds.filter((id) => id !== tagId)
      : [...target.tagIds, tagId];

    const tagObj = readTags().find((t) => t.id === tagId);
    const updated: Customer = {
      ...target,
      tagIds: nextTags,
      activities: appendActivity(
        target,
        hasTag
          ? `Etiqueta "${tagObj?.name ?? tagId}" removida`
          : `Etiqueta "${tagObj?.name ?? tagId}" adicionada`,
        actor
      ),
    };
    writeCustomers(list.map((c) => (c.id === customerId ? updated : c)));
    return updated;
  },

  // --- Atendimentos & Observações ---
  addSupportLog(
    customerId: string,
    input: {
      channel: ContactPreference | 'Presencial';
      subject: string;
      notes: string;
      agentName: string;
    }
  ): Customer {
    const list = readCustomers();
    const target = list.find((c) => c.id === customerId);
    if (!target) throw new Error('Cliente não encontrado.');
    if (!input.subject.trim() || !input.notes.trim()) {
      throw new Error('Preencha assunto e detalhes do atendimento.');
    }

    const log: CustomerSupportLog = {
      id: `slog-${Date.now()}`,
      channel: input.channel,
      subject: input.subject.trim(),
      notes: input.notes.trim(),
      agentName: input.agentName.trim() || 'Atendimento',
      createdAt: new Date().toISOString().slice(0, 19),
    };

    const updated: Customer = {
      ...target,
      supportLogs: [log, ...target.supportLogs],
      activities: appendActivity(
        target,
        `Atendimento registrado (${input.channel}): ${input.subject.trim()}`,
        log.agentName
      ),
    };
    writeCustomers(list.map((c) => (c.id === customerId ? updated : c)));
    return updated;
  },

  updateInternalNotes(customerId: string, notes: string): Customer {
    const list = readCustomers();
    const target = list.find((c) => c.id === customerId);
    if (!target) throw new Error('Cliente não encontrado.');

    const updated: Customer = {
      ...target,
      internalNotes: notes.trim(),
      activities: appendActivity(target, 'Observações internas atualizadas', 'Administrador'),
    };
    writeCustomers(list.map((c) => (c.id === customerId ? updated : c)));
    return updated;
  },

  // --- Privacidade e LGPD (preparação) ---
  updatePrivacy(
    customerId: string,
    input: { marketingOptIn?: boolean; preferredChannel?: ContactPreference }
  ): Customer {
    const list = readCustomers();
    const target = list.find((c) => c.id === customerId);
    if (!target) throw new Error('Cliente não encontrado.');

    const updated: Customer = {
      ...target,
      contactPreference: input.preferredChannel ?? target.contactPreference,
      privacy: {
        ...target.privacy,
        marketingOptIn:
          input.marketingOptIn !== undefined
            ? input.marketingOptIn
            : target.privacy.marketingOptIn,
        preferredChannel:
          input.preferredChannel ?? target.privacy.preferredChannel,
      },
      activities: appendActivity(
        target,
        'Preferências de comunicação e privacidade atualizadas',
        'Cliente / Admin'
      ),
    };
    writeCustomers(list.map((c) => (c.id === customerId ? updated : c)));
    return updated;
  },

  requestUpdateOrAnonymization(
    customerId: string,
    kind: 'update' | 'anonymization'
  ): Customer {
    const list = readCustomers();
    const target = list.find((c) => c.id === customerId);
    if (!target) throw new Error('Cliente não encontrado.');

    const stamp = new Date().toISOString().slice(0, 19);
    const updated: Customer = {
      ...target,
      privacy: {
        ...target.privacy,
        updateRequestedAt:
          kind === 'update' ? stamp : target.privacy.updateRequestedAt,
        anonymizationRequestedAt:
          kind === 'anonymization' ? stamp : target.privacy.anonymizationRequestedAt,
      },
      activities: appendActivity(
        target,
        kind === 'update'
          ? 'Solicitação de atualização cadastral registrada'
          : 'Solicitação de exclusão/anonimização (LGPD) registrada',
        'Privacidade / LGPD'
      ),
    };
    writeCustomers(list.map((c) => (c.id === customerId ? updated : c)));
    return updated;
  },

  syncCustomerFromOrders(customerId: string, customerOrders: Order[]): Customer | undefined {
    const list = readCustomers();
    const target = list.find((c) => c.id === customerId);
    if (!target) return undefined;

    const sorted = [...customerOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const validOrders = sorted.filter((o) => o.orderStatus !== 'Cancelado');
    const ordersCount = validOrders.length;
    const totalSpent = Number(
      validOrders.reduce((acc, o) => acc + o.total, 0).toFixed(2)
    );
    const lastPurchaseDate = validOrders[0]?.createdAt;

    const demoOrders: CustomerDemoOrderRecord[] = sorted.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      date: o.createdAt,
      total: o.total,
      status: o.orderStatus,
      paymentMethod: o.paymentMethod,
    }));

    const demoFinancials: CustomerDemoFinancialRecord[] = validOrders.map((o) => ({
      id: `fin-${o.id}`,
      description: `Pedido ${o.orderNumber} (${o.itemsCount} ${o.itemsCount === 1 ? 'item' : 'itens'})`,
      dueDate: o.createdAt.slice(0, 10),
      amount: o.total,
      status: o.paymentStatus === 'Aprovado' ? 'Pago' : 'Pendente',
      method: o.paymentMethod,
    }));

    const updated: Customer = {
      ...target,
      ordersCount,
      totalSpent,
      lastPurchaseDate,
      demoOrders,
      demoFinancials,
    };

    writeCustomers(list.map((c) => (c.id === customerId ? updated : c)));
    return updated;
  },
};
