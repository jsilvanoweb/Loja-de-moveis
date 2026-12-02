import {
  ALLOWED_PAYMENT_TX_TRANSITIONS,
  GATEWAY_DISPLAY_NAMES,
  INITIAL_COMMERCIAL_PAYMENT_SETTINGS,
  INITIAL_PAYMENT_METHODS,
  PAYMENT_TX_STATUS_COLORS,
  PAYMENT_TX_STATUS_LIST,
  mapOrderPaymentMethodToCode,
  mapTxStatusToOrderPaymentStatus,
} from '../data/paymentConfig';
import { DEMO_PAYMENT_TRANSACTIONS } from '../data/paymentsSeed';
import type { Order } from '../types/order';
import type {
  CommercialPaymentSettings,
  ManualPaymentInput,
  PaymentDashboardMetrics,
  PaymentGatewayId,
  PaymentMethodConfig,
  PaymentRefundRecord,
  PaymentTimelineEvent,
  PaymentTransaction,
  PaymentTransactionStatus,
  RefundRequestInput,
  StorePaymentMethodCode,
} from '../types/payment';
import {
  InstallmentCalculator,
  formatCentsBRL,
  toCents,
} from './installmentCalculator';
import { orderRepository } from './orderRepository';

const METHODS_STORAGE_KEY = 'meular_demo_payment_methods_v1';
const SETTINGS_STORAGE_KEY = 'meular_demo_payment_settings_v1';
const TRANSACTIONS_STORAGE_KEY = 'meular_demo_payments_v1';

function readMethods(): PaymentMethodConfig[] {
  try {
    const raw = localStorage.getItem(METHODS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        METHODS_STORAGE_KEY,
        JSON.stringify(INITIAL_PAYMENT_METHODS)
      );
      return [...INITIAL_PAYMENT_METHODS];
    }
    const parsed = JSON.parse(raw) as PaymentMethodConfig[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [...INITIAL_PAYMENT_METHODS];
  } catch {
    return [...INITIAL_PAYMENT_METHODS];
  }
}

function writeMethods(list: PaymentMethodConfig[]): void {
  try {
    localStorage.setItem(METHODS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function readSettings(): CommercialPaymentSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(INITIAL_COMMERCIAL_PAYMENT_SETTINGS)
      );
      return { ...INITIAL_COMMERCIAL_PAYMENT_SETTINGS };
    }
    const parsed = JSON.parse(raw) as CommercialPaymentSettings;
    return parsed?.installmentConfig
      ? parsed
      : { ...INITIAL_COMMERCIAL_PAYMENT_SETTINGS };
  } catch {
    return { ...INITIAL_COMMERCIAL_PAYMENT_SETTINGS };
  }
}

function writeSettings(settings: CommercialPaymentSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function readTransactions(): PaymentTransaction[] {
  try {
    const raw = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        TRANSACTIONS_STORAGE_KEY,
        JSON.stringify(DEMO_PAYMENT_TRANSACTIONS)
      );
      return [...DEMO_PAYMENT_TRANSACTIONS];
    }
    const parsed = JSON.parse(raw) as PaymentTransaction[];
    return Array.isArray(parsed) ? parsed : [...DEMO_PAYMENT_TRANSACTIONS];
  } catch {
    return [...DEMO_PAYMENT_TRANSACTIONS];
  }
}

