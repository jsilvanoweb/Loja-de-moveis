import { PRODUCTS } from '../data/products';
import { CATEGORIES } from '../data/categories';
import type { Category, Product, ProductStatus, ProductVariation } from '../types';
import { calculateDiscountPercent } from '../utils/formatters';

const STORAGE_KEY = 'meular_moveis_products_v1';
const CATEGORIES_STORAGE_KEY = 'meular_moveis_categories_v1';

function readCategoryLookup(): Category[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (!raw) return CATEGORIES;
    const parsed = JSON.parse(raw) as Category[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : CATEGORIES;
  } catch {
    return CATEGORIES;
  }
}

export interface ProductUpsertPayload {
  name: string;
  sku: string;
  brand: string;
  shortDescription: string;
  description: string;
  categorySlug: string;
  subcategory: string;
  costPrice: number;
  salePrice: number;
  promoPrice: number | null;
  stockQuantity: number;
  minStock: number;
  status: ProductStatus;
  featured: boolean;
  isLaunch: boolean;
  isPromotion: boolean;
  image: string;
  gallery: string[];
  material: string;
  color: string;
  heightCm: number;
  widthCm: number;
  depthCm: number;
  weightKg: number;
  recommendedEnvironments: string[];
  assemblyInfo: string;
  warranty: string;
  installments: number;
  shippingWeightKg: number;
  packageDimensions: string;
  specialDeliveryInfo: string;
  variations: ProductVariation[];
  primarySupplierId?: string;
  supplierIds?: string[];
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function readStorage(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(PRODUCTS));
      return [...PRODUCTS];
    }
    const parsed = JSON.parse(raw) as Product[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...PRODUCTS];
  } catch {
    return [...PRODUCTS];
  }
}

function writeStorage(list: Product[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignora limite de armazenamento caso imagens muito pesadas sejam inseridas
  }
}

function buildProductFromPayload(
  payload: ProductUpsertPayload,
  existing?: Product
): Product {
  const category = readCategoryLookup().find((c) => c.slug === payload.categorySlug);
  const categoryName = category?.name ?? 'Móveis';

  const effectivePromo =
    payload.isPromotion &&
    payload.promoPrice !== null &&
    payload.promoPrice > 0 &&
    payload.promoPrice < payload.salePrice
      ? payload.promoPrice
      : null;

  const price = effectivePromo ?? payload.salePrice;
  const originalPrice = payload.salePrice;
  const discountPercent = effectivePromo
    ? calculateDiscountPercent(originalPrice, effectivePromo)
    : 0;

  const normalizedVariations = payload.variations.map((v) => ({
    ...v,
    stock: Math.max(0, Number(v.stock) || 0),
  }));

  const effectiveStockQuantity =
    normalizedVariations.length > 0
      ? normalizedVariations.reduce((sum, v) => sum + v.stock, 0)
      : Math.max(0, Number(payload.stockQuantity) || 0);

  const normalizedStatus: ProductStatus =
    payload.status === 'inactive'
      ? 'inactive'
      : effectiveStockQuantity <= 0
        ? 'out_of_stock'
        : payload.status;

  const dimensions = `${payload.widthCm} cm (L) x ${payload.depthCm} cm (P) x ${payload.heightCm} cm (A)`;
  const gallery =
    payload.gallery.length > 0
      ? payload.gallery
      : payload.image
        ? [payload.image]
        : [];
  const primaryImage = payload.image || gallery[0] || '';

  const uniqueSuppliers = Array.from(
    new Set(
      [payload.primarySupplierId, ...(payload.supplierIds ?? [])].filter(
        (id): id is string => Boolean(id)
      )
    )
  );

  return {
    id: existing?.id ?? `prod-${Date.now()}`,
    sku: payload.sku.trim(),
    slug: existing?.slug ?? `${slugify(payload.name)}-${Date.now().toString(36).slice(-4)}`,
    name: payload.name.trim(),
    brand: payload.brand.trim() || 'MeuLar Móveis',
    shortDescription: payload.shortDescription.trim(),
    description: payload.description.trim() || payload.shortDescription.trim(),
    categorySlug: payload.categorySlug,
    categoryName,
    subcategory: payload.subcategory.trim(),
    costPrice: payload.costPrice,
    salePrice: payload.salePrice,
    promoPrice: effectivePromo,
    price,
    originalPrice,
    discountPercent,
    rating: existing?.rating ?? 5.0,
    reviewCount: existing?.reviewCount ?? 0,
    image: primaryImage,
    gallery: gallery.includes(primaryImage)
      ? gallery
      : primaryImage
        ? [primaryImage, ...gallery]
        : gallery,
    badge: payload.isLaunch
      ? 'Lançamento'
      : discountPercent > 0
        ? `-${discountPercent}% OFF`
        : existing?.badge,
    inStock: normalizedStatus === 'active' && effectiveStockQuantity > 0,
    stockQuantity: effectiveStockQuantity,
    minStock: payload.minStock,
    status: normalizedStatus,
    featured: payload.featured,
    isLaunch: payload.isLaunch,
    isPromotion: Boolean(effectivePromo),
    dimensions,
    heightCm: payload.heightCm,
    widthCm: payload.widthCm,
    depthCm: payload.depthCm,
    weightKg: payload.weightKg,
    material: payload.material.trim() || 'Madeira e acabamento premium',
    color: payload.color.trim() || 'Natural',
    recommendedEnvironments: payload.recommendedEnvironments,
    assemblyInfo: payload.assemblyInfo.trim() || 'Manual de montagem incluso.',
    warranty: payload.warranty.trim() || '12 meses',
    installments: payload.installments || 10,
    shippingWeightKg: payload.shippingWeightKg || payload.weightKg,
    packageDimensions: payload.packageDimensions.trim() || dimensions,
    specialDeliveryInfo: payload.specialDeliveryInfo.trim() || 'Entrega padrão.',
    variations: normalizedVariations,
    primarySupplierId: payload.primarySupplierId || undefined,
    supplierIds: uniqueSuppliers,
    createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
  };
}

