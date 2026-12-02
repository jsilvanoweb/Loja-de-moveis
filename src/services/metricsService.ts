import type {
  BiDateRange,
  BiPeriodPreset,
  BusinessGoalConfig,
  BusinessGoalProgress,
  ComparisonDelta,
  ExecutiveDashboardData,
} from '../types/bi';
import type { FinanceDateRange } from '../types/finance';
import { customerRepository } from './customerRepository';
import { FinanceService, isDateWithinRange } from './financeService';
import { formatCentsBRL, toCents } from './installmentCalculator';
import { orderRepository } from './orderRepository';
import { productRepository } from './productRepository';
import { ShippingService } from './shippingService';

const GOALS_KEY = 'meular_demo_bi_goals_v1';

export const DEFAULT_BUSINESS_GOALS: BusinessGoalConfig = {
  revenueGoalCents: 4500000,
  ordersGoalCount: 25,
  profitGoalCents: 1350000,
  marginGoalPercent: 28,
  newCustomersGoal: 10,
  expenseReductionPercent: 8,
  onTimeDeliveryGoalPercent: 95,
  inventoryTurnoverGoal: 1.5,
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(dateStr: string, delta: number): string {
  const dt = new Date(`${dateStr.slice(0, 10)}T12:00:00`);
  dt.setDate(dt.getDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function countDaysInclusive(start: string, end: string): number {
  const a = new Date(`${start.slice(0, 10)}T12:00:00`).getTime();
  const b = new Date(`${end.slice(0, 10)}T12:00:00`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return 1;
  return Math.max(1, Math.round((b - a) / 86400000) + 1);
}

export function toFinanceRange(bi: BiDateRange): FinanceDateRange {
  return {
    preset: bi.preset === '90d' ? 'custom' : bi.preset,
    startDate: bi.startDate,
    endDate: bi.endDate,
  };
}

export function resolveBiDateRange(
  preset: BiPeriodPreset,
  customStart?: string,
  customEnd?: string
): BiDateRange {
  const today = todayIso();
  const now = new Date(`${today}T12:00:00`);
  let startDate = addDaysIso(today, -29);
  let endDate = today;

  switch (preset) {
    case 'today':
      startDate = today;
      endDate = today;
      break;
    case 'yesterday': {
      const y = addDaysIso(today, -1);
      startDate = y;
      endDate = y;
      break;
    }
    case '7d':
      startDate = addDaysIso(today, -6);
      endDate = today;
      break;
    case '30d':
      startDate = addDaysIso(today, -29);
      endDate = today;
      break;
    case '90d':
      startDate = addDaysIso(today, -89);
      endDate = today;
      break;
    case 'this_month':
      startDate = `${today.slice(0, 7)}-01`;
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0)
        .toISOString()
        .slice(0, 10);
      break;
    case 'last_month':
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        .toISOString()
        .slice(0, 10);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0)
        .toISOString()
        .slice(0, 10);
      break;
    case 'this_quarter': {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      startDate = new Date(now.getFullYear(), qMonth, 1).toISOString().slice(0, 10);
      endDate = new Date(now.getFullYear(), qMonth + 3, 0).toISOString().slice(0, 10);
      break;
    }
    case 'this_year':
      startDate = `${now.getFullYear()}-01-01`;
      endDate = `${now.getFullYear()}-12-31`;
      break;
    case 'custom':
      startDate = customStart || addDaysIso(today, -29);
      endDate = customEnd || today;
      break;
  }

  return {
    preset,
    startDate,
    endDate,
    daysCount: countDaysInclusive(startDate, endDate),
  };
}

export function getPreviousPeriodRange(current: BiDateRange): BiDateRange {
  const endDate = addDaysIso(current.startDate, -1);
  const startDate = addDaysIso(endDate, -(current.daysCount - 1));
  return {
    preset: 'custom',
    startDate,
    endDate,
    daysCount: current.daysCount,
  };
}

export function calcComparisonDelta(current: number, previous: number): ComparisonDelta {
  const deltaAbs = current - previous;
  // Nunca apresentar variação percentual quando não há base anterior válida (> 0)
  const deltaPercent =
    previous > 0 ? Number((((current - previous) / previous) * 100).toFixed(1)) : null;
  return {
    currentValue: current,
    previousValue: previous,
    deltaAbs,
    deltaPercent,
  };
}

export const MetricsService = {
  getGoals(): BusinessGoalConfig {
    try {
      const raw = localStorage.getItem(GOALS_KEY);
      if (!raw) {
        localStorage.setItem(GOALS_KEY, JSON.stringify(DEFAULT_BUSINESS_GOALS));
        return { ...DEFAULT_BUSINESS_GOALS };
      }
      return { ...DEFAULT_BUSINESS_GOALS, ...(JSON.parse(raw) as Partial<BusinessGoalConfig>) };
    } catch {
      return { ...DEFAULT_BUSINESS_GOALS };
    }
  },

  saveGoals(goals: BusinessGoalConfig): BusinessGoalConfig {
    try {
      localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
    } catch {
      // noop
    }
    return goals;
  },

  getExecutiveDashboard(
    range: BiDateRange,
    overrideCompareRange?: BiDateRange
  ): ExecutiveDashboardData {
    const previousRange = overrideCompareRange ?? getPreviousPeriodRange(range);
    const finCurr = FinanceService.getDashboardMetrics(toFinanceRange(range));
    const finPrev = FinanceService.getDashboardMetrics(toFinanceRange(previousRange));

    const allOrders = orderRepository.getAll();
    const currOrdersAll = allOrders.filter((o) =>
      isDateWithinRange(o.createdAt, toFinanceRange(range))
    );
    const prevOrdersAll = allOrders.filter((o) =>
      isDateWithinRange(o.createdAt, toFinanceRange(previousRange))
    );

    const currValid = currOrdersAll.filter((o) => o.orderStatus !== 'Cancelado');
    const prevValid = prevOrdersAll.filter((o) => o.orderStatus !== 'Cancelado');

    const currCancelled = currOrdersAll.filter((o) => o.orderStatus === 'Cancelado').length;
    const cancellationRatePercent =
      currOrdersAll.length > 0
        ? Number(((currCancelled / currOrdersAll.length) * 100).toFixed(1))
        : 0;

    const currUnits = currValid.reduce((a, o) => a + o.itemsCount, 0);
    const prevUnits = prevValid.reduce((a, o) => a + o.itemsCount, 0);

    const currTicket =
      currValid.length > 0 ? Math.round(finCurr.grossRevenueCents / currValid.length) : 0;
    const prevTicket =
      prevValid.length > 0 ? Math.round(finPrev.grossRevenueCents / prevValid.length) : 0;

    // Clientes novos vs recorrentes no período
    const allCustomers = customerRepository.getAll();
    const newCustomersCount = allCustomers.filter((c) =>
      isDateWithinRange(c.createdAt, toFinanceRange(range))
    ).length;

    const customerIdsInCurr = new Set(currValid.map((o) => o.customerId));
    let recurringCustomersCount = 0;
    for (const cid of customerIdsInCurr) {
      const totalCustomerOrders = allOrders.filter(
        (o) => o.customerId === cid && o.orderStatus !== 'Cancelado'
      ).length;
      if (totalCustomerOrders >= 2) recurringCustomersCount += 1;
    }

    // Produtos mais vendidos no período
    const prodMap = new Map<
      string,
      { productId: string; name: string; sku: string; units: number; revenueCents: number }
    >();
    for (const o of currValid) {
      for (const item of o.items) {
        const prev = prodMap.get(item.productId);
        if (prev) {
          prev.units += item.quantity;
          prev.revenueCents += toCents(item.subtotal);
        } else {
          prodMap.set(item.productId, {
            productId: item.productId,
            name: item.productName,
            sku: item.productSku,
            units: item.quantity,
            revenueCents: toCents(item.subtotal),
          });
        }
      }
    }

    const topProducts = Array.from(prodMap.values())
      .sort((a, b) => b.units - a.units || b.revenueCents - a.revenueCents)
      .slice(0, 6);

    return {
      range,
      previousRange,
      grossRevenue: calcComparisonDelta(finCurr.grossRevenueCents, finPrev.grossRevenueCents),
      netRevenue: calcComparisonDelta(finCurr.netRevenueCents, finPrev.netRevenueCents),
      totalOrders: calcComparisonDelta(currValid.length, prevValid.length),
      unitsSold: calcComparisonDelta(currUnits, prevUnits),
      averageTicket: calcComparisonDelta(currTicket, prevTicket),
      grossProfit: calcComparisonDelta(finCurr.grossProfitCents, finPrev.grossProfitCents),
      operatingResult: calcComparisonDelta(
        finCurr.operatingResultCents,
        finPrev.operatingResultCents
      ),
      profitMarginPercent: finCurr.profitMarginPercent,
      newCustomersCount,
      recurringCustomersCount,
      conversionRatePercent: null, // Não inventar taxa de conversão sem telemetria real de acessos/sessões
      cancellationRatePercent,
      topProducts,
    };
  },

  getGoalsProgress(range: BiDateRange): BusinessGoalProgress[] {
    const goals = this.getGoals();
    const exec = this.getExecutiveDashboard(range);
    const shipments = ShippingService.getShipments().filter(
      (s) => s.status !== 'Cancelada'
    );
    const delivered = shipments.filter((s) => s.status === 'Entregue');
    const onTimeCount = delivered.filter(
      (s) => !s.deliveredAt || s.deliveredAt.slice(0, 10) <= s.estimatedDate
    ).length;
    const onTimePct =
      delivered.length > 0 ? Math.round((onTimeCount / delivered.length) * 100) : 100;

    const products = productRepository.getAll();
    const totalStockUnits = products.reduce((a, p) => a + Math.max(0, p.stockQuantity), 0);
    const turnover =
      totalStockUnits > 0
        ? Number((exec.unitsSold.currentValue / Math.max(1, totalStockUnits)).toFixed(2))
        : 0;

    const dayFactor = range.daysCount > 0 ? Math.max(1, 30 / range.daysCount) : 1;

    const pct = (curr: number, target: number) =>
      target > 0 ? Math.min(200, Number(((curr / target) * 100).toFixed(1))) : 0;

    return [
      {
        key: 'revenueGoalCents',
        label: 'Meta de Faturamento Bruto',
        targetDisplay: formatCentsBRL(goals.revenueGoalCents),
        currentDisplay: formatCentsBRL(exec.grossRevenue.currentValue),
        percentAchieved: pct(exec.grossRevenue.currentValue, goals.revenueGoalCents),
        differenceDisplay: formatCentsBRL(
          exec.grossRevenue.currentValue - goals.revenueGoalCents
        ),
        linearProjectionDisplay: `${formatCentsBRL(Math.round(exec.grossRevenue.currentValue * dayFactor))} (ritmo linear 30d)`,
      },
      {
        key: 'ordersGoalCount',
        label: 'Meta de Pedidos Válidos',
        targetDisplay: `${goals.ordersGoalCount} pedidos`,
        currentDisplay: `${exec.totalOrders.currentValue} pedidos`,
        percentAchieved: pct(exec.totalOrders.currentValue, goals.ordersGoalCount),
        differenceDisplay: `${exec.totalOrders.currentValue - goals.ordersGoalCount} pedidos`,
        linearProjectionDisplay: `${Math.round(exec.totalOrders.currentValue * dayFactor)} pedidos (ritmo 30d)`,
      },
      {
        key: 'profitGoalCents',
        label: 'Meta de Lucro Bruto',
        targetDisplay: formatCentsBRL(goals.profitGoalCents),
        currentDisplay: formatCentsBRL(exec.grossProfit.currentValue),
        percentAchieved: pct(exec.grossProfit.currentValue, goals.profitGoalCents),
        differenceDisplay: formatCentsBRL(
          exec.grossProfit.currentValue - goals.profitGoalCents
        ),
        linearProjectionDisplay: `${formatCentsBRL(Math.round(exec.grossProfit.currentValue * dayFactor))} (ritmo 30d)`,
      },
      {
        key: 'marginGoalPercent',
        label: 'Meta de Margem Bruta',
        targetDisplay: `${goals.marginGoalPercent}%`,
        currentDisplay: `${exec.profitMarginPercent.toFixed(1)}%`,
        percentAchieved: pct(exec.profitMarginPercent, goals.marginGoalPercent),
        differenceDisplay: `${(exec.profitMarginPercent - goals.marginGoalPercent).toFixed(1)} p.p.`,
        linearProjectionDisplay: `${exec.profitMarginPercent.toFixed(1)}% atual`,
      },
      {
        key: 'newCustomersGoal',
        label: 'Meta de Novos Clientes',
        targetDisplay: `${goals.newCustomersGoal} clientes`,
        currentDisplay: `${exec.newCustomersCount} clientes`,
        percentAchieved: pct(exec.newCustomersCount, goals.newCustomersGoal),
        differenceDisplay: `${exec.newCustomersCount - goals.newCustomersGoal}`,
        linearProjectionDisplay: `${Math.round(exec.newCustomersCount * dayFactor)} clientes (ritmo 30d)`,
      },
      {
        key: 'onTimeDeliveryGoalPercent',
        label: 'Entregas no Prazo',
        targetDisplay: `${goals.onTimeDeliveryGoalPercent}%`,
        currentDisplay: `${onTimePct}%`,
        percentAchieved: pct(onTimePct, goals.onTimeDeliveryGoalPercent),
        differenceDisplay: `${onTimePct - goals.onTimeDeliveryGoalPercent} p.p.`,
        linearProjectionDisplay: `${delivered.length} entregas avaliadas`,
      },
      {
        key: 'inventoryTurnoverGoal',
        label: 'Meta de Giro de Estoque',
        targetDisplay: `${goals.inventoryTurnoverGoal}x`,
        currentDisplay: `${turnover}x`,
        percentAchieved: pct(turnover, goals.inventoryTurnoverGoal),
        differenceDisplay: `${(turnover - goals.inventoryTurnoverGoal).toFixed(2)}x`,
        linearProjectionDisplay: `${totalStockUnits} un. em estoque`,
      },
    ];
  },
};