function writeTransactions(list: PaymentTransaction[]): void {
  try {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function nowIso(): string {
  return new Date().toISOString().slice(0, 19);
}

function nextTransactionCode(existing: PaymentTransaction[]): string {
  let maxNum = 2048;
  for (const tx of existing) {
    const match = tx.transactionCode.match(/(\d+)$/);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `PAY-DEMO-${maxNum + 1}`;
}

export interface MethodPricingResult {
  grossAmountCents: number;
  discountCents: number;
  surchargeCents: number;
  finalAmountCents: number;
  feeAmountCents: number;
  netAmountCents: number;
  discountWasBlockedByExistingCouponOrPromo: boolean;
}

export const PaymentService = {
  // --- Formas de Pagamento ---
  getMethods(): PaymentMethodConfig[] {
    return readMethods().sort((a, b) => a.displayOrder - b.displayOrder);
  },

  getEnabledMethodsForAmount(amountCents: number): PaymentMethodConfig[] {
    return this.getMethods().filter((m) => {
      if (!m.enabled) return false;
      if (amountCents < m.minAmountCents) return false;
      if (m.maxAmountCents !== null && amountCents > m.maxAmountCents) {
        return false;
      }
      return true;
    });
  },

  updateMethod(
    code: StorePaymentMethodCode,
    patch: Partial<Omit<PaymentMethodConfig, 'code' | 'orderPaymentMethod'>>
  ): PaymentMethodConfig[] {
    const list = readMethods();
    const next = list.map((m) => {
      if (m.code !== code) return m;
      return {
        ...m,
        ...patch,
        minAmountCents: Math.max(0, patch.minAmountCents ?? m.minAmountCents),
        maxAmountCents:
          patch.maxAmountCents !== undefined
            ? patch.maxAmountCents
            : m.maxAmountCents,
        discountPercent: Math.min(
          100,
          Math.max(0, patch.discountPercent ?? m.discountPercent)
        ),
        discountFixedCents: Math.max(
          0,
          patch.discountFixedCents ?? m.discountFixedCents
        ),
        surchargePercent: Math.min(
          100,
          Math.max(0, patch.surchargePercent ?? m.surchargePercent)
        ),
        surchargeFixedCents: Math.max(
          0,
          patch.surchargeFixedCents ?? m.surchargeFixedCents
        ),
        estimatedFeePercent: Math.min(
          50,
          Math.max(0, patch.estimatedFeePercent ?? m.estimatedFeePercent)
        ),
      };
    });
    writeMethods(next);
    return next.sort((a, b) => a.displayOrder - b.displayOrder);
  },

  // --- Configurações Gerais e Parcelamento ---
  getSettings(): CommercialPaymentSettings {
    return readSettings();
  },

  updateSettings(
    patch: Partial<CommercialPaymentSettings>
  ): CommercialPaymentSettings {
    const current = readSettings();
    const updated: CommercialPaymentSettings = {
      ...current,
      ...patch,
      installmentConfig: patch.installmentConfig
        ? {
            ...current.installmentConfig,
            ...patch.installmentConfig,
            maxInstallments: Math.max(
              1,
              Math.min(24, patch.installmentConfig.maxInstallments)
            ),
            interestFreeInstallments: Math.max(
              1,
              Math.min(
                patch.installmentConfig.maxInstallments,
                patch.installmentConfig.interestFreeInstallments
              )
            ),
            minInstallmentCents: Math.max(
              100,
              patch.installmentConfig.minInstallmentCents
            ),
            monthlyInterestRatePercent: Math.max(
              0,
              patch.installmentConfig.monthlyInterestRatePercent
            ),
            minOrderCents: Math.max(0, patch.installmentConfig.minOrderCents),
          }
        : current.installmentConfig,
    };
    writeSettings(updated);
    return updated;
  },

  calculateMethodPricing(
    grossAmountCents: number,
    method: PaymentMethodConfig,
    options?: { hasExistingCouponOrManualDiscount?: boolean }
  ): MethodPricingResult {
    const settings = readSettings();
    const safeGross = Math.max(0, Math.round(grossAmountCents));

    const blockMethodDiscount =
      Boolean(options?.hasExistingCouponOrManualDiscount) &&
      settings.preventStackedMethodDiscount;

    const rawDiscountCents = blockMethodDiscount
      ? 0
      : Math.round((safeGross * method.discountPercent) / 100) +
        method.discountFixedCents;
    const discountCents = Math.min(safeGross, Math.max(0, rawDiscountCents));

    const baseAfterDiscount = safeGross - discountCents;
    const surchargeCents = Math.max(
      0,
      Math.round((baseAfterDiscount * method.surchargePercent) / 100) +
        method.surchargeFixedCents
    );

    const finalAmountCents = Math.max(0, baseAfterDiscount + surchargeCents);
    const feeAmountCents = Math.round(
      (finalAmountCents * method.estimatedFeePercent) / 100
    );
    const netAmountCents = Math.max(0, finalAmountCents - feeAmountCents);

    return {
      grossAmountCents: safeGross,
      discountCents,
      surchargeCents,
      finalAmountCents,
      feeAmountCents,
      netAmountCents,
      discountWasBlockedByExistingCouponOrPromo:
        blockMethodDiscount &&
        (method.discountPercent > 0 || method.discountFixedCents > 0),
    };
  },

  // --- Transações ---
  getTransactions(): PaymentTransaction[] {
    return readTransactions().sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  getTransactionById(id: string): PaymentTransaction | undefined {
    return readTransactions().find((t) => t.id === id);
  },

  getTransactionsByOrderId(orderId: string): PaymentTransaction[] {
    return readTransactions()
      .filter((t) => t.orderId === orderId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getMetrics(): PaymentDashboardMetrics {
    const list = readTransactions();
    const todayKey = new Date().toISOString().slice(0, 10);
    const monthKey = new Date().toISOString().slice(0, 7);

    const isReceivedStatus = (s: PaymentTransactionStatus) =>
      s === 'Aprovado' ||
      s === 'Parcialmente reembolsado' ||
      s === 'Reembolsado';

    const receivedList = list.filter((t) => isReceivedStatus(t.status));
    const totalGrossReceivedCents = receivedList.reduce(
      (acc, t) => acc + t.paidAmountCents,
      0
    );
    const totalFeesCents = receivedList.reduce(
      (acc, t) => acc + t.feeAmountCents,
      0
    );
    const refundedCents = list.reduce(
      (acc, t) => acc + t.refundedAmountCents,
      0
    );
    const totalNetReceivedCents = list.reduce(
      (acc, t) => acc + t.effectiveReceivedCents,
      0
    );

    const todayList = receivedList.filter(
      (t) => (t.approvedAt || t.createdAt).slice(0, 10) === todayKey
    );
    const monthList = receivedList.filter(
      (t) => (t.approvedAt || t.createdAt).slice(0, 7) === monthKey
    );

    const pendingList = list.filter(
      (t) =>
        t.status === 'Aguardando pagamento' ||
        t.status === 'Pendente' ||
        t.status === 'Em processamento' ||
        t.status === 'Em análise'
    );

    const approvedList = list.filter((t) => t.status === 'Aprovado');
    const refusedList = list.filter((t) => t.status === 'Recusado');
    const cancelledList = list.filter(
      (t) => t.status === 'Cancelado' || t.status === 'Expirado'
    );
    const refundedList = list.filter(
      (t) =>
        t.status === 'Reembolsado' || t.status === 'Parcialmente reembolsado'
    );

    const methodAgg = new Map<string, { amountCents: number; count: number }>();
    for (const tx of receivedList) {
      const prev = methodAgg.get(tx.methodLabel) ?? { amountCents: 0, count: 0 };
      methodAgg.set(tx.methodLabel, {
        amountCents: prev.amountCents + tx.chargedAmountCents,
        count: prev.count + 1,
      });
    }
    const byMethod = Array.from(methodAgg.entries()).map(([method, data]) => ({
      method,
      amountReais: InstallmentCalculator.fromCents(data.amountCents),
      count: data.count,
    }));

    const byStatus = PAYMENT_TX_STATUS_LIST.map((st) => ({
      status: st,
      count: list.filter((t) => t.status === st).length,
      color: PAYMENT_TX_STATUS_COLORS[st],
    })).filter((s) => s.count > 0);

    const dayAgg = new Map<string, { bruto: number; liquido: number }>();
    const sortedAsc = [...list].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    );
    for (const tx of sortedAsc) {
      const label = new Date(tx.createdAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      });
      const prev = dayAgg.get(label) ?? { bruto: 0, liquido: 0 };
      dayAgg.set(label, {
        bruto:
          prev.bruto +
          InstallmentCalculator.fromCents(
            isReceivedStatus(tx.status) ? tx.paidAmountCents : 0
          ),
        liquido:
          prev.liquido +
          InstallmentCalculator.fromCents(tx.effectiveReceivedCents),
      });
    }
    const dailySeries = Array.from(dayAgg.entries()).map(([label, vals]) => ({
      label,
      bruto: Number(vals.bruto.toFixed(2)),
      liquido: Number(vals.liquido.toFixed(2)),
    }));

    return {
      totalReceivedCount: receivedList.length,
      totalGrossReceivedCents,
      todayReceivedCents: todayList.reduce((acc, t) => acc + t.paidAmountCents, 0),
      todayCount: todayList.length,
      monthReceivedCents: monthList.reduce((acc, t) => acc + t.paidAmountCents, 0),
      monthCount: monthList.length,
      pendingCount: pendingList.length,
      pendingCents: pendingList.reduce((acc, t) => acc + t.chargedAmountCents, 0),
      approvedCount: approvedList.length,
      approvedCents: approvedList.reduce((acc, t) => acc + t.paidAmountCents, 0),
      refusedCount: refusedList.length,
      cancelledCount: cancelledList.length,
      refundedCount: refundedList.length,
      refundedCents,
      totalFeesCents,
      totalNetReceivedCents,
      byMethod,
      byStatus,
      dailySeries,
    };
  },

  /**
   * Cria transação demonstrativa vinculada a um pedido (checkout ou painel).
   */
  createTransactionForOrder(params: {
    order: Order;
    methodCode?: StorePaymentMethodCode;
    installmentsCount?: number;
    gatewayId?: PaymentGatewayId;
    initialStatus?: PaymentTransactionStatus;
    discountCents?: number;
    surchargeCents?: number;
    chargedAmountCents?: number;
    actor?: string;
  }): PaymentTransaction {
    const existing = readTransactions();
    const methods = readMethods();
    const settings = readSettings();

    const code =
      params.methodCode ??
      mapOrderPaymentMethodToCode(params.order.paymentMethod);
    const methodCfg =
      methods.find((m) => m.code === code) ?? INITIAL_PAYMENT_METHODS[0];

    const idempotencyKey = `pay-order:${params.order.id}:${code}`;
    const already = existing.find((t) => t.idempotencyKey === idempotencyKey);
    if (already) return already;

    const grossCents = toCents(params.order.subtotal + params.order.shippingFee + params.order.surcharges);
    const discountCents = params.discountCents ?? toCents(params.order.discountAmount);
    const surchargeCents = params.surchargeCents ?? 0;
    const chargedAmountCents =
      params.chargedAmountCents ?? toCents(params.order.total);

    const installmentsCount = Math.max(1, params.installmentsCount ?? 1);
    const installmentPlan = InstallmentCalculator.calculateOption(
      chargedAmountCents,
      installmentsCount,
      settings.installmentConfig
    );

    const status: PaymentTransactionStatus =
      params.initialStatus ??
      (params.order.paymentStatus === 'Aprovado'
        ? 'Aprovado'
        : 'Aguardando pagamento');
    const isApproved = status === 'Aprovado';
    const finalChargedCents =
      methodCfg.code === 'credit_card'
        ? installmentPlan.totalCents
        : chargedAmountCents;
    const feeAmountCents = isApproved
      ? Math.round((finalChargedCents * methodCfg.estimatedFeePercent) / 100)
      : Math.round((finalChargedCents * methodCfg.estimatedFeePercent) / 100);
    const netAmountCents = Math.max(0, finalChargedCents - feeAmountCents);

    const stamp = nowIso();
    const transactionCode = nextTransactionCode(existing);
    const gatewayId = params.gatewayId ?? methodCfg.defaultGatewayId;
    const actor = params.actor ?? 'Checkout Demonstrativo';

    const pixExpire = new Date(
      Date.now() + settings.pixExpirationMinutes * 60 * 1000
    )
      .toISOString()
      .slice(0, 19);
    const boletoDue = new Date(
      Date.now() + settings.boletoDueDays * 24 * 60 * 60 * 1000
    )
      .toISOString()
      .slice(0, 10);

    const newTx: PaymentTransaction = {
      id: `trx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      transactionCode,
      idempotencyKey,
      orderId: params.order.id,
      orderNumber: params.order.orderNumber,
      customerId: params.order.customerId,
      customerNameSnapshot: params.order.customerNameSnapshot,
      customerDocumentSnapshot: params.order.customerDocumentSnapshot,
      methodCode: methodCfg.code,
      methodLabel: methodCfg.displayName,
      gatewayId,
      gatewayName: GATEWAY_DISPLAY_NAMES[gatewayId],
      environment: 'demonstracao',
      isManual: false,
      grossAmountCents: grossCents,
      discountCents,
      surchargeCents,
      chargedAmountCents: finalChargedCents,
      paidAmountCents: isApproved ? finalChargedCents : 0,
      feeAmountCents,
      netAmountCents,
      refundedAmountCents: 0,
      effectiveReceivedCents: isApproved ? netAmountCents : 0,
      installmentsCount: installmentPlan.installments,
      installmentValueCents: installmentPlan.installmentCents,
      status,
      createdAt: stamp,
      approvedAt: isApproved ? stamp : undefined,
      expiresAt:
        methodCfg.code === 'pix'
          ? pixExpire
          : methodCfg.code === 'boleto'
          ? `${boletoDue}T23:59:59`
          : undefined,
      pixDemo:
        methodCfg.code === 'pix'
          ? {
              copyPasteCode: `DEMO-PIX-MEULAR-${params.order.orderNumber.replace(
                '#',
                ''
              )}-SEM-VALIDADE-FINANCEIRA`,
              expiresAt: pixExpire,
              discountAppliedCents: discountCents,
              isDemoOnly: true,
            }
          : undefined,
      boletoDemo:
        methodCfg.code === 'boleto'
          ? {
              digitableLine:
                '00000.00000 00000.000000 00000.000000 0 00000000000000 [MODELO INVÁLIDO]',
              dueDate: boletoDue,
              bankName: 'Banco Demonstrativo (Sem validade bancária)',
              instructions: methodCfg.instructions,
              isDemoOnly: true,
            }
          : undefined,
      cardDemo:
        methodCfg.code === 'credit_card' || methodCfg.code === 'debit_card'
          ? {
              holderLabel: 'TITULAR DEMONSTRATIVO',
              maskedLast4: '0000',
              brandLabel: 'Cartão Ilustrativo (Sem coleta real)',
              isDemoOnly: true,
            }
          : undefined,
      refunds: [],
      timeline: [
        {
          id: `ptl-${Date.now()}`,
          title: `Transação ${status.toLowerCase()}`,
          description: `Cobrança demonstrativa (${methodCfg.displayName}) criada para o pedido ${params.order.orderNumber}.`,
          status,
          actor,
          createdAt: stamp,
        },
      ],
      adminNotes: `Gerado em ambiente demonstrativo (${GATEWAY_DISPLAY_NAMES[gatewayId]}).`,
    };

    writeTransactions([newTx, ...existing]);
    return newTx;
  },

  /**
   * Atualiza situação de pagamento garantindo idempotência de estoque e pedidos.
   */
  updateStatus(
    txId: string,
    nextStatus: PaymentTransactionStatus,
    options?: {
      actor?: string;
      reason?: string;
      bypassTransitionCheck?: boolean;
    }
  ): PaymentTransaction {
    const list = readTransactions();
    const target = list.find((t) => t.id === txId);
    if (!target) throw new Error('Transação de pagamento não encontrada.');
    if (target.status === nextStatus) return target;

    if (!options?.bypassTransitionCheck) {
      const allowed = ALLOWED_PAYMENT_TX_TRANSITIONS[target.status] ?? [];
      if (!allowed.includes(nextStatus)) {
        throw new Error(
          `Transição inválida de "${target.status}" para "${nextStatus}".`
        );
      }
    }

    const actor = options?.actor ?? 'Administrador';
    const stamp = nowIso();
    const wasApprovedBefore =
      target.paidAmountCents > 0 || Boolean(target.approvedAt);

    let paidAmountCents = target.paidAmountCents;
    let effectiveReceivedCents = target.effectiveReceivedCents;
    let approvedAt = target.approvedAt;

    if (nextStatus === 'Aprovado') {
      paidAmountCents = target.chargedAmountCents;
      effectiveReceivedCents = Math.max(
        0,
        target.netAmountCents - target.refundedAmountCents
      );
      approvedAt = target.approvedAt ?? stamp;
    } else if (
      nextStatus === 'Cancelado' ||
      nextStatus === 'Expirado' ||
      nextStatus === 'Recusado'
    ) {
      if (!wasApprovedBefore) {
        paidAmountCents = 0;
        effectiveReceivedCents = 0;
      }
    }

    const event: PaymentTimelineEvent = {
      id: `ptl-${Date.now()}`,
      title: `Situação alterada para ${nextStatus}`,
      description: options?.reason
        ? `${options.reason} (anterior: ${target.status}).`
        : `Situação atualizada de "${target.status}" para "${nextStatus}".`,
      status: nextStatus,
      actor,
      createdAt: stamp,
    };

    const updatedTx: PaymentTransaction = {
      ...target,
      status: nextStatus,
      paidAmountCents,
      effectiveReceivedCents,
      approvedAt,
      timeline: [event, ...target.timeline],
    };

    writeTransactions(list.map((t) => (t.id === txId ? updatedTx : t)));

    // Sincronização segura e idempotente com o módulo de Pedidos e Estoque
    const linkedOrder = orderRepository.getById(target.orderId);
    if (linkedOrder) {
      const mappedOrderPayStatus = mapTxStatusToOrderPaymentStatus(nextStatus);
      orderRepository.updatePaymentStatus(
        linkedOrder.id,
        mappedOrderPayStatus,
        actor
      );

      // Recarrega pedido após atualizar status de pagamento
      const refreshedOrder = orderRepository.getById(target.orderId);
      if (refreshedOrder) {
        if (
          nextStatus === 'Aprovado' &&
          !wasApprovedBefore &&
          refreshedOrder.orderStatus === 'Aguardando pagamento'
        ) {
          // Confirmar pedido converte reserva em baixa definitiva sem duplicar estoque
          orderRepository.updateOrderStatus(
            refreshedOrder.id,
            'Confirmado',
            actor
          );
        } else if (
          (nextStatus === 'Expirado' || nextStatus === 'Cancelado') &&
          refreshedOrder.orderStatus !== 'Entregue' &&
          refreshedOrder.orderStatus !== 'Cancelado'
        ) {
          orderRepository.cancelOrder(
            refreshedOrder.id,
            options?.reason ||
              `Pagamento ${nextStatus.toLowerCase()} (${target.transactionCode})`,
            actor
          );
        }
      }
    }

    return updatedTx;
  },

  registerManualPayment(input: ManualPaymentInput): PaymentTransaction {
    const order = orderRepository.getById(input.orderId);
    if (!order) {
      throw new Error('Pedido relacionado não encontrado.');
    }
    if (input.amountCents <= 0) {
      throw new Error('O valor do pagamento manual deve ser maior que zero.');
    }
    if (!input.responsible.trim()) {
      throw new Error('Informe o responsável pelo registro do pagamento.');
    }

    const methods = readMethods();
    const methodCfg =
      methods.find((m) => m.code === input.methodCode) ??
      INITIAL_PAYMENT_METHODS[0];
    const existing = readTransactions();
    const stamp = input.dateTime || nowIso();
    const transactionCode = nextTransactionCode(existing);
    const status: PaymentTransactionStatus = input.markAsApproved
      ? 'Aprovado'
      : 'Pendente';

    const feeAmountCents = Math.round(
      (input.amountCents * methodCfg.estimatedFeePercent) / 100
    );
    const netAmountCents = Math.max(0, input.amountCents - feeAmountCents);

    const tx: PaymentTransaction = {
      id: `trx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      transactionCode,
      idempotencyKey: `pay-manual:${order.id}:${Date.now()}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      customerNameSnapshot: order.customerNameSnapshot,
      customerDocumentSnapshot: order.customerDocumentSnapshot,
      methodCode: methodCfg.code,
      methodLabel: methodCfg.displayName,
      gatewayId: 'manual',
      gatewayName: GATEWAY_DISPLAY_NAMES.manual,
      environment: 'demonstracao',
      isManual: true,
      manualReceiptRef: input.receiptRef?.trim() || undefined,
      responsibleActor: input.responsible.trim(),
      grossAmountCents: input.amountCents,
      discountCents: 0,
      surchargeCents: 0,
      chargedAmountCents: input.amountCents,
      paidAmountCents: input.markAsApproved ? input.amountCents : 0,
      feeAmountCents,
      netAmountCents,
      refundedAmountCents: 0,
      effectiveReceivedCents: input.markAsApproved ? netAmountCents : 0,
      installmentsCount: 1,
      installmentValueCents: input.amountCents,
      status,
      createdAt: stamp,
      approvedAt: input.markAsApproved ? stamp : undefined,
      refunds: [],
      timeline: [
        {
          id: `ptl-${Date.now()}`,
          title: `Pagamento manual registrado (${status})`,
          description: `${formatCentsBRL(input.amountCents)} via ${methodCfg.displayName}${
            input.receiptRef ? ` • Comprovante: ${input.receiptRef}` : ''
          }.`,
          status,
          actor: input.responsible.trim(),
          createdAt: stamp,
        },
      ],
      adminNotes: input.notes?.trim() || 'Pagamento manual registrado no painel.',
    };

    writeTransactions([tx, ...existing]);

    // Sincroniza pedido + estoque de maneira idempotente
    orderRepository.updatePaymentStatus(
      order.id,
      mapTxStatusToOrderPaymentStatus(status),
      input.responsible.trim()
    );
    if (
      input.markAsApproved &&
      order.orderStatus === 'Aguardando pagamento'
    ) {
      orderRepository.updateOrderStatus(
        order.id,
        'Confirmado',
        input.responsible.trim()
      );
    }

    return tx;
  },

  requestRefund(
    txId: string,
    input: RefundRequestInput,
    actor = 'Administrador'
  ): PaymentTransaction {
    const cleanReason = input.reason.trim();
    if (!cleanReason) {
      throw new Error('Informe o motivo do reembolso.');
    }

    const list = readTransactions();
    const target = list.find((t) => t.id === txId);
    if (!target) throw new Error('Transação não encontrada.');

    if (
      target.status !== 'Aprovado' &&
      target.status !== 'Parcialmente reembolsado' &&
      target.status !== 'Em contestação'
    ) {
      throw new Error(
        'Somente pagamentos aprovados ou parcialmente reembolsados podem receber estorno.'
      );
    }

    const availableForRefund =
      target.paidAmountCents - target.refundedAmountCents;
    if (availableForRefund <= 0) {
      throw new Error('Todo o valor pago desta transação já foi reembolsado.');
    }

    const reqCents =
      input.type === 'total' ? availableForRefund : Math.round(input.amountCents);
    if (reqCents <= 0 || reqCents > availableForRefund) {
      throw new Error(
        `Valor inválido. Limite máximo disponível para reembolso: ${formatCentsBRL(
          availableForRefund
        )}.`
      );
    }

    const stamp = nowIso();
    const nextRefundedCents = target.refundedAmountCents + reqCents;
    const isTotal = nextRefundedCents >= target.paidAmountCents;
    const nextStatus: PaymentTransactionStatus = isTotal
      ? 'Reembolsado'
      : 'Parcialmente reembolsado';

    const refundRecord: PaymentRefundRecord = {
      id: `ref-${Date.now()}`,
      transactionId: target.id,
      type: isTotal ? 'total' : 'parcial',
      amountCents: reqCents,
      reason: cleanReason,
      notes: input.notes?.trim() || undefined,
      status: 'Concluído (Demo)',
      requestedBy: actor,
      createdAt: stamp,
    };

    const nextEffectiveReceived = Math.max(
      0,
      target.netAmountCents - nextRefundedCents
    );

    const event: PaymentTimelineEvent = {
      id: `ptl-${Date.now()}`,
      title: `Reembolso ${isTotal ? 'total' : 'parcial'} demonstrativo`,
      description: `${formatCentsBRL(
        reqCents
      )} estornados (Demo). Motivo: ${cleanReason}. Obs.: devolução física ao estoque segue fluxo próprio do pedido.`,
      status: nextStatus,
      actor,
      createdAt: stamp,
    };

    const updatedTx: PaymentTransaction = {
      ...target,
      status: nextStatus,
      refundedAmountCents: nextRefundedCents,
      effectiveReceivedCents: nextEffectiveReceived,
      refunds: [refundRecord, ...target.refunds],
      timeline: [event, ...target.timeline],
    };

    writeTransactions(list.map((t) => (t.id === txId ? updatedTx : t)));

    // Atualiza apenas status de pagamento do pedido; NÃO mexe em estoque automaticamente!
    const linkedOrder = orderRepository.getById(target.orderId);
    if (linkedOrder) {
      orderRepository.updatePaymentStatus(
        linkedOrder.id,
        mapTxStatusToOrderPaymentStatus(nextStatus),
        actor
      );
    }

    return updatedTx;
  },

  updateAdminNotes(
    txId: string,
    notes: string,
    actor = 'Administrador'
  ): PaymentTransaction {
    const list = readTransactions();
    const target = list.find((t) => t.id === txId);
    if (!target) throw new Error('Transação não encontrada.');

    const updatedTx: PaymentTransaction = {
      ...target,
      adminNotes: notes.trim(),
      timeline: [
        {
          id: `ptl-${Date.now()}`,
          title: 'Observação administrativa salva',
          description: notes.trim()
            ? 'Nota interna registrada na transação.'
            : 'Observações administrativas limpas.',
          actor,
          createdAt: nowIso(),
        },
        ...target.timeline,
      ],
    };

    writeTransactions(list.map((t) => (t.id === txId ? updatedTx : t)));
    return updatedTx;
  },

  /**
   * Simulador exclusivo para demonstração/testes (pode ser desativado para produção).
   */
  simulateOutcome(
    txId: string,
    outcome:
      | 'approve'
      | 'refuse'
      | 'pending'
      | 'expire'
      | 'cancel'
      | 'refund_total'
      | 'refund_partial',
    partialRefundCents?: number
  ): PaymentTransaction {
    const settings = readSettings();
    if (!settings.simulatorEnabled) {
      throw new Error(
        'O simulador demonstrativo está desativado nas configurações.'
      );
    }

    const tx = this.getTransactionById(txId);
    if (!tx) throw new Error('Transação não encontrada.');

    switch (outcome) {
      case 'approve':
        return this.updateStatus(txId, 'Aprovado', {
          actor: 'Simulador Demo',
          reason: 'Aprovação simulada no ambiente de desenvolvimento',
          bypassTransitionCheck: true,
        });
      case 'refuse':
        return this.updateStatus(txId, 'Recusado', {
          actor: 'Simulador Demo',
          reason: 'Recusa simulada pelo intermediador demonstrativo',
          bypassTransitionCheck: true,
        });
      case 'pending':
        return this.updateStatus(txId, 'Pendente', {
          actor: 'Simulador Demo',
          reason: 'Retorno simulado para pendência',
          bypassTransitionCheck: true,
        });
      case 'expire':
        return this.updateStatus(txId, 'Expirado', {
          actor: 'Simulador Demo',
          reason: 'Expiração simulada de prazo Pix/Boleto',
          bypassTransitionCheck: true,
        });
      case 'cancel':
        return this.updateStatus(txId, 'Cancelado', {
          actor: 'Simulador Demo',
          reason: 'Cancelamento simulado pelo operador',
          bypassTransitionCheck: true,
        });
      case 'refund_total':
        return this.requestRefund(
          txId,
          {
            type: 'total',
            amountCents: tx.paidAmountCents - tx.refundedAmountCents,
            reason: 'Estorno total simulado para validação',
          },
          'Simulador Demo'
        );
      case 'refund_partial': {
        const remaining = tx.paidAmountCents - tx.refundedAmountCents;
        const amount =
          partialRefundCents && partialRefundCents > 0
            ? Math.min(remaining, partialRefundCents)
            : Math.max(100, Math.round(remaining / 2));
        return this.requestRefund(
          txId,
          {
            type: 'parcial',
            amountCents: amount,
            reason: 'Estorno parcial simulado para validação',
          },
          'Simulador Demo'
        );
      }
    }
  },
};
