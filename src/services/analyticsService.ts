import type {
  BiDateRange,
  BusinessAlertItem,
  CommercialOpportunityInsight,
  CustomerRfmRow,
  RfmSegmentGroup,
} from '../types/bi';
import type { Order } from '../types/order';
import { CampaignService } from './campaignService';
import { categoryRepository } from './categoryRepository';
import { CouponService } from './couponService';
import { customerRepository } from './customerRepository';
import { FinanceService, isDateWithinRange } from './financeService';
import { formatCentsBRL, fromCents, toCents } from './installmentCalculator';
import { getStockStatusLevel, inventoryRepository } from './inventoryRepository';
import {
  getPreviousPeriodRange,
  MetricsService,
  toFinanceRange,
} from './metricsService';
import { orderRepository } from './orderRepository';
import { PaymentService } from './paymentService';
import { productRepository } from './productRepository';
import { ShippingService } from './shippingService';
import { supplierRepository } from './supplierRepository';

export interface SalesReportFilter {
  range: BiDateRange;
  customerQuery?: string;
  productId?: string;
  categorySlug?: string;
  paymentMethod?: string;
  orderStatus?: string;
  minTotalReais?: number;
  maxTotalReais?: number;
}

export interface ProductAnalyticsRow {
  productId: string;
  sku: string;
  name: string;
  categoryName: string;
  unitsSold: number;
  revenueCents: number;
  costCents: number;
  grossProfitCents: number;
  marginPercent: number;
  returnCount: number;
  stockQuantity: number;
  lastSoldDate?: string;
  viewsCount: number | null; // Null sem telemetria de navegação
  cartAddsCount: number | null; // Null sem telemetria de funil
}

export interface CategoryAnalyticsRow {
  categoryId: string;
  categoryName: string;
  subcategories: string[];
  unitsSold: number;
  ordersCount: number;
  revenueCents: number;
  sharePercent: number;
  cogsCents: number;
  grossProfitCents: number;
  avgMarginPercent: number;
  growthPercent: number | null;
}

