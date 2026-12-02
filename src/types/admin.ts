export type AdminPeriodFilter = 'today' | '7d' | '30d' | 'month' | 'year';

export type MetricTrend = 'up' | 'down' | 'neutral';

export type AdminMetricIconKey =
  | 'salesToday'
  | 'monthlyRevenue'
  | 'ordersReceived'
  | 'ordersPending'
  | 'totalCustomers'
  | 'totalProducts'
  | 'lowStock'
  | 'averageTicket';

export interface AdminMetricCard {
  id: string;
  label: string;
  value: string;
  changePercent: string;
  trend: MetricTrend;
  helperText: string;
  icon: AdminMetricIconKey;
  highlightWarning?: boolean;
}

export interface RevenueSeriesPoint {
  label: string;
  faturamento: number;
  meta: number;
}

export interface PeriodSalesPoint {
  label: string;
  pedidos: number;
  vendas: number;
}

export interface MonthlyComparisonPoint {
  mes: string;
  atual: number;
  anterior: number;
}

export interface OrderStatusPoint {
  status: string;
  quantidade: number;
  color: string;
}

export interface TopProductPoint {
  nome: string;
  unidades: number;
  faturamento: number;
}

export interface CategoryRevenuePoint {
  categoria: string;
  faturamento: number;
  participacao: number;
}

export interface AdminChartsBundle {
  revenueSeries: RevenueSeriesPoint[];
  periodSales: PeriodSalesPoint[];
  monthlyComparison: MonthlyComparisonPoint[];
  ordersByStatus: OrderStatusPoint[];
  topProducts: TopProductPoint[];
  categoryRevenue: CategoryRevenuePoint[];
}

export type OrderSituation =
  | 'Aprovado'
  | 'Em separação'
  | 'Em transporte'
  | 'Entregue'
  | 'Pendente'
  | 'Cancelado';

export interface AdminRecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  date: string;
  amount: number;
  paymentMethod: string;
  status: OrderSituation;
}

export interface AdminLowStockItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  currentStock: number;
  minStock: number;
}

export interface AdminActivityItem {
  id: string;
  user: string;
  action: string;
  module: string;
  timestamp: string;
  type: 'order' | 'stock' | 'product' | 'system';
}

export interface AdminNotification {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
  read: boolean;
  severity: 'info' | 'warning' | 'success';
  linkTo: string;
}

export interface AdminDashboardPayload {
  period: AdminPeriodFilter;
  metrics: AdminMetricCard[];
  charts: AdminChartsBundle;
  recentOrders: AdminRecentOrder[];
  lowStockProducts: AdminLowStockItem[];
  recentActivities: AdminActivityItem[];
}
