import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_MODULE_CONFIG,
} from '../data/orderConfig';
import { DEMO_ORDERS } from '../data/ordersSeed';
import type {
  CreateOrderPayload,
  Order,
  OrderDashboardMetrics,
  OrderFinancialSnapshot,
  OrderItemSnapshot,
  OrderReturnItem,
  OrderReturnRecord,
  OrderStatus,
  OrderStockState,
  OrderTimelineEvent,
  PaymentMethod,
  PaymentStatus,
} from '../types/order';
import { formatCurrencyBRL } from '../utils/formatters';
import { CouponService } from './couponService';
import { customerRepository } from './customerRepository';
import { inventoryRepository } from './inventoryRepository';
import { productRepository } from './productRepository';

const STORAGE_KEY = 'meular_demo_orders_v1';

function readOrders(): Order[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_ORDERS));
      return [...DEMO_ORDERS];
    }
    const parsed = JSON.parse(raw) as Order[];
    return Array.isArray(parsed) ? parsed : [...DEMO_ORDERS];
  } catch {
    return [...DEMO_ORDERS];
  }
}

function writeOrders(list: Order[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19);
}

function buildFinancialSnapshot(params: {
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  surcharges: number;
  total: number;
  items: OrderItemSnapshot[];
  paymentMethod: PaymentMethod;
}): OrderFinancialSnapshot {
  const {
    subtotal,
    discountTotal,
    shippingFee,
    surcharges,
    total,
    items,
    paymentMethod,
  } = params;
  const estimatedCostOfGoods = Number(
    items
      .reduce((acc, item) => acc + item.unitCostSnapshot * item.quantity, 0)
      .toFixed(2)
  );
  const feeRate = ORDER_MODULE_CONFIG.estimatedFeeRates[paymentMethod] ?? 0.02;
  const estimatedPaymentFee = Number((total * feeRate).toFixed(2));
  const netRevenue = Number((total - estimatedPaymentFee).toFixed(2));
  const estimatedProfit = Number(
    (netRevenue - estimatedCostOfGoods).toFixed(2)
  );

  return {
    grossRevenue: Number(subtotal.toFixed(2)),
    discountTotal: Number(discountTotal.toFixed(2)),
    shippingCharged: Number(shippingFee.toFixed(2)),
    surcharges: Number(surcharges.toFixed(2)),
    netRevenue,
    estimatedCostOfGoods,
    estimatedPaymentFee,
    estimatedProfit,
  };
}

