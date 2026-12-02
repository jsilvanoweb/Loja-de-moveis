import { CATEGORIES } from '../data/categories';
import type { Category, Subcategory } from '../types';
import { productRepository } from './productRepository';

const STORAGE_KEY = 'meular_moveis_categories_v1';

export interface CategoryUpsertPayload {
  name: string;
  slug: string;
  description: string;
  image: string;
  iconName: string;
  displayOrder: number;
  active: boolean;
  featuredOnHome: boolean;
}

export interface SubcategoryUpsertPayload {
  name: string;
  slug?: string;
  description?: string;
  active: boolean;
}

export function slugifyText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function syncSubcategoryStrings(cat: Category): Category {
  const items = cat.subcategoryItems ?? [];
  return {
    ...cat,
    subcategoryItems: items,
    subcategories: items.filter((s) => s.active).map((s) => s.name),
  };
}

function readStorage(): Category[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(CATEGORIES));
      return [...CATEGORIES];
    }
    const parsed = JSON.parse(raw) as Category[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...CATEGORIES];
    }
    return parsed.map(syncSubcategoryStrings);
  } catch {
    return [...CATEGORIES];
  }
}

function writeStorage(list: Category[]): void {
  const normalized = [...list]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((cat, idx) =>
      syncSubcategoryStrings({
        ...cat,
        displayOrder: idx + 1,
      })
    );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }
}

