import { DEMO_SUPPLIERS } from '../data/suppliersSeed';
import type { Product } from '../types';
import type { StockMovement } from '../types/inventory';
import type {
  Supplier,
  SupplierInternalNote,
  SupplierRating,
  SupplierUpsertPayload,
} from '../types/supplier';
import { productRepository } from './productRepository';
import { inventoryRepository } from './inventoryRepository';

const STORAGE_KEY = 'meular_moveis_suppliers_v1';

function readStorage(): Supplier[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_SUPPLIERS));
      return [...DEMO_SUPPLIERS];
    }
    const parsed = JSON.parse(raw) as Supplier[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEMO_SUPPLIERS];
  } catch {
    return [...DEMO_SUPPLIERS];
  }
}

function writeStorage(list: Supplier[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeDigits(val: string): string {
  return val.replace(/\D/g, '');
}

/**
 * Repositório centralizado para gestão de fornecedores.
 * Preparado para conexão futura com endpoints REST Laravel.
 */
export const supplierRepository = {
  getAll(): Supplier[] {
    return [...readStorage()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  getActive(): Supplier[] {
    return this.getAll().filter((s) => s.status === 'active');
  },

  getById(id: string): Supplier | undefined {
    return readStorage().find((s) => s.id === id);
  },

  getLinkedProducts(supplierId: string): Product[] {
    return productRepository
      .getAll()
      .filter(
        (p) =>
          p.primarySupplierId === supplierId ||
          (p.supplierIds ?? []).includes(supplierId)
      );
  },

  getLinkedMovements(supplierId: string): StockMovement[] {
    const supplier = this.getById(supplierId);
    const movements = inventoryRepository.getMovements();
    return movements.filter(
      (m) =>
        m.type === 'entry' &&
        (m.supplierId === supplierId ||
          (supplier &&
            m.supplier &&
            (m.supplier.toLowerCase() === supplier.tradeName.toLowerCase() ||
              m.supplier.toLowerCase() === supplier.companyName.toLowerCase())))
    );
  },

  create(payload: SupplierUpsertPayload): Supplier {
    const list = readStorage();
    const cnpjDigits = normalizeDigits(payload.cnpj);

    if (
      cnpjDigits &&
      list.some((s) => normalizeDigits(s.cnpj) === cnpjDigits)
    ) {
      throw new Error(`Já existe um fornecedor cadastrado com o CNPJ ${payload.cnpj}.`);
    }

    const created: Supplier = {
      id: `sup-${Date.now()}`,
      ...payload,
      companyName: payload.companyName.trim(),
      tradeName: payload.tradeName.trim() || payload.companyName.trim(),
      cnpj: payload.cnpj.trim(),
      stateRegistration: payload.stateRegistration.trim(),
      segment: payload.segment.trim(),
      contactName: payload.contactName.trim(),
      phone: payload.phone.trim(),
      whatsapp: payload.whatsapp.trim(),
      email: payload.email.trim(),
      website: payload.website.trim(),
      address: payload.address.trim(),
      zipCode: payload.zipCode.trim(),
      city: payload.city.trim(),
      state: payload.state.trim().toUpperCase(),
      paymentConditions: payload.paymentConditions.trim(),
      paymentTerm: payload.paymentTerm.trim(),
      commercialNotes: payload.commercialNotes.trim(),
      rating: {
        quality: 5,
        deadlines: 5,
        service: 5,
        commercialTerms: 5,
      },
      internalNotes: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };

    writeStorage([created, ...list]);
    return created;
  },

  update(id: string, payload: SupplierUpsertPayload): Supplier {
    const list = readStorage();
    const existing = list.find((s) => s.id === id);
    if (!existing) throw new Error('Fornecedor não encontrado.');

    const cnpjDigits = normalizeDigits(payload.cnpj);
    if (
      cnpjDigits &&
      list.some((s) => s.id !== id && normalizeDigits(s.cnpj) === cnpjDigits)
    ) {
      throw new Error(`Já existe outro fornecedor usando o CNPJ ${payload.cnpj}.`);
    }

    const updated: Supplier = {
      ...existing,
      ...payload,
      companyName: payload.companyName.trim(),
      tradeName: payload.tradeName.trim() || payload.companyName.trim(),
      cnpj: payload.cnpj.trim(),
      stateRegistration: payload.stateRegistration.trim(),
      segment: payload.segment.trim(),
      contactName: payload.contactName.trim(),
      phone: payload.phone.trim(),
      whatsapp: payload.whatsapp.trim(),
      email: payload.email.trim(),
      website: payload.website.trim(),
      address: payload.address.trim(),
      zipCode: payload.zipCode.trim(),
      city: payload.city.trim(),
      state: payload.state.trim().toUpperCase(),
      paymentConditions: payload.paymentConditions.trim(),
      paymentTerm: payload.paymentTerm.trim(),
      commercialNotes: payload.commercialNotes.trim(),
    };

    writeStorage(list.map((s) => (s.id === id ? updated : s)));
    return updated;
  },

  toggleStatus(id: string): Supplier {
    const list = readStorage();
    const target = list.find((s) => s.id === id);
    if (!target) throw new Error('Fornecedor não encontrado.');

    const updated: Supplier = {
      ...target,
      status: target.status === 'active' ? 'inactive' : 'active',
    };
    writeStorage(list.map((s) => (s.id === id ? updated : s)));
    return updated;
  },

  updateRating(id: string, rating: SupplierRating): Supplier {
    const list = readStorage();
    const target = list.find((s) => s.id === id);
    if (!target) throw new Error('Fornecedor não encontrado.');

    const updated: Supplier = { ...target, rating };
    writeStorage(list.map((s) => (s.id === id ? updated : s)));
    return updated;
  },

  addInternalNote(
    id: string,
    input: { author: string; type: 'comentario' | 'ocorrencia'; text: string }
  ): Supplier {
    const list = readStorage();
    const target = list.find((s) => s.id === id);
    if (!target) throw new Error('Fornecedor não encontrado.');
    if (!input.text.trim()) throw new Error('Escreva um comentário ou ocorrência.');

    const newNote: SupplierInternalNote = {
      id: `note-${Date.now()}`,
      author: input.author.trim() || 'Administrador',
      type: input.type,
      text: input.text.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const updated: Supplier = {
      ...target,
      internalNotes: [newNote, ...target.internalNotes],
    };
    writeStorage(list.map((s) => (s.id === id ? updated : s)));
    return updated;
  },

  removeInternalNote(id: string, noteId: string): Supplier {
    const list = readStorage();
    const target = list.find((s) => s.id === id);
    if (!target) throw new Error('Fornecedor não encontrado.');

    const updated: Supplier = {
      ...target,
      internalNotes: target.internalNotes.filter((n) => n.id !== noteId),
    };
    writeStorage(list.map((s) => (s.id === id ? updated : s)));
    return updated;
  },

  remove(id: string): void {
    const linkedProducts = this.getLinkedProducts(id);
    const linkedMovements = this.getLinkedMovements(id);

    if (linkedProducts.length > 0 || linkedMovements.length > 0) {
      throw new Error(
        `Não é possível excluir este fornecedor pois há ${linkedProducts.length} produto(s) e ${linkedMovements.length} entrada(s) de estoque vinculados. Desative o fornecedor para preservar o histórico.`
      );
    }

    const list = readStorage();
    writeStorage(list.filter((s) => s.id !== id));
  },
};
