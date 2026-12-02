import { DEMO_STOCK_MOVEMENTS } from '../data/inventorySeed';
import type { Product } from '../types';
import type {
  InventorySummary,
  StockAdjustmentInput,
  StockEntryInput,
  StockExitInput,
  StockMovement,
  StockStatusLevel,
} from '../types/inventory';
import { productRepository } from './productRepository';

const MOVEMENTS_STORAGE_KEY = 'meular_moveis_stock_movements_v1';

function readMovements(): StockMovement[] {
  try {
    const raw = localStorage.getItem(MOVEMENTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        MOVEMENTS_STORAGE_KEY,
        JSON.stringify(DEMO_STOCK_MOVEMENTS)
      );
      return [...DEMO_STOCK_MOVEMENTS];
    }
    const parsed = JSON.parse(raw) as StockMovement[];
    return Array.isArray(parsed) ? parsed : [...DEMO_STOCK_MOVEMENTS];
  } catch {
    return [...DEMO_STOCK_MOVEMENTS];
  }
}

function writeMovements(list: StockMovement[]): void {
  try {
    localStorage.setItem(MOVEMENTS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function getStockStatusLevel(product: Product): StockStatusLevel {
  if (product.stockQuantity <= 0 || product.status === 'out_of_stock') {
    return 'out_of_stock';
  }
  if (product.stockQuantity <= product.minStock) {
    return 'low';
  }
  const nearThreshold = Math.max(product.minStock + 2, Math.ceil(product.minStock * 1.3));
  if (product.stockQuantity <= nearThreshold) {
    return 'near_min';
  }
  return 'normal';
}

function resolveTargetStock(product: Product, variationId?: string): {
  currentStock: number;
  variationLabel?: string;
} {
  if (product.variations.length > 0) {
    if (!variationId) {
      throw new Error(
        `O produto "${product.name}" possui variações. Selecione a variação correspondente.`
      );
    }
    const variation = product.variations.find((v) => v.id === variationId);
    if (!variation) {
      throw new Error('Variação selecionada não encontrada.');
    }
    return {
      currentStock: variation.stock,
      variationLabel: `${variation.type}: ${variation.name} (${variation.sku})`,
    };
  }

  return { currentStock: product.stockQuantity };
}

function toIsoDateTime(dateInput: string): string {
  if (dateInput.includes('T')) return dateInput.slice(0, 19);
  const nowTime = new Date().toTimeString().slice(0, 8);
  return `${dateInput}T${nowTime}`;
}

/**
 * Repositório centralizado para controle de estoque e histórico imutável de movimentações.
 * Garante que todas as alterações de quantidade sejam atômicas, idempotentes e rastreáveis.
 * Preparado para conexão futura com endpoints REST Laravel.
 */
export const inventoryRepository = {
  getMovements(): StockMovement[] {
    return [...readMovements()].sort((a, b) =>
      b.dateTime.localeCompare(a.dateTime)
    );
  },

  getLastMovementByProduct(): Record<string, StockMovement> {
    const sorted = this.getMovements();
    const map: Record<string, StockMovement> = {};
    for (const mov of sorted) {
      if (!map[mov.productId]) {
        map[mov.productId] = mov;
      }
    }
    return map;
  },

  getSummary(): InventorySummary {
    const products = productRepository.getAll();
    const movements = readMovements();

    let totalUnits = 0;
    let lowStockCount = 0;
    let nearMinCount = 0;
    let outOfStockCount = 0;
    let normalStockCount = 0;

    for (const p of products) {
      totalUnits += p.stockQuantity;
      const level = getStockStatusLevel(p);
      if (level === 'out_of_stock') outOfStockCount += 1;
      else if (level === 'low') lowStockCount += 1;
      else if (level === 'near_min') nearMinCount += 1;
      else normalStockCount += 1;
    }

    return {
      totalProducts: products.length,
      totalUnits,
      lowStockCount,
      nearMinCount,
      outOfStockCount,
      normalStockCount,
      totalMovements: movements.length,
    };
  },

  registerEntry(input: StockEntryInput): StockMovement {
    if (input.quantity <= 0 || Number.isNaN(input.quantity)) {
      throw new Error('A quantidade recebida deve ser maior que zero.');
    }

    const movements = readMovements();
    if (
      input.idempotencyKey &&
      movements.some((m) => m.idempotencyKey === input.idempotencyKey)
    ) {
      throw new Error('Esta operação de entrada já foi contabilizada.');
    }

    const product = productRepository.getById(input.productId);
    if (!product) throw new Error('Produto não encontrado.');

    const { currentStock, variationLabel } = resolveTargetStock(
      product,
      input.variationId
    );
    const qty = Math.floor(input.quantity);
    const nextStock = currentStock + qty;

    productRepository.applyStockUpdate(product.id, input.variationId, nextStock);

    const unitCost =
      input.unitCost && input.unitCost > 0 ? input.unitCost : undefined;
    const totalCost =
      unitCost !== undefined ? Number((unitCost * qty).toFixed(2)) : undefined;

    const record: StockMovement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      idempotencyKey: input.idempotencyKey,
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      variationId: input.variationId,
      variationLabel,
      type: 'entry',
      quantityMoved: qty,
      previousStock: currentStock,
      newStock: nextStock,
      dateTime: toIsoDateTime(input.date || new Date().toISOString().slice(0, 10)),
      responsible: input.responsible.trim() || 'Administrador',
      supplierId: input.supplierId || undefined,
      supplier: input.supplier.trim() || undefined,
      invoiceNumber: input.invoiceNumber?.trim() || undefined,
      unitCost,
      totalCost,
      notes: input.notes?.trim() || undefined,
      immutable: true,
    };

    writeMovements([record, ...movements]);
    return record;
  },

  registerExit(input: StockExitInput): StockMovement {
    if (input.quantity <= 0 || Number.isNaN(input.quantity)) {
      throw new Error('A quantidade retirada deve ser maior que zero.');
    }

    const movements = readMovements();
    if (
      input.idempotencyKey &&
      movements.some((m) => m.idempotencyKey === input.idempotencyKey)
    ) {
      throw new Error('Esta operação de saída já foi contabilizada.');
    }

    const product = productRepository.getById(input.productId);
    if (!product) throw new Error('Produto não encontrado.');

    const { currentStock, variationLabel } = resolveTargetStock(
      product,
      input.variationId
    );
    const qty = Math.floor(input.quantity);

    if (qty > currentStock) {
      throw new Error(
        `Saída bloqueada: quantidade solicitada (${qty} un.) excede o estoque disponível (${currentStock} un.).`
      );
    }

    const nextStock = currentStock - qty;
    productRepository.applyStockUpdate(product.id, input.variationId, nextStock);

    const record: StockMovement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      idempotencyKey: input.idempotencyKey,
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      variationId: input.variationId,
      variationLabel,
      type: 'exit',
      quantityMoved: qty,
      previousStock: currentStock,
      newStock: nextStock,
      dateTime: toIsoDateTime(input.date || new Date().toISOString().slice(0, 10)),
      responsible: input.responsible.trim() || 'Administrador',
      reason: input.reason,
      notes: input.notes?.trim() || undefined,
      immutable: true,
    };

    writeMovements([record, ...movements]);
    return record;
  },

  registerAdjustment(input: StockAdjustmentInput): StockMovement {
    if (input.newQuantity < 0 || Number.isNaN(input.newQuantity)) {
      throw new Error('A nova quantidade não pode ser negativa.');
    }
    if (!input.reason.trim()) {
      throw new Error('Informe o motivo do ajuste de estoque.');
    }

    const movements = readMovements();
    if (
      input.idempotencyKey &&
      movements.some((m) => m.idempotencyKey === input.idempotencyKey)
    ) {
      throw new Error('Este ajuste já foi registrado.');
    }

    const product = productRepository.getById(input.productId);
    if (!product) throw new Error('Produto não encontrado.');

    const { currentStock, variationLabel } = resolveTargetStock(
      product,
      input.variationId
    );
    const targetQty = Math.floor(input.newQuantity);
    const diff = targetQty - currentStock;

    productRepository.applyStockUpdate(product.id, input.variationId, targetQty);

    const record: StockMovement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      idempotencyKey: input.idempotencyKey,
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      variationId: input.variationId,
      variationLabel,
      type: 'adjustment',
      quantityMoved: diff,
      previousStock: currentStock,
      newStock: targetQty,
      dateTime: toIsoDateTime(input.dateTime || new Date().toISOString().slice(0, 16)),
      responsible: input.responsible.trim() || 'Administrador',
      reason: input.reason.trim(),
      notes: input.notes?.trim() || undefined,
      immutable: true,
    };

    writeMovements([record, ...movements]);
    return record;
  },

  /**
   * Gancho idempotente preparado para futura confirmação automática no módulo de Pedidos.
   * Evita que o mesmo pedido dê baixa duplicada no estoque.
   */
  reserveStockForOrder(
    orderKey: string,
    items: { productId: string; variationId?: string; quantity: number }[]
  ): StockMovement[] {
    const movements = readMovements();
    const created: StockMovement[] = [];

    for (const item of items) {
      const idempotencyKey = `order-reserve:${orderKey}:${item.productId}:${item.variationId ?? 'base'}`;
      if (movements.some((m) => m.idempotencyKey === idempotencyKey)) {
        continue;
      }
      const product = productRepository.getById(item.productId);
      if (!product) throw new Error(`Produto ${item.productId} não encontrado.`);

      const { currentStock, variationLabel } = resolveTargetStock(
        product,
        item.variationId
      );
      if (item.quantity > currentStock) {
        throw new Error(
          `Estoque insuficiente para reservar "${product.name}" (${currentStock} disponíveis).`
        );
      }

      const nextStock = currentStock - item.quantity;
      productRepository.applyStockUpdate(product.id, item.variationId, nextStock);

      created.push({
        id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        idempotencyKey,
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        variationId: item.variationId,
        variationLabel,
        type: 'order_reservation',
        quantityMoved: item.quantity,
        previousStock: currentStock,
        newStock: nextStock,
        dateTime: new Date().toISOString().slice(0, 19),
        responsible: 'Sistema de Pedidos',
        reason: `Reserva automática Pedido ${orderKey}`,
        immutable: true,
      });
    }

    if (created.length > 0) {
      writeMovements([...created, ...readMovements()]);
    }
    return created;
  },

  checkOrderStockAvailability(
    items: { productId: string; variationId?: string; quantity: number }[]
  ): {
    ok: boolean;
    issues: {
      productId: string;
      productName: string;
      variationLabel?: string;
      requested: number;
      available: number;
    }[];
  } {
    const issues: {
      productId: string;
      productName: string;
      variationLabel?: string;
      requested: number;
      available: number;
    }[] = [];

    for (const item of items) {
      const product = productRepository.getById(item.productId);
      if (!product) {
        issues.push({
          productId: item.productId,
          productName: 'Produto não encontrado',
          requested: item.quantity,
          available: 0,
        });
        continue;
      }
      if (product.variations.length > 0 && !item.variationId) {
        issues.push({
          productId: product.id,
          productName: product.name,
          requested: item.quantity,
          available: 0,
        });
        continue;
      }
      const { currentStock, variationLabel } = resolveTargetStock(product, item.variationId);
      if (currentStock < item.quantity) {
        issues.push({
          productId: product.id,
          productName: product.name,
          variationLabel,
          requested: item.quantity,
          available: currentStock,
        });
      }
    }

    return { ok: issues.length === 0, issues };
  },

  deductStockForOrder(
    orderNumber: string,
    items: { productId: string; variationId?: string; quantity: number }[],
    actor = 'Sistema de Pedidos'
  ): StockMovement[] {
    const movements = readMovements();
    const created: StockMovement[] = [];

    for (const item of items) {
      const reserveKey = `order-reserve:${orderNumber}:${item.productId}:${item.variationId ?? 'base'}`;
      const deductKey = `order-deduct:${orderNumber}:${item.productId}:${item.variationId ?? 'base'}`;
      if (movements.some((m) => m.idempotencyKey === reserveKey || m.idempotencyKey === deductKey)) {
        continue;
      }
      const product = productRepository.getById(item.productId);
      if (!product) throw new Error(`Produto ${item.productId} não encontrado.`);

      const { currentStock, variationLabel } = resolveTargetStock(product, item.variationId);
      if (item.quantity > currentStock) {
        throw new Error(
          `Estoque insuficiente para baixar "${product.name}" (${currentStock} disponíveis).`
        );
      }

      const nextStock = currentStock - item.quantity;
      productRepository.applyStockUpdate(product.id, item.variationId, nextStock);

      created.push({
        id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        idempotencyKey: deductKey,
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        variationId: item.variationId,
        variationLabel,
        type: 'exit',
        quantityMoved: item.quantity,
        previousStock: currentStock,
        newStock: nextStock,
        dateTime: new Date().toISOString().slice(0, 19),
        responsible: actor,
        reason: `Baixa automática por venda — Pedido ${orderNumber}`,
        notes: `Referência ${orderNumber}`,
        immutable: true,
      });
    }

    if (created.length > 0) {
      writeMovements([...created, ...readMovements()]);
    }
    return created;
  },

  releaseOrderStock(
    orderNumber: string,
    items: { productId: string; variationId?: string; quantity: number }[],
    actor = 'Sistema de Pedidos',
    reason = 'Cancelamento de pedido'
  ): StockMovement[] {
    const movements = readMovements();
    const created: StockMovement[] = [];

    for (const item of items) {
      const releaseKey = `order-release:${orderNumber}:${item.productId}:${item.variationId ?? 'base'}`;
      if (movements.some((m) => m.idempotencyKey === releaseKey)) {
        continue;
      }
      const product = productRepository.getById(item.productId);
      if (!product) continue;

      const { currentStock, variationLabel } = resolveTargetStock(product, item.variationId);
      const nextStock = currentStock + item.quantity;
      productRepository.applyStockUpdate(product.id, item.variationId, nextStock);

      created.push({
        id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        idempotencyKey: releaseKey,
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        variationId: item.variationId,
        variationLabel,
        type: 'order_release',
        quantityMoved: item.quantity,
        previousStock: currentStock,
        newStock: nextStock,
        dateTime: new Date().toISOString().slice(0, 19),
        responsible: actor,
        reason: `${reason} — Pedido ${orderNumber}`,
        notes: `Liberação automática do pedido ${orderNumber}`,
        immutable: true,
      });
    }

    if (created.length > 0) {
      writeMovements([...created, ...readMovements()]);
    }
    return created;
  },

  restockReturnedItems(
    orderNumber: string,
    returnId: string,
    items: { productId: string; variationId?: string; quantity: number }[],
    actor = 'Administrador',
    reason = 'Devolução de pedido'
  ): StockMovement[] {
    const movements = readMovements();
    const created: StockMovement[] = [];

    for (const item of items) {
      const returnKey = `order-return:${orderNumber}:${returnId}:${item.productId}:${item.variationId ?? 'base'}`;
      if (movements.some((m) => m.idempotencyKey === returnKey)) {
        continue;
      }
      const product = productRepository.getById(item.productId);
      if (!product) continue;

      const { currentStock, variationLabel } = resolveTargetStock(product, item.variationId);
      const nextStock = currentStock + item.quantity;
      productRepository.applyStockUpdate(product.id, item.variationId, nextStock);

      created.push({
        id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        idempotencyKey: returnKey,
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        variationId: item.variationId,
        variationLabel,
        type: 'entry',
        quantityMoved: item.quantity,
        previousStock: currentStock,
        newStock: nextStock,
        dateTime: new Date().toISOString().slice(0, 19),
        responsible: actor,
        supplier: 'Devolução de Cliente',
        reason: `${reason} — Pedido ${orderNumber}`,
        notes: `Retorno de mercadoria (${returnId})`,
        immutable: true,
      });
    }

    if (created.length > 0) {
      writeMovements([...created, ...readMovements()]);
    }
    return created;
  },

  updateMinStock(productId: string, minStock: number): Product {
    return productRepository.updateMinStock(productId, minStock);
  },
};