/**
 * Repositório local temporário para sincronizar Painel Administrativo e Loja Pública.
 * Preparado para futura substituição direta pelos endpoints REST da API Laravel.
 */
export const productRepository = {
  getAll(): Product[] {
    return readStorage();
  },

  getPublicCatalog(): Product[] {
    return readStorage().filter((p) => p.status !== 'inactive');
  },

  getById(id: string): Product | undefined {
    return readStorage().find((p) => p.id === id);
  },

  create(payload: ProductUpsertPayload): Product {
    const list = readStorage();
    if (list.some((p) => p.sku.toLowerCase() === payload.sku.trim().toLowerCase())) {
      throw new Error(`Já existe um produto cadastrado com o SKU "${payload.sku.trim()}".`);
    }
    const created = buildProductFromPayload(payload);
    const updated = [created, ...list];
    writeStorage(updated);
    return created;
  },

  update(id: string, payload: ProductUpsertPayload): Product {
    const list = readStorage();
    const existing = list.find((p) => p.id === id);
    if (!existing) {
      throw new Error('Produto não encontrado para atualização.');
    }
    if (
      list.some(
        (p) => p.id !== id && p.sku.toLowerCase() === payload.sku.trim().toLowerCase()
      )
    ) {
      throw new Error(`Já existe outro produto usando o SKU "${payload.sku.trim()}".`);
    }
    const updatedItem = buildProductFromPayload(payload, existing);
    const next = list.map((p) => (p.id === id ? updatedItem : p));
    writeStorage(next);
    return updatedItem;
  },

  duplicate(id: string): Product {
    const list = readStorage();
    const source = list.find((p) => p.id === id);
    if (!source) {
      throw new Error('Produto original não encontrado.');
    }
    const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
    const copy: Product = {
      ...source,
      id: `prod-${Date.now()}`,
      name: `${source.name} (Cópia)`,
      sku: `${source.sku}-${suffix}`,
      slug: `${source.slug}-copia-${suffix.toLowerCase()}`,
      status: 'inactive',
      featured: false,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [copy, ...list];
    writeStorage(next);
    return copy;
  },

  remove(id: string): void {
    const list = readStorage();
    const next = list.filter((p) => p.id !== id);
    writeStorage(next);
  },

  toggleStatus(id: string): Product {
    const list = readStorage();
    const item = list.find((p) => p.id === id);
    if (!item) throw new Error('Produto não encontrado.');

    const nextStatus: ProductStatus =
      item.status === 'inactive'
        ? item.stockQuantity > 0
          ? 'active'
          : 'out_of_stock'
        : 'inactive';

    const updatedItem: Product = {
      ...item,
      status: nextStatus,
      inStock: nextStatus === 'active' && item.stockQuantity > 0,
    };
    writeStorage(list.map((p) => (p.id === id ? updatedItem : p)));
    return updatedItem;
  },

  toggleFlag(id: string, flag: 'featured' | 'isLaunch' | 'isPromotion'): Product {
    const list = readStorage();
    const item = list.find((p) => p.id === id);
    if (!item) throw new Error('Produto não encontrado.');

    let updatedItem: Product = { ...item, [flag]: !item[flag] };

    if (flag === 'isPromotion') {
      if (!updatedItem.isPromotion) {
        updatedItem = {
          ...updatedItem,
          price: updatedItem.salePrice,
          originalPrice: updatedItem.salePrice,
          discountPercent: 0,
        };
      } else if (
        updatedItem.promoPrice &&
        updatedItem.promoPrice < updatedItem.salePrice
      ) {
        updatedItem = {
          ...updatedItem,
          price: updatedItem.promoPrice,
          originalPrice: updatedItem.salePrice,
          discountPercent: calculateDiscountPercent(
            updatedItem.salePrice,
            updatedItem.promoPrice
          ),
        };
      }
    }

    writeStorage(list.map((p) => (p.id === id ? updatedItem : p)));
    return updatedItem;
  },

  reassignCategoryMetadata(oldSlug: string, newSlug: string, newName: string): void {
    const list = readStorage();
    const updated = list.map((p) =>
      p.categorySlug === oldSlug
        ? { ...p, categorySlug: newSlug, categoryName: newName }
        : p
    );
    writeStorage(updated);
  },

  renameSubcategory(categorySlug: string, oldSubName: string, newSubName: string): void {
    const list = readStorage();
    const updated = list.map((p) =>
      p.categorySlug === categorySlug &&
      p.subcategory.toLowerCase() === oldSubName.toLowerCase()
        ? { ...p, subcategory: newSubName }
        : p
    );
    writeStorage(updated);
  },

  transferCategory(fromSlug: string, toSlug: string, toName: string): number {
    const list = readStorage();
    let count = 0;
    const updated = list.map((p) => {
      if (p.categorySlug === fromSlug) {
        count += 1;
        return {
          ...p,
          categorySlug: toSlug,
          categoryName: toName,
          subcategory: '',
        };
      }
      return p;
    });
    writeStorage(updated);
    return count;
  },

  applyStockUpdate(
    productId: string,
    variationId: string | undefined,
    newTargetStock: number
  ): Product {
    const list = readStorage();
    const item = list.find((p) => p.id === productId);
    if (!item) {
      throw new Error('Produto não encontrado no catálogo.');
    }

    const clamped = Math.max(0, Math.floor(newTargetStock));
    let nextVariations = item.variations;
    let nextTotalStock = clamped;

    if (item.variations.length > 0) {
      if (!variationId) {
        throw new Error(
          'Este produto possui variações. Selecione a variação para movimentar o estoque.'
        );
      }
      const hasVar = item.variations.some((v) => v.id === variationId);
      if (!hasVar) {
        throw new Error('Variação selecionada não encontrada.');
      }
      nextVariations = item.variations.map((v) =>
        v.id === variationId ? { ...v, stock: clamped } : v
      );
      nextTotalStock = nextVariations.reduce((sum, v) => sum + v.stock, 0);
    }

    const nextStatus: ProductStatus =
      item.status === 'inactive'
        ? 'inactive'
        : nextTotalStock <= 0
          ? 'out_of_stock'
          : 'active';

    const updatedItem: Product = {
      ...item,
      variations: nextVariations,
      stockQuantity: nextTotalStock,
      status: nextStatus,
      inStock: nextStatus === 'active' && nextTotalStock > 0,
    };

    writeStorage(list.map((p) => (p.id === productId ? updatedItem : p)));
    return updatedItem;
  },

  updateMinStock(productId: string, minStock: number): Product {
    const list = readStorage();
    const item = list.find((p) => p.id === productId);
    if (!item) {
      throw new Error('Produto não encontrado.');
    }
    const updatedItem: Product = {
      ...item,
      minStock: Math.max(0, Math.floor(minStock)),
    };
    writeStorage(list.map((p) => (p.id === productId ? updatedItem : p)));
    return updatedItem;
  },
};
