export type BiSectionTab =
  | 'overview'
  | 'sales'
  | 'revenue'
  | 'products'
  | 'categories'
  | 'customers'
  | 'orders'
  | 'payments'
  | 'inventory'
  | 'suppliers'
  | 'deliveries'
  | 'promotions'
  | 'financial'
  | 'profitability'
  | 'comparison'
  | 'custom';

export type BiPeriodPreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | '90d'
  | 'this_quarter'
  | 'this_year'
  | 'custom';

export interface BiDateRange {
  preset: BiPeriodPreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  daysCount: number;
}

export interface ComparisonDelta {
  currentValue: number;
  previousValue: number;
  deltaAbs: number;
  deltaPercent: number | null; // Null quando não há base anterior válida (> 0)
}

export interface ExecutiveDashboardData {
  range: BiDateRange;
  previousRange: BiDateRange;
  grossRevenue: ComparisonDelta;
  netRevenue: ComparisonDelta;
  totalOrders: ComparisonDelta;
  unitsSold: ComparisonDelta;
  averageTicket: ComparisonDelta;
  grossProfit: ComparisonDelta;
  operatingResult: ComparisonDelta;
  profitMarginPercent: number;
  newCustomersCount: number;
  recurringCustomersCount: number;
  conversionRatePercent: number | null; // Null sem telemetria de sessões
  cancellationRatePercent: number;
  topProducts: {
    productId: string;
    name: string;
    sku: string;
    units: number;
    revenueCents: number;
  }[];
}

export type RfmSegmentGroup =
  | 'Clientes VIP'
  | 'Clientes Recorrentes'
  | 'Novos Clientes'
  | 'Em Risco de Inatividade'
  | 'Clientes Inativos';

export interface CustomerRfmRow {
  customerId: string;
  displayName: string; // Sem expor documento completo ou dados sensíveis
  cityState: string;
  ordersCount: number;
  totalSpentCents: number;
  averageTicketCents: number;
  lastOrderDate?: string;
  daysSinceLastOrder: number | null;
  recencyScore: number;
  frequencyScore: number;
  monetaryScore: number;
  segment: RfmSegmentGroup;
}

export interface BusinessGoalConfig {
  revenueGoalCents: number;
  ordersGoalCount: number;
  profitGoalCents: number;
  marginGoalPercent: number;
  newCustomersGoal: number;
  expenseReductionPercent: number;
  onTimeDeliveryGoalPercent: number;
  inventoryTurnoverGoal: number;
}

export interface BusinessGoalProgress {
  key: keyof BusinessGoalConfig;
  label: string;
  targetDisplay: string;
  currentDisplay: string;
  percentAchieved: number;
  differenceDisplay: string;
  linearProjectionDisplay: string;
}

export interface BusinessAlertItem {
  id: string;
  priority: 'Alta' | 'Média' | 'Informativa';
  indicator: string;
  description: string;
  periodLabel: string;
  identifiedValue: string;
  criteriaUsed: string;
  calculatedFact: string;
  suggestedAnalysis: string;
  targetTab: BiSectionTab;
}

export interface CommercialOpportunityInsight {
  id: string;
  category:
    | 'Combinação de Produtos'
    | 'Categoria em Crescimento'
    | 'Boa Margem / Baixo Giro'
    | 'Risco de Ruptura'
    | 'Movimento / Sazonalidade'
    | 'Desempenho de Campanha';
  title: string;
  evidence: string;
  recommendation: string;
}

export interface BusinessSummaryPrefs {
  visibleCardKeys: string[];
}

export type CustomReportSource =
  | 'orders'
  | 'products'
  | 'categories'
  | 'customers'
  | 'payments'
  | 'deliveries';

export type CustomReportVizType = 'table' | 'bar' | 'line' | 'pie' | 'kpi';

export interface CustomReportConfig {
  id: string;
  name: string;
  description: string;
  source: CustomReportSource;
  metricKey: 'revenue' | 'count' | 'profit' | 'average_ticket' | 'cost';
  dimensionKey: 'category' | 'status' | 'payment_method' | 'channel' | 'month';
  vizType: CustomReportVizType;
  sortDirection: 'desc' | 'asc';
  limit: number;
  updatedAt: string;
}

export interface LaravelBiSyncContract {
  endpoints: Record<string, string>;
  architectureNotes: string[];
}
