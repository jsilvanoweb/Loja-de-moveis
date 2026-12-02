export type StockMovementType =
  | 'entry'
  | 'exit'
  | 'adjustment'
  | 'order_reservation'
  | 'order_release';

export type StockExitReason =
  | 'Avaria'
  | 'Perda'
  | 'Uso interno'
  | 'Ajuste'
  | 'Outros';

export type StockStatusLevel =
  | 'normal'
  | 'near_min'
  | 'low'
  | 'out_of_stock';

export interface StockMovement {
  id: string;
  idempotencyKey?: string;
  productId: string;
  productName: string;
  productSku: string;
  variationId?: string;
  variationLabel?: string;
  type: StockMovementType;
  quantityMoved: number;
  previousStock: number;
  newStock: number;
  dateTime: string;
  responsible: string;
  supplierId?: string;
  supplier?: string;
  invoiceNumber?: string;
  unitCost?: number;
  totalCost?: number;
  reason?: string;
  notes?: string;
  immutable: true;
}

export interface InventorySummary {
  totalProducts: number;
  totalUnits: number;
  lowStockCount: number;
  nearMinCount: number;
  outOfStockCount: number;
  normalStockCount: number;
  totalMovements: number;
}

export interface StockEntryInput {
  productId: string;
  variationId?: string;
  quantity: number;
  date: string;
  supplierId?: string;
  supplier: string;
  invoiceNumber?: string;
  unitCost?: number;
  responsible: string;
  notes?: string;
  idempotencyKey?: string;
}

export interface StockExitInput {
  productId: string;
  variationId?: string;
  quantity: number;
  date: string;
  reason: StockExitReason;
  responsible: string;
  notes?: string;
  idempotencyKey?: string;
}

export interface StockAdjustmentInput {
  productId: string;
  variationId?: string;
  newQuantity: number;
  reason: string;
  responsible: string;
  dateTime: string;
  notes?: string;
  idempotencyKey?: string;
}
