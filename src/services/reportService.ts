import type {
  BiDateRange,
  BusinessSummaryPrefs,
  CustomReportConfig,
  LaravelBiSyncContract,
} from '../types/bi';
import { formatCentsBRL, fromCents, toCents } from './installmentCalculator';
import { isDateWithinRange } from './financeService';
import { toFinanceRange } from './metricsService';
import { orderRepository } from './orderRepository';
import { productRepository } from './productRepository';
import { PaymentService } from './paymentService';
import { ShippingService } from './shippingService';
import { AnalyticsService } from './analyticsService';

const CUSTOM_REPORTS_KEY = 'meular_demo_bi_custom_reports_v1';
const SUMMARY_PREFS_KEY = 'meular_demo_bi_summary_prefs_v1';

export const BI_UPDATED_EVENT = 'meular:bi-updated';

function emitBiUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BI_UPDATED_EVENT));
  }
}

const INITIAL_CUSTOM_REPORTS: CustomReportConfig[] = [
  {
    id: 'crep-sales-by-payment',
    name: 'Vendas por Forma de Pagamento',
    description: 'Agrupamento do faturamento total por modalidade escolhida nos pedidos.',
    source: 'orders',
    metricKey: 'revenue',
    dimensionKey: 'payment_method',
    vizType: 'bar',
    sortDirection: 'desc',
    limit: 10,
    updatedAt: '2026-12-01T10:00:00',
  },
  {
    id: 'crep-orders-by-channel',
    name: 'Pedidos por Canal de Venda',
    description: 'Distribuição de pedidos entre loja virtual, WhatsApp e balcão.',
    source: 'orders',
    metricKey: 'count',
    dimensionKey: 'channel',
    vizType: 'pie',
    sortDirection: 'desc',
    limit: 10,
    updatedAt: '2026-12-01T10:00:00',
  },
];

const INITIAL_SUMMARY_PREFS: BusinessSummaryPrefs = {
  visibleCardKeys: [
    'sold',
    'received',
    'spent',
    'profit',
    'top_products',
    'restock',
    'customers',
    'pending_orders',
    'deliveries',
    'campaigns',
    'alerts',
  ],
};

export interface ExecutedCustomReportRow {
  label: string;
  count: number;
  revenueCents: number;
  profitCents: number;
  costCents: number;
  averageTicketCents: number;
  displayValue: string;
  chartNumeric: number;
}

export const LARAVEL_BI_CONTRACT: LaravelBiSyncContract = {
  endpoints: {
    executive: 'GET /api/v1/admin/bi/executive?start_date&end_date',
    sales: 'GET /api/v1/admin/bi/sales?page=1&per_page=25',
    revenue: 'GET /api/v1/admin/bi/revenue',
    products: 'GET /api/v1/admin/bi/products/performance?page=1',
    categories: 'GET /api/v1/admin/bi/categories',
    customersRfm: 'GET /api/v1/admin/bi/customers/rfm?page=1',
    comparison: 'GET /api/v1/admin/bi/compare',
    goals: 'GET|PUT /api/v1/admin/bi/goals',
    alerts: 'GET /api/v1/admin/bi/alerts',
    customReports: 'GET|POST|PUT|DELETE /api/v1/admin/bi/custom-reports',
  },
  architectureNotes: [
    'Agregações pesadas e paginação server-side via MySQL 8.4 (SUM/GROUP BY indexado) para evitar carregar toda a base no navegador.',
    'Nunca aceitar consultas SQL livres enviadas pelo frontend; apenas dimensões e métricas whitelisted via FormRequest.',
    'Cache de dashboards executivos via Redis/Queue e proteção de dados pessoais (LGPD) em exportações CSV/PDF.',
  ],
};

