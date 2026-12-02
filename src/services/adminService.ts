import {
  DEMO_ADMIN_METRICS,
  DEMO_ADMIN_NOTIFICATIONS,
  DEMO_CHARTS_BY_PERIOD,
  DEMO_RECENT_ACTIVITIES,
} from '../data/adminData';
import { productRepository } from './productRepository';
import { getStockStatusLevel } from './inventoryRepository';
import { customerRepository } from './customerRepository';
import { orderRepository } from './orderRepository';
import { FinanceService } from './financeService';
import { UserService } from './userService';
import { formatCurrencyBRL } from '../utils/formatters';
import type {
  AdminDashboardPayload,
  AdminLowStockItem,
  AdminNotification,
  AdminPeriodFilter,
  AdminRecentOrder,
  OrderSituation,
} from '../types/admin';
import type { OrderStatus } from '../types/order';

function mapOrderStatusToSituation(status: OrderStatus): OrderSituation {
  switch (status) {
    case 'Aguardando pagamento':
      return 'Pendente';
    case 'Confirmado':
      return 'Aprovado';
    case 'Em preparação':
    case 'Pronto para retirada':
      return 'Em separação';
    case 'Enviado':
    case 'Em transporte':
      return 'Em transporte';
    case 'Entregue':
      return 'Entregue';
    case 'Cancelado':
      return 'Cancelado';
  }
}

/**
 * Serviço administrativo desacoplado.
 * Na etapa de backend, estas funções passarão a consumir `api.get('/admin/...')` (Laravel API).
 */
