import type { CustomerAddress } from './customer';

export type OrderStatus =
  | 'Aguardando pagamento'
  | 'Confirmado'
  | 'Em preparação'
  | 'Pronto para retirada'
  | 'Enviado'
  | 'Em transporte'
  | 'Entregue'
  | 'Cancelado';

export type PaymentStatus =
  | 'Pendente'
  | 'Em análise'
  | 'Aprovado'
  | 'Recusado'
  | 'Cancelado'
  | 'Reembolsado'
  | 'Parcialmente reembolsado';

export type PaymentMethod =
  | 'Pix'
  | 'Cartão de crédito'
  | 'Cartão de débito'
  | 'Dinheiro'
  | 'Boleto'
  | 'Transferência bancária'
  | 'Pagamento na retirada'
  | 'Pagamento pelo WhatsApp'
  | 'Outros';

export type DeliveryType =
  | 'Entrega própria'
  | 'Transportadora'
  | 'Retirada na loja';

export type SalesOrigin =
  | 'Loja virtual'
  | 'WhatsApp'
  | 'Venda presencial'
  | 'Venda manual pelo painel'
  | 'Instagram'
  | 'Outros canais';

export type OrderStockState = 'none' | 'reserved' | 'deducted' | 'released';

export interface OrderItemSnapshot {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  productImage: string;
  categoryName: string;
  variationId?: string;
  variationLabel?: string;
  quantity: number;
  unitPrice: number;
  originalUnitPrice?: number;
  itemDiscountAmount?: number;
  unitCostSnapshot: number;
  subtotal: number;
}

export interface OrderTimelineEvent {
  id: string;
  title: string;
  description: string;
  orderStatus?: OrderStatus;
  paymentStatus?: PaymentStatus;
  actor: string;
  createdAt: string;
}

export interface OrderReturnItem {
  orderItemId: string;
  productId: string;
  variationId?: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderReturnRecord {
  id: string;
  type: 'total' | 'parcial';
  reason: string;
  notes?: string;
  items: OrderReturnItem[];
  refundAmount: number;
  restocked: boolean;
  actor: string;
  createdAt: string;
}

export interface OrderFinancialSnapshot {
  grossRevenue: number;
  discountTotal: number;
  shippingCharged: number;
  surcharges: number;
  netRevenue: number;
  estimatedCostOfGoods: number;
  estimatedPaymentFee: number;
  estimatedProfit: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerNameSnapshot: string;
  customerEmailSnapshot: string;
  customerPhoneSnapshot: string;
  customerDocumentSnapshot: string;

  deliveryType: DeliveryType;
  deliveryAddress: CustomerAddress | null;
  estimatedDeliveryDate?: string;
  deliveryNotes?: string;

  items: OrderItemSnapshot[];
  itemsCount: number;
  subtotal: number;
  discountAmount: number;
  discountPercent: number;
  shippingFee: number;
  surcharges: number;
  total: number;

  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  salesOrigin: SalesOrigin;

  stockState: OrderStockState;
  internalNotes: string;
  cancellationReason?: string;
  cancelledAt?: string;

  returns: OrderReturnRecord[];
  timeline: OrderTimelineEvent[];
  financialSummary: OrderFinancialSnapshot;
  appliedCouponCode?: string;
  appliedCampaignName?: string;
  originalSubtotal?: number;
  freightDiscountAmount?: number;
  totalSaved?: number;
  createdAt: string;
}

export interface CreateOrderItemInput {
  productId: string;
  variationId?: string;
  quantity: number;
  unitPriceOverride?: number;
  originalUnitPrice?: number;
}

export interface CreateOrderPayload {
  customerId: string;
  deliveryType: DeliveryType;
  deliveryAddress: CustomerAddress | null;
  estimatedDeliveryDate?: string;
  deliveryNotes?: string;
  items: CreateOrderItemInput[];
  discountAmount: number;
  discountPercent: number;
  shippingFee: number;
  surcharges: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  salesOrigin: SalesOrigin;
  internalNotes?: string;
  appliedCouponCode?: string;
  appliedCampaignName?: string;
  originalSubtotal?: number;
  freightDiscountAmount?: number;
  totalSaved?: number;
}

export interface OrderDashboardMetrics {
  totalOrders: number;
  todayOrders: number;
  awaitingPayment: number;
  confirmed: number;
  inPreparation: number;
  shippedOrTransit: number;
  delivered: number;
  cancelled: number;
  totalSalesValue: number;
  averageTicket: number;
  byOrigin: { origin: SalesOrigin; count: number; total: number }[];
}