function nextOrderNumber(existing: Order[]): string {
  const prefix = ORDER_MODULE_CONFIG.orderNumberPrefix;
  let maxNum = 2048;
  for (const o of existing) {
    const match = o.orderNumber.match(/(\d+)$/);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `${prefix}${maxNum + 1}`;
}

export interface CreateOrderReturnInput {
  type: 'total' | 'parcial';
  reason: string;
  notes?: string;
  items: { orderItemId: string; quantity: number }[];
  restock: boolean;
  updatePaymentRefundStatus?: boolean;
}

export const orderRepository = {
  getAll(): Order[] {
    return readOrders().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getById(id: string): Order | undefined {
    return readOrders().find((o) => o.id === id);
  },

  getByCustomerId(customerId: string): Order[] {
    return readOrders()
      .filter((o) => o.customerId === customerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getMetrics(): OrderDashboardMetrics {
    const orders = readOrders();
    const todayKey = new Date().toISOString().slice(0, 10);
    const activeOrders = orders.filter((o) => o.orderStatus !== 'Cancelado');
    const totalSalesValue = Number(
      activeOrders.reduce((acc, o) => acc + o.total, 0).toFixed(2)
    );
    const averageTicket =
      activeOrders.length > 0
        ? Number((totalSalesValue / activeOrders.length).toFixed(2))
        : 0;

    const byOrigin = ORDER_MODULE_CONFIG.salesOrigins.map((origin) => {
      const matching = activeOrders.filter((o) => o.salesOrigin === origin);
      return {
        origin,
        count: matching.length,
        total: Number(matching.reduce((acc, o) => acc + o.total, 0).toFixed(2)),
      };
    });

    return {
      totalOrders: orders.length,
      todayOrders: orders.filter((o) => o.createdAt.slice(0, 10) === todayKey)
        .length,
      awaitingPayment: orders.filter(
        (o) => o.orderStatus === 'Aguardando pagamento'
      ).length,
      confirmed: orders.filter((o) => o.orderStatus === 'Confirmado').length,
      inPreparation: orders.filter(
        (o) =>
          o.orderStatus === 'Em preparação' ||
          o.orderStatus === 'Pronto para retirada'
      ).length,
      shippedOrTransit: orders.filter(
        (o) =>
          o.orderStatus === 'Enviado' || o.orderStatus === 'Em transporte'
      ).length,
      delivered: orders.filter((o) => o.orderStatus === 'Entregue').length,
      cancelled: orders.filter((o) => o.orderStatus === 'Cancelado').length,
      totalSalesValue,
      averageTicket,
      byOrigin,
    };
  },

  create(payload: CreateOrderPayload, actor = 'Administrador'): Order {
    const customer = customerRepository.getById(payload.customerId);
    if (!customer) {
      throw new Error('Selecione um cliente válido para registrar o pedido.');
    }
    if (!payload.items || payload.items.length === 0) {
      throw new Error('Adicione pelo menos um produto ao pedido.');
    }

    for (const item of payload.items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new Error('A quantidade de cada item deve ser maior que zero.');
      }
    }

    if (
      payload.deliveryType !== 'Retirada na loja' &&
      !payload.deliveryAddress
    ) {
      throw new Error(
        'Selecione ou cadastre um endereço de entrega para este pedido.'
      );
    }

    const discountAmount = Math.max(0, Number(payload.discountAmount) || 0);
    const discountPercent = Math.max(0, Number(payload.discountPercent) || 0);
    const shippingFee = Math.max(0, Number(payload.shippingFee) || 0);
    const surcharges = Math.max(0, Number(payload.surcharges) || 0);

    if (discountPercent > 100) {
      throw new Error('O desconto percentual não pode ultrapassar 100%.');
    }

    const stockInputs = payload.items.map((i) => ({
      productId: i.productId,
      variationId: i.variationId,
      quantity: i.quantity,
    }));

    if (payload.orderStatus !== 'Cancelado') {
      const check = inventoryRepository.checkOrderStockAvailability(stockInputs);
      if (!check.ok) {
        const first = check.issues[0];
        throw new Error(
          `Estoque insuficiente para "${first.productName}"${
            first.variationLabel ? ` (${first.variationLabel})` : ''
          }: solicitado ${first.requested}, disponível ${first.available}.`
        );
      }
    }

    const itemSnapshots: OrderItemSnapshot[] = payload.items.map((input, idx) => {
      const product = productRepository.getById(input.productId);
      if (!product) {
        throw new Error(`Produto não encontrado (${input.productId}).`);
      }

      const variation =
        product.variations.length > 0
          ? product.variations.find((v) => v.id === input.variationId)
          : undefined;

      if (product.variations.length > 0 && !variation) {
        throw new Error(`Selecione a variação para "${product.name}".`);
      }

      const originalUnitPrice = Number(
        (
          variation?.price ??
          (product.originalPrice > product.price
            ? product.originalPrice
            : product.price)
        ).toFixed(2)
      );
      const unitPrice = Number(
        (
          input.unitPriceOverride ??
          variation?.price ??
          product.promoPrice ??
          product.price
        ).toFixed(2)
      );
      const baseOriginal = input.originalUnitPrice ?? originalUnitPrice;
      const itemDiscountAmount = Number(
        (Math.max(0, baseOriginal - unitPrice) * input.quantity).toFixed(2)
      );
      const unitCostSnapshot = Number(
        (product.costPrice > 0 ? product.costPrice : unitPrice * 0.62).toFixed(2)
      );
      const subtotal = Number((unitPrice * input.quantity).toFixed(2));

      return {
        id: `oi-${Date.now()}-${idx + 1}`,
        productId: product.id,
        productName: product.name,
        productSku: variation?.sku || product.sku,
        productImage: variation?.image || product.image,
        categoryName: product.categoryName,
        variationId: variation?.id,
        variationLabel: variation
          ? `${variation.type}: ${variation.name}`
          : undefined,
        quantity: input.quantity,
        unitPrice,
        originalUnitPrice: baseOriginal,
        itemDiscountAmount,
        unitCostSnapshot,
        subtotal,
      };
    });

    const subtotal = Number(
      itemSnapshots.reduce((acc, item) => acc + item.subtotal, 0).toFixed(2)
    );
    const percentDiscountValue = Number(
      ((subtotal * discountPercent) / 100).toFixed(2)
    );
    const totalDiscountValue = Number(
      (discountAmount + percentDiscountValue).toFixed(2)
    );
    const rawTotal = Number(
      (subtotal - totalDiscountValue + shippingFee + surcharges).toFixed(2)
    );

    if (totalDiscountValue > subtotal + shippingFee + surcharges || rawTotal < 0) {
      throw new Error(
        'O desconto aplicado é inválido pois resulta em valor total negativo.'
      );
    }

    const existing = readOrders();
    const orderNumber = nextOrderNumber(existing);
    const stamp = nowIso();

    let stockState: OrderStockState = 'none';
    const timeline: OrderTimelineEvent[] = [];

    if (payload.orderStatus === 'Aguardando pagamento') {
      inventoryRepository.reserveStockForOrder(orderNumber, stockInputs);
      stockState = 'reserved';
      timeline.push({
        id: `tl-${Date.now()}-res`,
        title: 'Estoque reservado',
        description: `Itens reservados temporariamente aguardando confirmação de pagamento (${orderNumber}).`,
        actor: 'Sistema de Estoque',
        createdAt: stamp,
      });
    } else if (payload.orderStatus !== 'Cancelado') {
      inventoryRepository.deductStockForOrder(orderNumber, stockInputs, actor);
      stockState = 'deducted';
      timeline.push({
        id: `tl-${Date.now()}-ded`,
        title: 'Baixa de estoque realizada',
        description: `Saída de mercadoria registrada no estoque para o pedido ${orderNumber}.`,
        actor,
        createdAt: stamp,
      });
    }

    timeline.push({
      id: `tl-${Date.now()}-cr`,
      title: 'Pedido registrado manualmente',
      description: `Pedido ${orderNumber} criado via ${payload.salesOrigin} no valor de ${formatCurrencyBRL(
        rawTotal
      )}.`,
      orderStatus: payload.orderStatus,
      paymentStatus: payload.paymentStatus,
      actor,
      createdAt: stamp,
    });

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      customerId: customer.id,
      customerNameSnapshot: customer.name,
      customerEmailSnapshot: customer.email,
      customerPhoneSnapshot: customer.whatsapp || customer.phone,
      customerDocumentSnapshot: customer.document,
      deliveryType: payload.deliveryType,
      deliveryAddress: payload.deliveryAddress,
      estimatedDeliveryDate: payload.estimatedDeliveryDate?.trim() || undefined,
      deliveryNotes: payload.deliveryNotes?.trim() || undefined,
      items: itemSnapshots,
      itemsCount: itemSnapshots.reduce((acc, i) => acc + i.quantity, 0),
      subtotal,
      discountAmount,
      discountPercent,
      shippingFee,
      surcharges,
      total: rawTotal,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentStatus,
      orderStatus: payload.orderStatus,
      salesOrigin: payload.salesOrigin,
      stockState,
      internalNotes: payload.internalNotes?.trim() || '',
      returns: [],
      timeline,
      financialSummary: buildFinancialSnapshot({
        subtotal,
        discountTotal: totalDiscountValue,
        shippingFee,
        surcharges,
        total: rawTotal,
        items: itemSnapshots,
        paymentMethod: payload.paymentMethod,
      }),
      appliedCouponCode: payload.appliedCouponCode,
      appliedCampaignName: payload.appliedCampaignName,
      originalSubtotal: payload.originalSubtotal,
      freightDiscountAmount: payload.freightDiscountAmount,
      totalSaved: payload.totalSaved,
      createdAt: stamp,
    };

    const updated = [newOrder, ...existing];
    writeOrders(updated);
    customerRepository.syncCustomerFromOrders(
      customer.id,
      updated.filter((o) => o.customerId === customer.id)
    );
    return newOrder;
  },

  updateOrderStatus(
    orderId: string,
    nextStatus: OrderStatus,
    actor = 'Administrador'
  ): Order {
    const list = readOrders();
    const target = list.find((o) => o.id === orderId);
    if (!target) throw new Error('Pedido não encontrado.');
    if (target.orderStatus === nextStatus) return target;

    const allowed = ALLOWED_ORDER_TRANSITIONS[target.orderStatus] ?? [];
    if (!allowed.includes(nextStatus)) {
      throw new Error(
        `Transição inválida de "${target.orderStatus}" para "${nextStatus}".`
      );
    }
    if (nextStatus === 'Cancelado') {
      return this.cancelOrder(
        orderId,
        'Cancelamento via atualização de status',
        actor
      );
    }

    const stamp = nowIso();
    let stockState = target.stockState;
    const extraEvents: OrderTimelineEvent[] = [];

    if (target.stockState === 'reserved') {
      stockState = 'deducted';
      extraEvents.push({
        id: `tl-${Date.now()}-stk`,
        title: 'Reserva convertida em baixa definitiva',
        description: `Reserva do pedido ${target.orderNumber} confirmada sem duplicidade no estoque.`,
        actor: 'Sistema de Estoque',
        createdAt: stamp,
      });
    } else if (target.stockState === 'none') {
      inventoryRepository.deductStockForOrder(
        target.orderNumber,
        target.items.map((i) => ({
          productId: i.productId,
          variationId: i.variationId,
          quantity: i.quantity,
        })),
        actor
      );
      stockState = 'deducted';
      extraEvents.push({
        id: `tl-${Date.now()}-stk`,
        title: 'Baixa automática de estoque',
        description: `Estoque baixado ao confirmar o pedido ${target.orderNumber}.`,
        actor,
        createdAt: stamp,
      });
    }

    const statusEvent: OrderTimelineEvent = {
      id: `tl-${Date.now()}-st`,
      title: `Status alterado para ${nextStatus}`,
      description: `Situação do pedido atualizada de "${target.orderStatus}" para "${nextStatus}".`,
      orderStatus: nextStatus,
      actor,
      createdAt: stamp,
    };

    const updatedOrder: Order = {
      ...target,
      orderStatus: nextStatus,
      stockState,
      timeline: [statusEvent, ...extraEvents, ...target.timeline],
    };

    const nextList = list.map((o) => (o.id === orderId ? updatedOrder : o));
    writeOrders(nextList);
    if (nextStatus === 'Confirmado' || nextStatus === 'Entregue') {
      CouponService.confirmUsageForOrder(orderId, nextStatus);
    }
    customerRepository.syncCustomerFromOrders(
      updatedOrder.customerId,
      nextList.filter((o) => o.customerId === updatedOrder.customerId)
    );
    return updatedOrder;
  },

  updatePaymentStatus(
    orderId: string,
    nextPaymentStatus: PaymentStatus,
    actor = 'Administrador'
  ): Order {
    const list = readOrders();
    const target = list.find((o) => o.id === orderId);
    if (!target) throw new Error('Pedido não encontrado.');
    if (target.paymentStatus === nextPaymentStatus) return target;

    const event: OrderTimelineEvent = {
      id: `tl-${Date.now()}-pay`,
      title: `Pagamento: ${nextPaymentStatus}`,
      description: `Status de pagamento atualizado de "${target.paymentStatus}" para "${nextPaymentStatus}" (${target.paymentMethod}).`,
      paymentStatus: nextPaymentStatus,
      actor,
      createdAt: nowIso(),
    };

    const updatedOrder: Order = {
      ...target,
      paymentStatus: nextPaymentStatus,
      timeline: [event, ...target.timeline],
    };

    const nextList = list.map((o) => (o.id === orderId ? updatedOrder : o));
    writeOrders(nextList);
    customerRepository.syncCustomerFromOrders(
      updatedOrder.customerId,
      nextList.filter((o) => o.customerId === updatedOrder.customerId)
    );
    return updatedOrder;
  },

  updateInternalNotes(
    orderId: string,
    notes: string,
    actor = 'Administrador'
  ): Order {
    const list = readOrders();
    const target = list.find((o) => o.id === orderId);
    if (!target) throw new Error('Pedido não encontrado.');

    const updatedOrder: Order = {
      ...target,
      internalNotes: notes.trim(),
      timeline: [
        {
          id: `tl-${Date.now()}-note`,
          title: 'Observações internas atualizadas',
          description: notes.trim()
            ? 'Nota administrativa registrada no pedido.'
            : 'Observações internas limpas.',
          actor,
          createdAt: nowIso(),
        },
        ...target.timeline,
      ],
    };

    writeOrders(list.map((o) => (o.id === orderId ? updatedOrder : o)));
    return updatedOrder;
  },

  cancelOrder(
    orderId: string,
    reason: string,
    actor = 'Administrador'
  ): Order {
    const cleanReason = reason.trim();
    if (!cleanReason) {
      throw new Error('Informe o motivo do cancelamento.');
    }

    const list = readOrders();
    const target = list.find((o) => o.id === orderId);
    if (!target) throw new Error('Pedido não encontrado.');
    if (target.orderStatus === 'Cancelado') {
      throw new Error('Este pedido já está cancelado.');
    }
    if (target.orderStatus === 'Entregue') {
      throw new Error(
        'Pedidos entregues não podem ser cancelados diretamente. Registre uma devolução.'
      );
    }

    const stamp = nowIso();
    let stockState = target.stockState;
    const stockEvents: OrderTimelineEvent[] = [];

    if (target.stockState === 'reserved' || target.stockState === 'deducted') {
      inventoryRepository.releaseOrderStock(
        target.orderNumber,
        target.items.map((i) => ({
          productId: i.productId,
          variationId: i.variationId,
          quantity: i.quantity,
        })),
        actor,
        cleanReason
      );
      stockState = 'released';
      stockEvents.push({
        id: `tl-${Date.now()}-rel`,
        title: 'Estoque devolvido ao saldo disponível',
        description: `Liberação automática dos itens do pedido ${target.orderNumber}.`,
        actor: 'Sistema de Estoque',
        createdAt: stamp,
      });
    }

    const nextPaymentStatus: PaymentStatus =
      target.paymentStatus === 'Pendente' || target.paymentStatus === 'Em análise'
        ? 'Cancelado'
        : target.paymentStatus;

    const cancelEvent: OrderTimelineEvent = {
      id: `tl-${Date.now()}-can`,
      title: 'Pedido cancelado',
      description: `Motivo: ${cleanReason}.`,
      orderStatus: 'Cancelado',
      paymentStatus: nextPaymentStatus,
      actor,
      createdAt: stamp,
    };

    const updatedOrder: Order = {
      ...target,
      orderStatus: 'Cancelado',
      paymentStatus: nextPaymentStatus,
      stockState,
      cancellationReason: cleanReason,
      cancelledAt: stamp,
      timeline: [cancelEvent, ...stockEvents, ...target.timeline],
    };

    const nextList = list.map((o) => (o.id === orderId ? updatedOrder : o));
    writeOrders(nextList);
    CouponService.releaseUsageForOrder(orderId);
    customerRepository.syncCustomerFromOrders(
      updatedOrder.customerId,
      nextList.filter((o) => o.customerId === updatedOrder.customerId)
    );
    return updatedOrder;
  },

  createReturn(
    orderId: string,
    input: CreateOrderReturnInput,
    actor = 'Administrador'
  ): Order {
    const cleanReason = input.reason.trim();
    if (!cleanReason) {
      throw new Error('Informe o motivo da devolução.');
    }

    const list = readOrders();
    const target = list.find((o) => o.id === orderId);
    if (!target) throw new Error('Pedido não encontrado.');
    if (target.orderStatus !== 'Entregue') {
      throw new Error(
        'Devoluções só podem ser registradas para pedidos já entregues.'
      );
    }

    const alreadyReturnedByItem = new Map<string, number>();
    for (const ret of target.returns) {
      for (const item of ret.items) {
        alreadyReturnedByItem.set(
          item.orderItemId,
          (alreadyReturnedByItem.get(item.orderItemId) ?? 0) + item.quantity
        );
      }
    }

    const returnItems: OrderReturnItem[] = [];
    for (const req of input.items) {
      if (!Number.isInteger(req.quantity) || req.quantity <= 0) continue;
      const snap = target.items.find((i) => i.id === req.orderItemId);
      if (!snap) {
        throw new Error('Item selecionado não pertence a este pedido.');
      }
      const prevQty = alreadyReturnedByItem.get(snap.id) ?? 0;
      const remaining = snap.quantity - prevQty;
      if (req.quantity > remaining) {
        throw new Error(
          `Quantidade de devolução para "${snap.productName}" excede o saldo (${remaining}).`
        );
      }
      returnItems.push({
        orderItemId: snap.id,
        productId: snap.productId,
        variationId: snap.variationId,
        productName: snap.productName,
        quantity: req.quantity,
        unitPrice: snap.unitPrice,
      });
    }

    if (returnItems.length === 0) {
      throw new Error('Selecione ao menos 1 unidade para devolução.');
    }

    const refundAmount = Number(
      returnItems
        .reduce((acc, i) => acc + i.unitPrice * i.quantity, 0)
        .toFixed(2)
    );
    const stamp = nowIso();
    const returnId = `ret-${Date.now()}`;

    if (input.restock) {
      inventoryRepository.restockReturnedItems(
        target.orderNumber,
        returnId,
        returnItems.map((i) => ({
          productId: i.productId,
          variationId: i.variationId,
          quantity: i.quantity,
        })),
        actor,
        `Devolução (${input.type}): ${cleanReason}`
      );
    }

    const nextPaymentStatus: PaymentStatus = input.updatePaymentRefundStatus
      ? input.type === 'total'
        ? 'Reembolsado'
        : 'Parcialmente reembolsado'
      : target.paymentStatus;

    const record: OrderReturnRecord = {
      id: returnId,
      type: input.type,
      reason: cleanReason,
      notes: input.notes?.trim() || undefined,
      items: returnItems,
      refundAmount,
      restocked: input.restock,
      actor,
      createdAt: stamp,
    };

    const event: OrderTimelineEvent = {
      id: `tl-${Date.now()}-ret`,
      title: `Devolução ${input.type} registrada`,
      description: `${returnItems.reduce(
        (acc, i) => acc + i.quantity,
        0
      )} un. devolvida(s) (${formatCurrencyBRL(refundAmount)}) — ${
        input.restock ? 'com retorno ao estoque' : 'sem retorno ao estoque'
      }. Motivo: ${cleanReason}.`,
      paymentStatus: nextPaymentStatus,
      actor,
      createdAt: stamp,
    };

    const updatedOrder: Order = {
      ...target,
      paymentStatus: nextPaymentStatus,
      returns: [record, ...target.returns],
      timeline: [event, ...target.timeline],
    };

    const nextList = list.map((o) => (o.id === orderId ? updatedOrder : o));
    writeOrders(nextList);
    customerRepository.syncCustomerFromOrders(
      updatedOrder.customerId,
      nextList.filter((o) => o.customerId === updatedOrder.customerId)
    );
    return updatedOrder;
  },
};