function attachCounts(categories: Category[], publicOnly: boolean): Category[] {
  const products = publicOnly
    ? productRepository.getPublicCatalog()
    : productRepository.getAll();

  return categories
    .map((cat) => {
      const count = products.filter((p) => p.categorySlug === cat.slug).length;
      return {
        ...cat,
        productCount: count,
      };
    })
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

/**
 * Repositório local de Categorias e Subcategorias sincronizado com Produtos e Home.
 * Preparado para futura substituição por endpoints REST Laravel.
 */
export const categoryRepository = {
  getAll(): Category[] {
    return attachCounts(readStorage(), false);
  },

  getPublicCategories(): Category[] {
    const activeOnly = readStorage().filter((c) => c.active);
    return attachCounts(activeOnly, true);
  },

  getById(id: string): Category | undefined {
    return this.getAll().find((c) => c.id === id);
  },

  getBySlug(slug: string): Category | undefined {
    return this.getAll().find((c) => c.slug === slug);
  },

  getLinkedProductsCount(categorySlug: string): number {
    return productRepository
      .getAll()
      .filter((p) => p.categorySlug === categorySlug).length;
  },

  create(payload: CategoryUpsertPayload): Category {
    const list = readStorage();
    const cleanName = payload.name.trim();
    const cleanSlug = slugifyText(payload.slug || cleanName);

    if (!cleanName) {
      throw new Error('Informe o nome da categoria.');
    }
    if (!cleanSlug) {
      throw new Error('Informe um slug válido para a categoria.');
    }
    if (list.some((c) => c.slug.toLowerCase() === cleanSlug)) {
      throw new Error(`Já existe uma categoria utilizando o slug "${cleanSlug}".`);
    }

    const desiredOrder = Math.max(1, Math.min(payload.displayOrder || list.length + 1, list.length + 1));

    const created: Category = {
      id: `cat-${Date.now()}`,
      name: cleanName,
      slug: cleanSlug,
      description: payload.description.trim(),
      image: payload.image.trim(),
      iconName: payload.iconName || 'LayoutGrid',
      displayOrder: desiredOrder,
      active: payload.active,
      featuredOnHome: payload.featuredOnHome,
      productCount: 0,
      subcategories: [],
      subcategoryItems: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const next = [...list];
    next.splice(desiredOrder - 1, 0, created);
    const reindexed = next.map((c, idx) => ({ ...c, displayOrder: idx + 1 }));
    writeStorage(reindexed);
    return created;
  },

  update(id: string, payload: CategoryUpsertPayload): Category {
    const list = readStorage();
    const existing = list.find((c) => c.id === id);
    if (!existing) {
      throw new Error('Categoria não encontrada.');
    }

    const cleanName = payload.name.trim();
    const cleanSlug = slugifyText(payload.slug || cleanName);

    if (!cleanName) throw new Error('Informe o nome da categoria.');
    if (!cleanSlug) throw new Error('Informe um slug válido.');

    if (list.some((c) => c.id !== id && c.slug.toLowerCase() === cleanSlug)) {
      throw new Error(`Já existe outra categoria usando o slug "${cleanSlug}".`);
    }

    const updated: Category = {
      ...existing,
      name: cleanName,
      slug: cleanSlug,
      description: payload.description.trim(),
      image: payload.image.trim(),
      iconName: payload.iconName || existing.iconName,
      active: payload.active,
      featuredOnHome: payload.featuredOnHome,
      displayOrder: Math.max(1, payload.displayOrder || existing.displayOrder),
    };

    // Mantém todos os produtos vinculados associados mesmo se nome ou slug mudarem
    if (existing.slug !== cleanSlug || existing.name !== cleanName) {
      productRepository.reassignCategoryMetadata(existing.slug, cleanSlug, cleanName);
    }

    const withoutCurrent = list.filter((c) => c.id !== id);
    const insertAt = Math.min(Math.max(0, updated.displayOrder - 1), withoutCurrent.length);
    withoutCurrent.splice(insertAt, 0, updated);
    const reindexed = withoutCurrent.map((c, idx) => ({ ...c, displayOrder: idx + 1 }));
    writeStorage(reindexed);

    return this.getById(id) ?? updated;
  },

  toggleActive(id: string): Category {
    const list = readStorage();
    const target = list.find((c) => c.id === id);
    if (!target) throw new Error('Categoria não encontrada.');

    const updated = { ...target, active: !target.active };
    writeStorage(list.map((c) => (c.id === id ? updated : c)));
    return updated;
  },

  toggleFeatured(id: string): Category {
    const list = readStorage();
    const target = list.find((c) => c.id === id);
    if (!target) throw new Error('Categoria não encontrada.');

    const updated = { ...target, featuredOnHome: !target.featuredOnHome };
    writeStorage(list.map((c) => (c.id === id ? updated : c)));
    return updated;
  },

  moveOrder(id: string, direction: 'up' | 'down'): Category[] {
    const sorted = [...readStorage()].sort((a, b) => a.displayOrder - b.displayOrder);
    const index = sorted.findIndex((c) => c.id === id);
    if (index === -1) return sorted;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return sorted;

    const copy = [...sorted];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);

    const reindexed = copy.map((c, idx) => ({ ...c, displayOrder: idx + 1 }));
    writeStorage(reindexed);
    return attachCounts(reindexed, false);
  },

  deleteCategory(id: string, transferToCategoryId?: string): void {
    const list = readStorage();
    const source = list.find((c) => c.id === id);
    if (!source) {
      throw new Error('Categoria não encontrada.');
    }

    const linkedCount = this.getLinkedProductsCount(source.slug);

    if (linkedCount > 0) {
      if (!transferToCategoryId) {
        throw new Error(
          `Esta categoria possui ${linkedCount} produto(s) vinculado(s). Transfira os produtos para outra categoria antes de excluir.`
        );
      }

      const target = list.find((c) => c.id === transferToCategoryId);
      if (!target || target.id === source.id) {
        throw new Error('Selecione uma categoria de destino válida para transferir os produtos.');
      }

      productRepository.transferCategory(source.slug, target.slug, target.name);
    }

    const remaining = list
      .filter((c) => c.id !== id)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((c, idx) => ({ ...c, displayOrder: idx + 1 }));

    writeStorage(remaining);
  },

  // --- Subcategorias ---
  addSubcategory(categoryId: string, payload: SubcategoryUpsertPayload): Category {
    const list = readStorage();
    const cat = list.find((c) => c.id === categoryId);
    if (!cat) throw new Error('Categoria principal não encontrada.');

    const cleanName = payload.name.trim();
    const cleanSlug = slugifyText(payload.slug || cleanName);
    if (!cleanName) throw new Error('Informe o nome da subcategoria.');

    const existingItems = cat.subcategoryItems ?? [];
    if (
      existingItems.some(
        (s) =>
          s.slug.toLowerCase() === cleanSlug ||
          s.name.toLowerCase() === cleanName.toLowerCase()
      )
    ) {
      throw new Error(`A subcategoria "${cleanName}" já existe nesta categoria.`);
    }

    const newSub: Subcategory = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: cleanName,
      slug: cleanSlug,
      description: payload.description?.trim(),
      active: payload.active,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const updatedCat = syncSubcategoryStrings({
      ...cat,
      subcategoryItems: [...existingItems, newSub],
    });

    writeStorage(list.map((c) => (c.id === categoryId ? updatedCat : c)));
    return updatedCat;
  },

  updateSubcategory(
    categoryId: string,
    subId: string,
    payload: SubcategoryUpsertPayload
  ): Category {
    const list = readStorage();
    const cat = list.find((c) => c.id === categoryId);
    if (!cat) throw new Error('Categoria principal não encontrada.');

    const existingItems = cat.subcategoryItems ?? [];
    const targetSub = existingItems.find((s) => s.id === subId);
    if (!targetSub) throw new Error('Subcategoria não encontrada.');

    const cleanName = payload.name.trim();
    const cleanSlug = slugifyText(payload.slug || cleanName);
    if (!cleanName) throw new Error('Informe o nome da subcategoria.');

    if (
      existingItems.some(
        (s) =>
          s.id !== subId &&
          (s.slug.toLowerCase() === cleanSlug ||
            s.name.toLowerCase() === cleanName.toLowerCase())
      )
    ) {
      throw new Error(`Já existe outra subcategoria "${cleanName}" nesta categoria.`);
    }

    if (targetSub.name !== cleanName) {
      productRepository.renameSubcategory(cat.slug, targetSub.name, cleanName);
    }

    const updatedItems = existingItems.map((s) =>
      s.id === subId
        ? {
            ...s,
            name: cleanName,
            slug: cleanSlug,
            description: payload.description?.trim(),
            active: payload.active,
          }
        : s
    );

    const updatedCat = syncSubcategoryStrings({
      ...cat,
      subcategoryItems: updatedItems,
    });

    writeStorage(list.map((c) => (c.id === categoryId ? updatedCat : c)));
    return updatedCat;
  },

  toggleSubcategoryActive(categoryId: string, subId: string): Category {
    const list = readStorage();
    const cat = list.find((c) => c.id === categoryId);
    if (!cat) throw new Error('Categoria principal não encontrada.');

    const updatedItems = (cat.subcategoryItems ?? []).map((s) =>
      s.id === subId ? { ...s, active: !s.active } : s
    );

    const updatedCat = syncSubcategoryStrings({
      ...cat,
      subcategoryItems: updatedItems,
    });

    writeStorage(list.map((c) => (c.id === categoryId ? updatedCat : c)));
    return updatedCat;
  },

  deleteSubcategory(categoryId: string, subId: string): Category {
    const list = readStorage();
    const cat = list.find((c) => c.id === categoryId);
    if (!cat) throw new Error('Categoria principal não encontrada.');

    const targetSub = (cat.subcategoryItems ?? []).find((s) => s.id === subId);
    if (targetSub) {
      productRepository.renameSubcategory(cat.slug, targetSub.name, '');
    }

    const updatedItems = (cat.subcategoryItems ?? []).filter((s) => s.id !== subId);
    const updatedCat = syncSubcategoryStrings({
      ...cat,
      subcategoryItems: updatedItems,
    });

    writeStorage(list.map((c) => (c.id === categoryId ? updatedCat : c)));
    return updatedCat;
  },
};