export const AnalyticsService = {
  // === 3. RELATÓRIO DE VENDAS ===
  getSalesReport(filters: SalesReportFilter) {
    const finRange = toFinanceRange(filters.range);
    const shipments = ShippingService.getShipments();
    const shipByOrder = new Map(shipments.map((s) => [s.orderId, s]));
    const products = productRepository.getAll();
    const prodCatById = new Map(products.map((p) => [p.id, p.categorySlug]));

    const allOrders = orderRepository.getAll();
    const filteredOrders = allOrders.filter((o) => {
      if (!isDateWithinRange(o.createdAt, finRange)) return false;
      if (
        filters.customerQuery?.trim() &&
        !o.customerNameSnapshot
          .toLowerCase()
          .includes(filters.customerQuery.toLowerCase()) &&
        !o.orderNumber.toLowerCase().includes(filters.customerQuery.toLowerCase())
      ) {
        return false;
      }
      if (filters.productId && !o.items.some((i) => i.productId === filters.productId)) {
        return false;
      }
      if (
        filters.categorySlug &&
        !o.items.some((i) => prodCatById.get(i.productId) === filters.categorySlug)
      ) {
        return false;
      }
      if (filters.paymentMethod && o.paymentMethod !== filters.paymentMethod) {
        return false;
      }
      if (filters.orderStatus && o.orderStatus !== filters.orderStatus) {
        return false;
      }
      if (
        filters.minTotalReais !== undefined &&
        filters.minTotalReais > 0 &&
        o.total < filters.minTotalReais
      ) {
        return false;
      }
      if (
        filters.maxTotalReais !== undefined &&
        filters.maxTotalReais > 0 &&
        o.total > filters.maxTotalReais
      ) {
        return false;
      }
      return true;
    });

    const rows = filteredOrders.map((o) => {
      const ship = shipByOrder.get(o.id);
      return {
        order: o,
        deliveryStatus: ship?.status ?? o.orderStatus,
      };
    });

    // Séries diária, semanal e mensal
    const byDay = new Map<string, { orders: number; totalReais: number }>();
    const byMonth = new Map<string, { orders: number; totalReais: number }>();
    for (const o of filteredOrders.filter((ord) => ord.orderStatus !== 'Cancelado')) {
      const day = o.createdAt.slice(0, 10);
      const month = o.createdAt.slice(0, 7);
      const d = byDay.get(day) ?? { orders: 0, totalReais: 0 };
      d.orders += 1;
      d.totalReais = Number((d.totalReais + o.total).toFixed(2));
      byDay.set(day, d);

      const m = byMonth.get(month) ?? { orders: 0, totalReais: 0 };
      m.orders += 1;
      m.totalReais = Number((m.totalReais + o.total).toFixed(2));
      byMonth.set(month, m);
    }

    return {
      rows,
      dailySeries: Array.from(byDay.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, val]) => ({ label: date.slice(5), ...val })),
      monthlySeries: Array.from(byMonth.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, val]) => ({ label: month, ...val })),
    };
  },

  // === 4. RELATÓRIO DE FATURAMENTO (INTEGRADO À ETAPA 14) ===
  getRevenueReport(range: BiDateRange) {
    const finRange = toFinanceRange(range);
    const finMetrics = FinanceService.getDashboardMetrics(finRange);
    const allOrders = orderRepository
      .getAll()
      .filter((o) => isDateWithinRange(o.createdAt, finRange));
    const cancelledOrders = allOrders.filter((o) => o.orderStatus === 'Cancelado');
    const validOrders = allOrders.filter((o) => o.orderStatus !== 'Cancelado');
    const cancelledValueCents = cancelledOrders.reduce(
      (a, o) => a + toCents(o.total),
      0
    );
    const discountsCents = validOrders.reduce(
      (a, o) => a + toCents(o.discountAmount),
      0
    );
    const returnsCents = validOrders.reduce(
      (a, o) => a + o.returns.reduce((ra, r) => ra + toCents(r.refundAmount), 0),
      0
    );

    const paymentsInRange = PaymentService.getTransactions().filter((tx) =>
      isDateWithinRange(tx.createdAt, finRange)
    );
    const approvedPaymentsCents = paymentsInRange
      .filter((p) => p.status === 'Aprovado')
      .reduce((a, p) => a + p.netAmountCents, 0);

    // Por categoria, produto, canal e pagamento
    const byCategory = new Map<string, number>();
    const byProduct = new Map<string, number>();
    const byChannel = new Map<string, number>();
    const byPayment = new Map<string, number>();

    for (const o of validOrders) {
      const orderCents = toCents(o.total);
      byChannel.set(o.salesOrigin, (byChannel.get(o.salesOrigin) ?? 0) + orderCents);
      byPayment.set(
        o.paymentMethod,
        (byPayment.get(o.paymentMethod) ?? 0) + orderCents
      );
      for (const item of o.items) {
        const iCents = toCents(item.subtotal);
        byCategory.set(
          item.categoryName,
          (byCategory.get(item.categoryName) ?? 0) + iCents
        );
        byProduct.set(
          item.productName,
          (byProduct.get(item.productName) ?? 0) + iCents
        );
      }
    }

    const toChart = (map: Map<string, number>) =>
      Array.from(map.entries())
        .map(([name, cents]) => ({ name, value: fromCents(cents), cents }))
        .sort((a, b) => b.cents - a.cents);

    return {
      grossRevenueCents: finMetrics.grossRevenueCents,
      discountsCents,
      returnsCents,
      netRevenueCents: finMetrics.netRevenueCents,
      cancelledValueCents,
      cancelledCount: cancelledOrders.length,
      approvedPaymentsNetCents: approvedPaymentsCents,
      effectiveReceivedInAccountCents: finMetrics.monthReceiptsCents,
      byCategory: toChart(byCategory),
      byProduct: toChart(byProduct).slice(0, 8),
      byChannel: toChart(byChannel),
      byPayment: toChart(byPayment),
    };
  },

  // === 5. ANÁLISE DE PRODUTOS ===
  getProductAnalytics(range: BiDateRange): ProductAnalyticsRow[] {
    const finRange = toFinanceRange(range);
    const products = productRepository.getAll();
    const orders = orderRepository
      .getAll()
      .filter((o) => o.orderStatus !== 'Cancelado' && isDateWithinRange(o.createdAt, finRange));

    const agg = new Map<
      string,
      {
        unitsSold: number;
        revenueCents: number;
        costCents: number;
        returnCount: number;
        lastSoldDate?: string;
      }
    >();

    for (const o of orders) {
      const orderSubCents = Math.max(1, toCents(o.subtotal));
      for (const item of o.items) {
        const itemRev = toCents(item.subtotal);
        const share = itemRev / orderSubCents;
        const netItemRev = Math.max(
          0,
          itemRev - Math.round(toCents(o.discountAmount) * share)
        );
        const cogs = toCents(item.unitCostSnapshot) * item.quantity;
        const returnedQty = o.returns.reduce(
          (ra, ret) =>
            ra +
            ret.items
              .filter((ri) => ri.productId === item.productId)
              .reduce((qa, ri) => qa + ri.quantity, 0),
          0
        );

        const prev = agg.get(item.productId);
        const dateStr = o.createdAt.slice(0, 10);
        if (prev) {
          prev.unitsSold += item.quantity;
          prev.revenueCents += netItemRev;
          prev.costCents += cogs;
          prev.returnCount += returnedQty;
          if (!prev.lastSoldDate || dateStr > prev.lastSoldDate) {
            prev.lastSoldDate = dateStr;
          }
        } else {
          agg.set(item.productId, {
            unitsSold: item.quantity,
            revenueCents: netItemRev,
            costCents: cogs,
            returnCount: returnedQty,
            lastSoldDate: dateStr,
          });
        }
      }
    }

    return products.map((p) => {
      const stats = agg.get(p.id);
      const rev = stats?.revenueCents ?? 0;
      const cost = stats?.costCents ?? 0;
      const profit = rev - cost;
      const margin = rev > 0 ? Number(((profit / rev) * 100).toFixed(1)) : 0;
      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        categoryName: p.categoryName,
        unitsSold: stats?.unitsSold ?? 0,
        revenueCents: rev,
        costCents: cost,
        grossProfitCents: profit,
        marginPercent: margin,
        returnCount: stats?.returnCount ?? 0,
        stockQuantity: p.stockQuantity,
        lastSoldDate: stats?.lastSoldDate,
        viewsCount: null, // Não inventar sem rastreamento
        cartAddsCount: null, // Não inventar sem rastreamento
      };
    });
  },

  // === 6. ANÁLISE DE CATEGORIAS ===
  getCategoryAnalytics(range: BiDateRange): CategoryAnalyticsRow[] {
    const prevRange = getPreviousPeriodRange(range);
    const categories = categoryRepository.getAll();
    const prodCatMap = new Map(
      productRepository.getAll().map((p) => [p.id, p.categorySlug])
    );

    const calcFor = (r: BiDateRange) => {
      const orders = orderRepository
        .getAll()
        .filter((o) => o.orderStatus !== 'Cancelado' && isDateWithinRange(o.createdAt, toFinanceRange(r)));
      const map = new Map<
        string,
        { units: number; revCents: number; cogsCents: number; orderIds: Set<string>; subs: Set<string> }
      >();

      for (const o of orders) {
        const subCents = Math.max(1, toCents(o.subtotal));
        for (const item of o.items) {
          const slug = prodCatMap.get(item.productId) ?? 'outros';
          const itemRev = toCents(item.subtotal);
          const netRev = Math.max(
            0,
            itemRev - Math.round((toCents(o.discountAmount) * itemRev) / subCents)
          );
          const cogs = toCents(item.unitCostSnapshot) * item.quantity;

          const cur = map.get(slug) ?? {
            units: 0,
            revCents: 0,
            cogsCents: 0,
            orderIds: new Set(),
            subs: new Set(),
          };
          cur.units += item.quantity;
          cur.revCents += netRev;
          cur.cogsCents += cogs;
          cur.orderIds.add(o.id);
          map.set(slug, cur);
        }
      }
      return map;
    };

    const currMap = calcFor(range);
    const prevMap = calcFor(prevRange);
    const totalRevAll = Array.from(currMap.values()).reduce((a, c) => a + c.revCents, 0);

    return categories.map((cat) => {
      const cur = currMap.get(cat.slug);
      const prev = prevMap.get(cat.slug);
      const rev = cur?.revCents ?? 0;
      const cogs = cur?.cogsCents ?? 0;
      const profit = rev - cogs;
      const avgMarginPercent =
        rev > 0 ? Number(((profit / rev) * 100).toFixed(1)) : 0;
      const growthPercent =
        prev && prev.revCents > 0
          ? Number((((rev - prev.revCents) / prev.revCents) * 100).toFixed(1))
          : null;

      return {
        categoryId: cat.id,
        categoryName: cat.name,
        subcategories: (cat.subcategoryItems ?? []).map((s) => s.name),
        unitsSold: cur?.units ?? 0,
        ordersCount: cur?.orderIds.size ?? 0,
        revenueCents: rev,
        sharePercent:
          totalRevAll > 0 ? Number(((rev / totalRevAll) * 100).toFixed(1)) : 0,
        cogsCents: cogs,
        grossProfitCents: profit,
        avgMarginPercent,
        growthPercent,
      };
    });
  },

  // === 7. ANÁLISE DE CLIENTES (RFM SEM EXPÔR PII) ===
  getCustomerAnalytics() {
    const customers = customerRepository.getAll();
    const orders = orderRepository.getAll().filter((o) => o.orderStatus !== 'Cancelado');
    const nowMs = Date.now();

    const rows: CustomerRfmRow[] = customers.map((c) => {
      const custOrders = orders.filter((o) => o.customerId === c.id);
      const totalCents = custOrders.reduce((a, o) => a + toCents(o.total), 0);
      const lastIso = custOrders
        .map((o) => o.createdAt.slice(0, 10))
        .sort()
        .pop();
      const daysSince = lastIso
        ? Math.max(0, Math.round((nowMs - new Date(`${lastIso}T12:00:00`).getTime()) / 86400000))
        : null;

      const recencyScore =
        daysSince === null ? 1 : daysSince <= 15 ? 5 : daysSince <= 30 ? 4 : daysSince <= 60 ? 3 : 2;
      const frequencyScore =
        custOrders.length >= 4 ? 5 : custOrders.length === 3 ? 4 : custOrders.length === 2 ? 3 : custOrders.length === 1 ? 2 : 1;
      const monetaryScore =
        totalCents >= 500000 ? 5 : totalCents >= 250000 ? 4 : totalCents >= 100000 ? 3 : totalCents > 0 ? 2 : 1;

      let segment: RfmSegmentGroup = 'Clientes Inativos';
      if (c.status === 'inactive' || custOrders.length === 0) {
        segment = 'Clientes Inativos';
      } else if (monetaryScore >= 4 && frequencyScore >= 3 && recencyScore >= 4) {
        segment = 'Clientes VIP';
      } else if (daysSince !== null && daysSince > 45) {
        segment = 'Em Risco de Inatividade';
      } else if (custOrders.length >= 2) {
        segment = 'Clientes Recorrentes';
      } else {
        segment = 'Novos Clientes';
      }

      const city = c.addresses?.[0]?.city ?? 'N/I';
      const state = c.addresses?.[0]?.state ?? '';

      return {
        customerId: c.id,
        displayName: c.name,
        cityState: state ? `${city}/${state}` : city,
        ordersCount: custOrders.length,
        totalSpentCents: totalCents,
        averageTicketCents:
          custOrders.length > 0 ? Math.round(totalCents / custOrders.length) : 0,
        lastOrderDate: lastIso,
        daysSinceLastOrder: daysSince,
        recencyScore,
        frequencyScore,
        monetaryScore,
        segment,
      };
    });

    return {
      totalRegistered: customers.length,
      activeWithOrders: rows.filter((r) => r.ordersCount > 0).length,
      recurringCount: rows.filter((r) => r.ordersCount >= 2).length,
      inactiveCount: rows.filter((r) => r.segment === 'Clientes Inativos').length,
      recentBuyersCount: rows.filter(
        (r) => r.daysSinceLastOrder !== null && r.daysSinceLastOrder <= 30
      ).length,
      rows: rows.sort((a, b) => b.totalSpentCents - a.totalSpentCents),
    };
  },

  // === 8. ANÁLISE DE PEDIDOS ===
  getOrderAnalytics(range: BiDateRange) {
    const orders = orderRepository
      .getAll()
      .filter((o) => isDateWithinRange(o.createdAt, toFinanceRange(range)));
    const shipments = ShippingService.getShipments();
    const shipByOrder = new Map(shipments.map((s) => [s.orderId, s]));

    const statusCount = new Map<string, number>();
    let sumTotalCents = 0;
    let deliveryDaysSum = 0;
    let deliveredCount = 0;
    let partialCount = 0;

    for (const o of orders) {
      statusCount.set(o.orderStatus, (statusCount.get(o.orderStatus) ?? 0) + 1);
      if (o.orderStatus !== 'Cancelado') {
        sumTotalCents += toCents(o.total);
      }
      const ship = shipByOrder.get(o.id);
      if (ship?.isPartialDelivery) partialCount += 1;
      if (ship?.deliveredAt) {
        const diff = Math.max(
          1,
          Math.round(
            (new Date(ship.deliveredAt).getTime() - new Date(o.createdAt).getTime()) /
              86400000
          )
        );
        deliveryDaysSum += diff;
        deliveredCount += 1;
      }
    }

    return {
      total: orders.length,
      confirmed: orders.filter((o) => o.orderStatus === 'Confirmado').length,
      inPreparation: orders.filter(
        (o) =>
          o.orderStatus === 'Em preparação' || o.orderStatus === 'Pronto para retirada'
      ).length,
      shipped: orders.filter(
        (o) => o.orderStatus === 'Enviado' || o.orderStatus === 'Em transporte'
      ).length,
      delivered: orders.filter((o) => o.orderStatus === 'Entregue').length,
      cancelled: orders.filter((o) => o.orderStatus === 'Cancelado').length,
      partialCount,
      avgOrderValueCents:
        orders.length > 0 ? Math.round(sumTotalCents / orders.length) : 0,
      avgDeliveryDays:
        deliveredCount > 0 ? Number((deliveryDaysSum / deliveredCount).toFixed(1)) : null,
      byStatus: Array.from(statusCount.entries()).map(([name, value]) => ({
        name,
        value,
      })),
    };
  },

  // === 9. ANÁLISE DE PAGAMENTOS ===
  getPaymentAnalytics(range: BiDateRange) {
    const finRange = toFinanceRange(range);
    const txs = PaymentService.getTransactions().filter((t) =>
      isDateWithinRange(t.createdAt, finRange)
    );
    const receivables = FinanceService.syncReceivablesWithOrdersAndPayments();
    const arByTx = new Map(receivables.map((r) => [r.paymentTransactionId, r]));

    const byMethod = new Map<
      string,
      { count: number; grossCents: number; feeCents: number; netCents: number }
    >();
    let totalFeesCents = 0;
    let totalGrossCents = 0;
    let totalNetCents = 0;
    let expectedReceivableCents = 0;
    let settledCents = 0;

    for (const tx of txs) {
      if (tx.status === 'Aprovado') {
        totalGrossCents += tx.chargedAmountCents;
        totalFeesCents += tx.feeAmountCents;
        totalNetCents += tx.netAmountCents;
      }
      const ar = arByTx.get(tx.id);
      if (ar) {
        if (ar.isSettledInAccount) settledCents += ar.receivedAmountCents;
        else expectedReceivableCents += ar.pendingAmountCents;
      }

      const prev = byMethod.get(tx.methodLabel) ?? {
        count: 0,
        grossCents: 0,
        feeCents: 0,
        netCents: 0,
      };
      prev.count += 1;
      prev.grossCents += tx.chargedAmountCents;
      prev.feeCents += tx.feeAmountCents;
      prev.netCents += tx.netAmountCents;
      byMethod.set(tx.methodLabel, prev);
    }

    return {
      approvedCount: txs.filter((t) => t.status === 'Aprovado').length,
      pendingCount: txs.filter(
        (t) => t.status === 'Pendente' || t.status === 'Aguardando pagamento'
      ).length,
      refusedCount: txs.filter((t) => t.status === 'Recusado').length,
      cancelledCount: txs.filter((t) => t.status === 'Cancelado').length,
      refundedCount: txs.filter(
        (t) => t.status === 'Reembolsado' || t.status === 'Parcialmente reembolsado'
      ).length,
      totalGrossCents,
      totalFeesCents,
      totalNetCents,
      expectedReceivableCents,
      settledCents,
      byMethod: Array.from(byMethod.entries()).map(([method, stats]) => ({
        method,
        ...stats,
      })),
    };
  },

  // === 10. ANÁLISE DE ESTOQUE ===
  getInventoryAnalytics(categoryFilter = '', supplierFilter = '') {
    const valuation = FinanceService.getInventoryValuationSummary();
    const products = productRepository.getAll().filter((p) => {
      if (categoryFilter && p.categorySlug !== categoryFilter) return false;
      if (supplierFilter && p.primarySupplierId !== supplierFilter) return false;
      return true;
    });
    const movements = inventoryRepository.getMovements();
    const orders = orderRepository.getAll().filter((o) => o.orderStatus !== 'Cancelado');

    const sold30Map = new Map<string, number>();
    for (const o of orders) {
      for (const item of o.items) {
        sold30Map.set(
          item.productId,
          (sold30Map.get(item.productId) ?? 0) + item.quantity
        );
      }
    }

    const productRows = products.map((p) => {
      const level = getStockStatusLevel(p);
      const unitsSold = sold30Map.get(p.id) ?? 0;
      const dailyVelocity = unitsSold / 30;
      const coverageDays =
        dailyVelocity > 0 ? Math.round(p.stockQuantity / dailyVelocity) : null;
      const stockCostCents = toCents(p.costPrice) * Math.max(0, p.stockQuantity);
      return {
        product: p,
        level,
        unitsSold,
        turnoverRatio:
          p.stockQuantity > 0
            ? Number((unitsSold / p.stockQuantity).toFixed(2))
            : 0,
        coverageDays,
        stockCostCents,
        isStagnant: unitsSold === 0 && p.stockQuantity > 0,
      };
    });

    const stagnantValueCents = productRows
      .filter((r) => r.isStagnant)
      .reduce((a, r) => a + r.stockCostCents, 0);

    return {
      totalStockValueCents: valuation.totalCostCents,
      totalUnitsAvailable: products.reduce(
        (a, p) => a + Math.max(0, p.stockQuantity),
        0
      ),
      lowStockCount: productRows.filter((r) => r.level === 'low').length,
      nearMinCount: productRows.filter((r) => r.level === 'near_min').length,
      outOfStockCount: productRows.filter((r) => r.level === 'out_of_stock').length,
      stagnantCount: productRows.filter((r) => r.isStagnant).length,
      stagnantValueCents,
      entriesCount: movements.filter((m) => m.type === 'entry').length,
      exitsCount: movements.filter((m) => m.type === 'exit').length,
      productRows,
    };
  },

  // === 11. ANÁLISE DE FORNECEDORES ===
  getSupplierAnalytics() {
    const suppliers = supplierRepository.getAll();
    const payables = FinanceService.getPayables();

    return suppliers.map((sup) => {
      const linkedProds = supplierRepository.getLinkedProducts(sup.id);
      const movements = supplierRepository.getLinkedMovements(sup.id);
      const supPayables = payables.filter((p) => p.supplierId === sup.id && p.status !== 'Cancelada');

      const totalPurchasedCents = movements.reduce(
        (a, m) => a + toCents(m.totalCost ?? 0),
        0
      );
      const pendingCents = supPayables.reduce((a, p) => a + p.pendingAmountCents, 0);
      const paidCents = supPayables.reduce((a, p) => a + p.paidAmountCents, 0);

      return {
        supplier: sup,
        productsCount: linkedProds.length,
        purchasesCount: movements.length,
        totalPurchasedCents,
        pendingCents,
        paidCents,
        averageDeliveryDays: sup.avgDeliveryDays ?? null, // Apenas se cadastrado
        topProducts: linkedProds.slice(0, 3).map((p) => p.name),
      };
    });
  },

  // === 12. ANÁLISE DE ENTREGAS E LOGÍSTICA ===
  getDeliveryAnalytics(range: BiDateRange) {
    const shipments = ShippingService.getShipments().filter((s) =>
      isDateWithinRange(s.createdAt, toFinanceRange(range))
    );
    const today = new Date().toISOString().slice(0, 10);

    const byCarrier = new Map<
      string,
      { count: number; costCents: number; chargedCents: number }
    >();
    const byState = new Map<string, { count: number; costCents: number }>();

    let totalChargedCents = 0;
    let totalCostCents = 0;
    let delayedCount = 0;
    let failedAttemptsCount = 0;

    for (const s of shipments) {
      const cost =
        s.carrierCostCents +
        s.ownDeliveryCostCents +
        s.assemblyCostCents +
        s.additionalCostCents;
      totalChargedCents += s.freightChargedCents;
      totalCostCents += cost;

      if (
        s.status !== 'Entregue' &&
        s.status !== 'Cancelada' &&
        s.estimatedDate < today
      ) {
        delayedCount += 1;
      }
      if (s.status === 'Tentativa de entrega sem sucesso') {
        failedAttemptsCount += 1;
      }

      const cName = s.carrierName || s.methodName;
      const prevC = byCarrier.get(cName) ?? { count: 0, costCents: 0, chargedCents: 0 };
      prevC.count += 1;
      prevC.costCents += cost;
      prevC.chargedCents += s.freightChargedCents;
      byCarrier.set(cName, prevC);

      const uf = s.deliveryAddressSnapshot?.state || 'Retirada/N.I.';
      const prevU = byState.get(uf) ?? { count: 0, costCents: 0 };
      prevU.count += 1;
      prevU.costCents += cost;
      byState.set(uf, prevU);
    }

    return {
      total: shipments.length,
      delivered: shipments.filter((s) => s.status === 'Entregue').length,
      delayed: delayedCount,
      cancelled: shipments.filter((s) => s.status === 'Cancelada').length,
      failedAttempts: failedAttemptsCount,
      totalChargedCents,
      totalCostCents,
      byCarrier: Array.from(byCarrier.entries()).map(([name, v]) => ({
        name,
        count: v.count,
        costReais: fromCents(v.costCents),
        chargedReais: fromCents(v.chargedCents),
      })),
      byState: Array.from(byState.entries()).map(([uf, v]) => ({
        uf,
        count: v.count,
        costReais: fromCents(v.costCents),
      })),
    };
  },

  // === 13. ANÁLISE DE PROMOÇÕES ===
  getPromotionAnalytics(range: BiDateRange) {
    const finRange = toFinanceRange(range);
    const campaigns = CampaignService.getCampaigns();
    const coupons = CouponService.getAll();
    const usages = CouponService.getUsages();
    const orders = orderRepository
      .getAll()
      .filter((o) => o.orderStatus !== 'Cancelado' && isDateWithinRange(o.createdAt, finRange));

    const promoOrders = orders.filter((o) => o.discountAmount > 0);
    const regularOrders = orders.filter((o) => o.discountAmount <= 0);

    const promoRevCents = promoOrders.reduce((a, o) => a + toCents(o.total), 0);
    const promoDiscountsCents = promoOrders.reduce(
      (a, o) => a + toCents(o.discountAmount),
      0
    );
    const regularRevCents = regularOrders.reduce((a, o) => a + toCents(o.total), 0);

    return {
      activeCampaignsCount: campaigns.filter((c) => c.status === 'active').length,
      couponsUsedCount: usages.length,
      couponsActiveCount: coupons.filter((c) => c.status === 'active').length,
      discountedOrdersCount: promoOrders.length,
      regularOrdersCount: regularOrders.length,
      totalDiscountsCents: promoDiscountsCents,
      promoRevenueCents: promoRevCents,
      regularRevenueCents: regularRevCents,
      promoAvgTicketCents:
        promoOrders.length > 0 ? Math.round(promoRevCents / promoOrders.length) : 0,
      regularAvgTicketCents:
        regularOrders.length > 0
          ? Math.round(regularRevCents / regularOrders.length)
          : 0,
      campaignsList: campaigns,
    };
  },

  // === 15. RENTABILIDADE MULTIDIMENSIONAL ===
  getProfitabilityByDimension(
    range: BiDateRange,
    dimension: 'product' | 'category' | 'order' | 'customer' | 'channel'
  ) {
    if (dimension === 'product') {
      return FinanceService.getProductProfitability(toFinanceRange(range)).map((r) => ({
        key: r.productId,
        label: r.name,
        subLabel: `${r.sku} • ${r.categoryName}`,
        netRevenueCents: r.revenueCents,
        costCents: r.cogsCents,
        feesAndLogisticsCents: r.feesCents + r.shippingAllocatedCents,
        grossProfitCents: r.grossProfitCents,
        contributionCents: r.contributionMarginCents,
        marginPercent: r.grossMarginPercent,
      }));
    }

    const orders = orderRepository
      .getAll()
      .filter((o) => o.orderStatus !== 'Cancelado' && isDateWithinRange(o.createdAt, toFinanceRange(range)));
    const shipments = ShippingService.getShipments();
    const shipByOrder = new Map(shipments.map((s) => [s.orderId, s]));

    if (dimension === 'category') {
      return this.getCategoryAnalytics(range).map((c) => ({
        key: c.categoryId,
        label: c.categoryName,
        subLabel: `${c.unitsSold} un. em ${c.ordersCount} pedidos`,
        netRevenueCents: c.revenueCents,
        costCents: c.cogsCents,
        feesAndLogisticsCents: 0,
        grossProfitCents: c.grossProfitCents,
        contributionCents: c.grossProfitCents,
        marginPercent: c.avgMarginPercent,
      }));
    }

    const grouped = new Map<
      string,
      { label: string; subLabel: string; netRev: number; cogs: number; varCosts: number }
    >();

    for (const o of orders) {
      const ship = shipByOrder.get(o.id);
      const logCost = ship
        ? ship.carrierCostCents + ship.ownDeliveryCostCents + ship.assemblyCostCents
        : 0;
      const fee = toCents(o.financialSummary.estimatedPaymentFee);
      const cogs = o.items.reduce(
        (a, i) => a + toCents(i.unitCostSnapshot) * i.quantity,
        0
      );
      const net = toCents(o.total);

      const groupKey =
        dimension === 'order'
          ? o.id
          : dimension === 'customer'
            ? o.customerId
            : o.salesOrigin;
      const label =
        dimension === 'order'
          ? `${o.orderNumber} (${o.customerNameSnapshot})`
          : dimension === 'customer'
            ? o.customerNameSnapshot
            : o.salesOrigin;

      const prev = grouped.get(groupKey);
      if (prev) {
        prev.netRev += net;
        prev.cogs += cogs;
        prev.varCosts += fee + logCost;
      } else {
        grouped.set(groupKey, {
          label,
          subLabel: dimension === 'order' ? o.createdAt.slice(0, 10) : dimension,
          netRev: net,
          cogs,
          varCosts: fee + logCost,
        });
      }
    }

    return Array.from(grouped.entries()).map(([key, g]) => {
      const gross = g.netRev - g.cogs;
      const contrib = gross - g.varCosts;
      const margin =
        g.netRev > 0 ? Number(((gross / g.netRev) * 100).toFixed(1)) : 0;
      return {
        key,
        label: g.label,
        subLabel: g.subLabel,
        netRevenueCents: g.netRev,
        costCents: g.cogs,
        feesAndLogisticsCents: g.varCosts,
        grossProfitCents: gross,
        contributionCents: contrib,
        marginPercent: margin,
      };
    });
  },

  // === 20. ALERTAS E OPORTUNIDADES (SEM INVENTAR CAUSAS) ===
  getBusinessAlerts(range: BiDateRange): BusinessAlertItem[] {
    const alerts: BusinessAlertItem[] = [];
    const prodStats = this.getProductAnalytics(range);
    const inv = this.getInventoryAnalytics();
    const deliv = this.getDeliveryAnalytics(range);
    const exec = MetricsService.getExecutiveDashboard(range);
    const customers = this.getCustomerAnalytics();
    const campaigns = CampaignService.getCampaigns();
    const periodLabel = `${range.startDate} a ${range.endDate}`;

    // 1. Estoque baixo + venda relevante
    for (const row of inv.productRows) {
      if (row.level === 'low' && row.unitsSold >= 1) {
        alerts.push({
          id: `ba-low-${row.product.id}`,
          priority: 'Alta',
          indicator: 'Ruptura Imminente com Demanda',
          description: `${row.product.name} está abaixo do estoque mínimo (${row.product.stockQuantity} un.).`,
          periodLabel,
          identifiedValue: `${row.unitsSold} vendidas / ${row.product.stockQuantity} em estoque`,
          criteriaUsed: 'stockQuantity <= minStock E vendas no período >= 1',
          calculatedFact: `Saldo físico de ${row.product.stockQuantity} unidades frente a ${row.unitsSold} saída(s).`,
          suggestedAnalysis: 'Avaliar pedido de reposição com o fornecedor principal.',
          targetTab: 'inventory',
        });
      }
    }

    // 2. Produtos parados
    if (inv.stagnantCount > 0) {
      alerts.push({
        id: 'ba-stagnant',
        priority: 'Média',
        indicator: 'Capital Parado em Estoque',
        description: `${inv.stagnantCount} produto(s) com saldo positivo não tiveram vendas no período.`,
        periodLabel,
        identifiedValue: formatCentsBRL(inv.stagnantValueCents),
        criteriaUsed: 'stockQuantity > 0 E unitsSold === 0',
        calculatedFact: `Valor de custo imobilizado: ${formatCentsBRL(inv.stagnantValueCents)}.`,
        suggestedAnalysis: 'Analisar visibilidade nas vitrines ou inclusão em ação promocional.',
        targetTab: 'inventory',
      });
    }

    // 3. Cancelamentos elevados
    if (exec.cancellationRatePercent > 10) {
      alerts.push({
        id: 'ba-cancel',
        priority: 'Alta',
        indicator: 'Taxa de Cancelamento',
        description: `Taxa de cancelamento em ${exec.cancellationRatePercent}% no período.`,
        periodLabel,
        identifiedValue: `${exec.cancellationRatePercent}%`,
        criteriaUsed: 'cancelados / totalPedidos > 10%',
        calculatedFact: `Cancelamentos superam o limite gerencial de 10%.`,
        suggestedAnalysis: 'Verificar motivos nos pedidos cancelados e falhas de pagamento.',
        targetTab: 'orders',
      });
    }

    // 4. Atrasos nas entregas
    if (deliv.delayed > 0) {
      alerts.push({
        id: 'ba-delayed',
        priority: 'Alta',
        indicator: 'Entregas em Atraso',
        description: `${deliv.delayed} remessa(s) ultrapassaram a data estimada.`,
        periodLabel,
        identifiedValue: `${deliv.delayed} remessas`,
        criteriaUsed: 'estimatedDate < hoje E status != Entregue/Cancelada',
        calculatedFact: `${deliv.delayed} entregas abertas fora do prazo previsto.`,
        suggestedAnalysis: 'Consultar transportadoras ou reagendar rotas críticas.',
        targetTab: 'deliveries',
      });
    }

    // 5. Clientes recorrentes sem compra recente
    const atRisk = customers.rows.filter(
      (c) => c.segment === 'Em Risco de Inatividade'
    );
    if (atRisk.length > 0) {
      alerts.push({
        id: 'ba-cust-risk',
        priority: 'Média',
        indicator: 'Clientes em Risco de Inatividade',
        description: `${atRisk.length} cliente(s) sem novas compras há mais de 45 dias.`,
        periodLabel,
        identifiedValue: `${atRisk.length} cliente(s)`,
        criteriaUsed: 'daysSinceLastOrder > 45',
        calculatedFact: 'Base histórica indica redução na frequência de recompra.',
        suggestedAnalysis: 'Avaliar campanhas de relacionamento ou cupons segmentados.',
        targetTab: 'customers',
      });
    }

    // 6. Baixa margem em produto vendido
    const lowMargin = prodStats.filter(
      (p) => p.unitsSold > 0 && p.marginPercent < 18
    );
    if (lowMargin.length > 0) {
      alerts.push({
        id: 'ba-low-margin',
        priority: 'Informativa',
        indicator: 'Produtos com Margem Reduzida',
        description: `${lowMargin.length} produto(s) vendidos com margem abaixo de 18%.`,
        periodLabel,
        identifiedValue: `${lowMargin[0].name} (${lowMargin[0].marginPercent}%)`,
        criteriaUsed: 'unitsSold > 0 E marginPercent < 18%',
        calculatedFact: 'Custo histórico + descontos comprimindo margem bruta.',
        suggestedAnalysis: 'Revisar estrutura de preço ou descontos aplicados.',
        targetTab: 'profitability',
      });
    }

    // 7. Campanhas sem utilização expressiva
    const activeUnused = campaigns.filter(
      (c) => c.status === 'active' && c.productIds.length === 0 && c.categorySlugs.length === 0
    );
    if (activeUnused.length > 0) {
      alerts.push({
        id: 'ba-camp-scope',
        priority: 'Informativa',
        indicator: 'Campanha sem Escopo Específico',
        description: `${activeUnused.length} campanha(s) sem produtos/categorias selecionados.`,
        periodLabel,
        identifiedValue: activeUnused[0].name,
        criteriaUsed: 'productIds.length === 0 && categorySlugs.length === 0',
        calculatedFact: 'Campanha sem segmentação granular.',
        suggestedAnalysis: 'Revisar vínculo da campanha com vitrines da Home.',
        targetTab: 'promotions',
      });
    }

    return alerts;
  },

  // === 21. INTELIGÊNCIA COMERCIAL (SOMENTE AMOSTRA REAL) ===
  getCommercialInsights(range: BiDateRange): CommercialOpportunityInsight[] {
    const insights: CommercialOpportunityInsight[] = [];
    const orders = orderRepository.getAll().filter((o) => o.orderStatus !== 'Cancelado');

    // Co-ocorrência real em pedidos com 2+ itens diferentes
    const pairMap = new Map<string, { labelA: string; labelB: string; count: number }>();
    for (const o of orders) {
      const uniqueItems = Array.from(
        new Map(o.items.map((i) => [i.productId, i.productName])).entries()
      );
      for (let i = 0; i < uniqueItems.length; i++) {
        for (let j = i + 1; j < uniqueItems.length; j++) {
          const [idA, nameA] = uniqueItems[i];
          const [idB, nameB] = uniqueItems[j];
          const key = idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
          const prev = pairMap.get(key);
          if (prev) prev.count += 1;
          else pairMap.set(key, { labelA: nameA, labelB: nameB, count: 1 });
        }
      }
    }

    const topPair = Array.from(pairMap.values()).sort((a, b) => b.count - a.count)[0];
    if (topPair && topPair.count >= 1) {
      insights.push({
        id: 'ins-bundle',
        category: 'Combinação de Produtos',
        title: `Itens comprados juntos: ${topPair.labelA} + ${topPair.labelB}`,
        evidence: `Detectados juntos em ${topPair.count} pedido(s) do histórico.`,
        recommendation:
          'Considere exibir ambos como sugestão complementar ou criar kit promocional.',
      });
    } else {
      insights.push({
        category: 'Combinação de Produtos',
        id: 'ins-bundle-empty',
        title: 'Amostra insuficiente para combinações frequentes',
        evidence:
          'Os pedidos atuais contêm majoritariamente 1 item distinto; padrão estatístico requer mais pedidos combinados.',
        recommendation:
          'Habilitar vitrine "Compre Junto" e monitorar novos pedidos de carrinho múltiplo.',
      });
    }

    // Boa margem e baixo volume
    const prods = this.getProductAnalytics(range);
    const hiddenGem = prods
      .filter((p) => p.unitsSold <= 1 && p.stockQuantity > 0)
      .sort((a, b) => b.marginPercent - a.marginPercent)[0];
    if (hiddenGem) {
      insights.push({
        id: 'ins-gem',
        category: 'Boa Margem / Baixo Giro',
        title: `Oportunidade em vitrine: ${hiddenGem.name}`,
        evidence: `Possui ${hiddenGem.stockQuantity} unidades disponíveis e apenas ${hiddenGem.unitsSold} saída(s) no período.`,
        recommendation:
          'Destacar na vitrine principal da Home para acelerar giro sem depender de corte de margem.',
      });
    }

    // Dia da semana com maior volume de pedidos
    const weekdayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const weekdayCounts = new Array<number>(7).fill(0);
    orders.forEach((o: Order) => {
      const dayIdx = new Date(o.createdAt).getDay();
      if (Number.isFinite(dayIdx)) weekdayCounts[dayIdx] += 1;
    });
    const peakDayIdx = weekdayCounts.indexOf(Math.max(...weekdayCounts));
    if (orders.length > 0) {
      insights.push({
        id: 'ins-peak',
        category: 'Movimento / Sazonalidade',
        title: `Pico histórico de pedidos às ${weekdayNames[peakDayIdx]}s`,
        evidence: `${weekdayCounts[peakDayIdx]} pedido(s) concentrado(s) neste dia da semana.`,
        recommendation:
          'Programar envio de newsletter ou ofertas relâmpago na véspera deste pico.',
      });
    }

    return insights;
  },
};