export const adminService = {
  async getDashboardData(period: AdminPeriodFilter): Promise<AdminDashboardPayload> {
    const allProducts = productRepository.getAll();
    const alertProducts = allProducts.filter(
      (p) => getStockStatusLevel(p) !== 'normal'
    );
    const lowStockProducts: AdminLowStockItem[] = alertProducts
      .sort((a, b) => a.stockQuantity - b.stockQuantity)
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.categoryName,
        currentStock: p.stockQuantity,
        minStock: p.minStock,
      }));

    const allCustomers = customerRepository.getAll();
    const allOrders = orderRepository.getAll();
    const orderMetrics = orderRepository.getMetrics();
    const todayKey = new Date().toISOString().slice(0, 10);
    const activeOrders = allOrders.filter((o) => o.orderStatus !== 'Cancelado');
    const todayRevenue = activeOrders
      .filter((o) => o.createdAt.slice(0, 10) === todayKey)
      .reduce((acc, o) => acc + o.total, 0);

    const metrics = DEMO_ADMIN_METRICS.map((m) => {
      if (m.id === 'sales-today') {
        return {
          ...m,
          value: formatCurrencyBRL(todayRevenue),
          helperText: `${orderMetrics.todayOrders} pedido(s) hoje`,
        };
      }
      if (m.id === 'monthly-revenue') {
        return {
          ...m,
          value: formatCurrencyBRL(orderMetrics.totalSalesValue),
          helperText: `${activeOrders.length} pedidos válidos`,
        };
      }
      if (m.id === 'orders-received') {
        return {
          ...m,
          value: String(activeOrders.length),
          helperText: `${orderMetrics.cancelled} cancelado(s)`,
        };
      }
      if (m.id === 'orders-pending') {
        return {
          ...m,
          value: String(orderMetrics.awaitingPayment),
          helperText: 'aguardando confirmação',
        };
      }
      if (m.id === 'average-ticket') {
        return {
          ...m,
          value: formatCurrencyBRL(orderMetrics.averageTicket),
          helperText: 'média dos pedidos ativos',
        };
      }
      if (m.id === 'total-products') {
        return { ...m, value: String(allProducts.length) };
      }
      if (m.id === 'total-customers') {
        return { ...m, value: String(allCustomers.length) };
      }
      if (m.id === 'low-stock') {
        const count = allProducts.filter((p) => {
          const lvl = getStockStatusLevel(p);
          return lvl === 'low' || lvl === 'out_of_stock';
        }).length;
        return { ...m, value: String(count) };
      }
      return m;
    });

    const recentOrders: AdminRecentOrder[] = allOrders.slice(0, 6).map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerNameSnapshot,
      date: new Date(o.createdAt).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      amount: o.total,
      paymentMethod: o.paymentMethod,
      status: mapOrderStatusToSituation(o.orderStatus),
    }));

    // Gráficos alimentados dinamicamente pelos pedidos reais registrados
    const baseCharts = DEMO_CHARTS_BY_PERIOD[period];

    const productAgg = new Map<
      string,
      { nome: string; unidades: number; faturamento: number }
    >();
    const categoryAgg = new Map<string, number>();
    let totalItemRevenue = 0;

    for (const order of activeOrders) {
      for (const item of order.items) {
        totalItemRevenue += item.subtotal;
        const existingProd = productAgg.get(item.productId);
        if (existingProd) {
          existingProd.unidades += item.quantity;
          existingProd.faturamento += item.subtotal;
        } else {
          productAgg.set(item.productId, {
            nome: item.productName,
            unidades: item.quantity,
            faturamento: item.subtotal,
          });
        }
        categoryAgg.set(
          item.categoryName,
          (categoryAgg.get(item.categoryName) ?? 0) + item.subtotal
        );
      }
    }

    const topProducts = Array.from(productAgg.values())
      .sort((a, b) => b.faturamento - a.faturamento)
      .slice(0, 5);

    const categoryRevenue = Array.from(categoryAgg.entries())
      .map(([categoria, faturamento]) => ({
        categoria,
        faturamento: Number(faturamento.toFixed(2)),
        participacao:
          totalItemRevenue > 0
            ? Math.round((faturamento / totalItemRevenue) * 100)
            : 0,
      }))
      .sort((a, b) => b.faturamento - a.faturamento);

    const ordersByStatus = [
      {
        status: 'Aprovado / Confirmado',
        quantidade: orderMetrics.confirmed,
        color: '#10b981',
      },
      {
        status: 'Em preparação',
        quantidade: orderMetrics.inPreparation,
        color: '#0ea5e9',
      },
      {
        status: 'Em transporte',
        quantidade: orderMetrics.shippedOrTransit,
        color: '#f59e0b',
      },
      {
        status: 'Entregue',
        quantidade: orderMetrics.delivered,
        color: '#1b4332',
      },
      {
        status: 'Aguard. Pagamento',
        quantidade: orderMetrics.awaitingPayment,
        color: '#d97706',
      },
      {
        status: 'Cancelado',
        quantidade: orderMetrics.cancelled,
        color: '#e11d48',
      },
    ].filter((s) => s.quantidade > 0);

    const charts = {
      ...baseCharts,
      ordersByStatus:
        ordersByStatus.length > 0 ? ordersByStatus : baseCharts.ordersByStatus,
      topProducts:
        topProducts.length > 0 ? topProducts : baseCharts.topProducts,
      categoryRevenue:
        categoryRevenue.length > 0
          ? categoryRevenue
          : baseCharts.categoryRevenue,
    };

    const orderActivities = allOrders
      .flatMap((o) =>
        o.timeline.slice(0, 1).map((ev) => ({
          id: `act-${o.id}-${ev.id}`,
          user: ev.actor,
          action: `${ev.title} — Pedido ${o.orderNumber}`,
          module: 'Pedidos',
          timestamp: new Date(ev.createdAt).toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          }),
          type: 'order' as const,
        }))
      )
      .slice(0, 4);

    return {
      period,
      metrics,
      charts,
      recentOrders,
      lowStockProducts,
      recentActivities:
        orderActivities.length > 0 ? orderActivities : DEMO_RECENT_ACTIVITIES,
    };
  },

  async getNotifications(): Promise<AdminNotification[]> {
    const finAlerts = FinanceService.getFinancialAlerts().map<AdminNotification>((al) => ({
      id: `notif-${al.id}`,
      title: al.title,
      description: al.description,
      timeAgo: 'Agora (Financeiro)',
      read: false,
      severity: al.severity === 'critical' ? 'warning' : 'info',
      linkTo: `/admin/financeiro?aba=${al.actionTab}`,
    }));
    const secAlerts = UserService.getSecurityAlerts().map<AdminNotification>((al) => ({
      id: `notif-${al.id}`,
      title: al.title,
      description: al.description,
      timeAgo: al.timestamp,
      read: false,
      severity: al.severity === 'critical' ? 'warning' : 'info',
      linkTo: `/admin/usuarios?aba=${al.targetTab}`,
    }));
    return [...secAlerts, ...finAlerts, ...DEMO_ADMIN_NOTIFICATIONS];
  },
};