export const ReportService = {
  getSavedReports(): CustomReportConfig[] {
    try {
      const raw = localStorage.getItem(CUSTOM_REPORTS_KEY);
      if (!raw) {
        localStorage.setItem(
          CUSTOM_REPORTS_KEY,
          JSON.stringify(INITIAL_CUSTOM_REPORTS)
        );
        return [...INITIAL_CUSTOM_REPORTS];
      }
      return JSON.parse(raw) as CustomReportConfig[];
    } catch {
      return [...INITIAL_CUSTOM_REPORTS];
    }
  },

  saveCustomReport(report: CustomReportConfig): CustomReportConfig {
    const list = this.getSavedReports();
    const updated = { ...report, updatedAt: new Date().toISOString() };
    const idx = list.findIndex((r) => r.id === updated.id);
    if (idx >= 0) list[idx] = updated;
    else list.unshift(updated);
    localStorage.setItem(CUSTOM_REPORTS_KEY, JSON.stringify(list));
    emitBiUpdated();
    return updated;
  },

  deleteCustomReport(id: string): void {
    const next = this.getSavedReports().filter((r) => r.id !== id);
    localStorage.setItem(CUSTOM_REPORTS_KEY, JSON.stringify(next));
    emitBiUpdated();
  },

  getSummaryPrefs(): BusinessSummaryPrefs {
    try {
      const raw = localStorage.getItem(SUMMARY_PREFS_KEY);
      if (!raw) {
        localStorage.setItem(
          SUMMARY_PREFS_KEY,
          JSON.stringify(INITIAL_SUMMARY_PREFS)
        );
        return { ...INITIAL_SUMMARY_PREFS };
      }
      return JSON.parse(raw) as BusinessSummaryPrefs;
    } catch {
      return { ...INITIAL_SUMMARY_PREFS };
    }
  },

  saveSummaryPrefs(prefs: BusinessSummaryPrefs): BusinessSummaryPrefs {
    localStorage.setItem(SUMMARY_PREFS_KEY, JSON.stringify(prefs));
    emitBiUpdated();
    return prefs;
  },

  /**
   * Executa relatórios customizados estritamente sobre fontes e dimensões declarativas
   * pré-aprovadas (sem consultas SQL arbitrárias).
   */
  executeCustomReport(
    config: CustomReportConfig,
    range: BiDateRange
  ): ExecutedCustomReportRow[] {
    const finRange = toFinanceRange(range);
    const groups = new Map<
      string,
      { count: number; revCents: number; costCents: number }
    >();

    const addEntry = (
      key: string,
      revCents: number,
      costCents: number,
      countInc = 1
    ) => {
      const prev = groups.get(key) ?? { count: 0, revCents: 0, costCents: 0 };
      prev.count += countInc;
      prev.revCents += revCents;
      prev.costCents += costCents;
      groups.set(key, prev);
    };

    if (config.source === 'orders') {
      const orders = orderRepository
        .getAll()
        .filter((o) => isDateWithinRange(o.createdAt, finRange));
      for (const o of orders) {
        const key =
          config.dimensionKey === 'payment_method'
            ? o.paymentMethod
            : config.dimensionKey === 'channel'
              ? o.salesOrigin
              : config.dimensionKey === 'status'
                ? o.orderStatus
                : config.dimensionKey === 'month'
                  ? o.createdAt.slice(0, 7)
                  : o.items[0]?.categoryName ?? 'Geral';
        const cost = o.items.reduce(
          (a, i) => a + toCents(i.unitCostSnapshot) * i.quantity,
          0
        );
        addEntry(key, toCents(o.total), cost, 1);
      }
    } else if (config.source === 'products' || config.source === 'categories') {
      const prods = AnalyticsService.getProductAnalytics(range);
      for (const p of prods) {
        const key =
          config.dimensionKey === 'category'
            ? p.categoryName
            : p.name;
        addEntry(key, p.revenueCents, p.costCents, p.unitsSold);
      }
    } else if (config.source === 'customers') {
      const rfm = AnalyticsService.getCustomerAnalytics();
      for (const c of rfm.rows) {
        const key =
          config.dimensionKey === 'status' ? c.segment : c.cityState;
        addEntry(key, c.totalSpentCents, 0, c.ordersCount);
      }
    } else if (config.source === 'payments') {
      const txs = PaymentService.getTransactions().filter((t) =>
        isDateWithinRange(t.createdAt, finRange)
      );
      for (const tx of txs) {
        const key =
          config.dimensionKey === 'status'
            ? tx.status
            : config.dimensionKey === 'month'
              ? tx.createdAt.slice(0, 7)
              : tx.methodLabel;
        addEntry(key, tx.netAmountCents, tx.feeAmountCents, 1);
      }
    } else if (config.source === 'deliveries') {
      const ships = ShippingService.getShipments().filter((s) =>
        isDateWithinRange(s.createdAt, finRange)
      );
      for (const s of ships) {
        const key =
          config.dimensionKey === 'status'
            ? s.status
            : s.carrierName || s.methodName;
        const cost =
          s.carrierCostCents + s.ownDeliveryCostCents + s.assemblyCostCents;
        addEntry(key, s.freightChargedCents, cost, 1);
      }
    } else {
      const cats = productRepository.getAll();
      for (const p of cats) {
        addEntry(p.categoryName, toCents(p.price), toCents(p.costPrice), 1);
      }
    }

    const rows: ExecutedCustomReportRow[] = Array.from(groups.entries()).map(
      ([label, g]) => {
        const profitCents = g.revCents - g.costCents;
        const avgCents = g.count > 0 ? Math.round(g.revCents / g.count) : 0;

        let displayValue = formatCentsBRL(g.revCents);
        let chartNumeric = fromCents(g.revCents);
        if (config.metricKey === 'count') {
          displayValue = String(g.count);
          chartNumeric = g.count;
        } else if (config.metricKey === 'profit') {
          displayValue = formatCentsBRL(profitCents);
          chartNumeric = fromCents(profitCents);
        } else if (config.metricKey === 'cost') {
          displayValue = formatCentsBRL(g.costCents);
          chartNumeric = fromCents(g.costCents);
        } else if (config.metricKey === 'average_ticket') {
          displayValue = formatCentsBRL(avgCents);
          chartNumeric = fromCents(avgCents);
        }

        return {
          label,
          count: g.count,
          revenueCents: g.revCents,
          profitCents,
          costCents: g.costCents,
          averageTicketCents: avgCents,
          displayValue,
          chartNumeric,
        };
      }
    );

    rows.sort((a, b) =>
      config.sortDirection === 'desc'
        ? b.chartNumeric - a.chartNumeric
        : a.chartNumeric - b.chartNumeric
    );

    return rows.slice(0, Math.max(1, config.limit));
  },
};
