import type { StorePaymentMethodCode } from './payment';

export type FinanceSectionTab =
  | 'overview'
  | 'cashflow'
  | 'incomes'
  | 'expenses'
  | 'payable'
  | 'receivable'
  | 'accounts'
  | 'cash-register'
  | 'reconciliation'
  | 'transfers'
  | 'cost-centers'
  | 'categories'
  | 'dre'
  | 'profitability'
  | 'reports'
  | 'settings';

export type FinancePeriodPreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | 'this_quarter'
  | 'this_year'
  | 'custom';

export interface FinanceDateRange {
  preset: FinancePeriodPreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export type FinancialAccountType =
  | 'cash_physical'
  | 'checking'
  | 'savings'
  | 'digital_wallet'
  | 'payment_gateway'
  | 'custom';

export interface FinancialAccount {
  id: string;
  name: string;
  type: FinancialAccountType;
  institution: string;
  initialBalanceCents: number;
  startDate: string;
  color: string;
  notes: string;
  status: 'active' | 'inactive';
  isDefaultForOrders?: boolean;
  createdAt: string;
}

export type FinancialCategoryKind = 'income' | 'expense';

export type DreGroupKey =
  | 'gross_revenue'
  | 'deductions'
  | 'cogs'
  | 'commercial_expense'
  | 'admin_expense'
  | 'logistics_expense'
  | 'financial_result'
  | 'taxes'
  | 'other_operational';

export interface FinancialCategory {
  id: string;
  name: string;
  kind: FinancialCategoryKind;
  parentId?: string;
  dreGroup: DreGroupKey;
  color: string;
  active: boolean;
  isSystemDefault: boolean;
}

export interface CostCenter {
  id: string;
  code: string;
  name: string;
  description: string;
  monthlyBudgetCents: number;
  active: boolean;
}

export interface CostCenterSplit {
  costCenterId: string;
  amountCents: number;
  percent: number;
}

export type TransactionEntryType =
  | 'income'
  | 'expense'
  | 'transfer_out'
  | 'transfer_in'
  | 'reversal'
  | 'adjustment';

export type TransactionStatus =
  | 'previsto'
  | 'pendente'
  | 'pago_recebido'
  | 'parcial'
  | 'vencido'
  | 'cancelado'
  | 'estornado';

export type FinanceSourceOrigin =
  | 'manual'
  | 'order'
  | 'payment'
  | 'supplier_purchase'
  | 'shipping'
  | 'promotion'
  | 'cash_register'
  | 'transfer'
  | 'recurring'
  | 'installment'
  | 'refund_reversal';

export interface FinancialTransaction {
  id: string;
  idempotencyKey: string;
  type: TransactionEntryType;
  description: string;
  categoryId: string;
  categoryName: string;
  accountId: string;
  accountName: string;
  costCenterId: string;
  costCenterSplits?: CostCenterSplit[];

  customerId?: string;
  customerName?: string;
  supplierId?: string;
  supplierName?: string;
  orderId?: string;
  orderNumber?: string;
  paymentTransactionId?: string;
  shipmentId?: string;
  transferGroupId?: string;
  parentTransactionId?: string;

  paymentMethodCode: StorePaymentMethodCode | 'outro';
  paymentMethodLabel: string;

  competenceDate: string; // YYYY-MM-DD
  issueDate?: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  settlementDate?: string; // YYYY-MM-DD

  grossAmountCents: number;
  discountCents: number;
  interestCents: number;
  penaltyCents: number;
  feeCents: number;
  netAmountCents: number;
  settledAmountCents: number;

  status: TransactionStatus;
  origin: FinanceSourceOrigin;
  documentNumber?: string;
  referenceCode?: string;
  attachmentName?: string;
  notes?: string;
  isRecurring?: boolean;
  reconciled: boolean;
  createdBy: string;
  createdAt: string;
}

export type PayableStatus =
  | 'Pendente'
  | 'Vencida'
  | 'Parcial'
  | 'Paga'
  | 'Parcelada'
  | 'Renegociada'
  | 'Cancelada';

export interface SettlementMovement {
  id: string;
  date: string;
  amountCents: number;
  discountCents: number;
  interestCents: number;
  penaltyCents: number;
  accountId: string;
  accountName: string;
  methodLabel: string;
  actor: string;
  notes?: string;
  isAdvance?: boolean;
  createdAt: string;
}

export interface AccountPayableRecord {
  id: string;
  idempotencyKey: string;
  description: string;
  categoryId: string;
  categoryName: string;
  supplierId?: string;
  supplierName?: string;
  costCenterId: string;
  accountId: string;
  documentNumber?: string;
  stockPurchaseRef?: string;
  installmentGroupId?: string;
  installmentNumber?: number;
  installmentTotal?: number;

  competenceDate: string;
  issueDate: string;
  dueDate: string;
  originalAmountCents: number;
  paidAmountCents: number;
  pendingAmountCents: number;
  discountCents: number;
  interestCents: number;
  penaltyCents: number;
  status: PayableStatus;
  notes?: string;
  history: SettlementMovement[];
  createdBy: string;
  createdAt: string;
}

export type ReceivableStatus =
  | 'Previsto'
  | 'Pendente'
  | 'Aguardando liquidação'
  | 'Parcial'
  | 'Recebido'
  | 'Vencido'
  | 'Estornado'
  | 'Contestado'
  | 'Cancelado';

export interface AccountReceivableRecord {
  id: string;
  idempotencyKey: string;
  description: string;
  customerId?: string;
  customerName: string;
  orderId?: string;
  orderNumber?: string;
  paymentTransactionId?: string;
  categoryId: string;
  categoryName: string;
  accountId: string;
  methodCode: StorePaymentMethodCode | 'outro';
  methodLabel: string;
  competenceDate: string;
  dueDate: string;
  expectedSettlementDate: string;
  effectiveSettlementDate?: string;

  originalAmountCents: number;
  receivedAmountCents: number;
  pendingAmountCents: number;
  discountCents: number;
  interestCents: number;
  feeCents: number;
  netExpectedCents: number;
  refundedCents: number;
  isSettledInAccount: boolean;
  status: ReceivableStatus;
  notes?: string;
  history: SettlementMovement[];
  createdAt: string;
}

export interface AccountTransferRecord {
  id: string;
  transferGroupId: string;
  fromAccountId: string;
  fromAccountName: string;
  toAccountId: string;
  toAccountName: string;
  amountCents: number;
  feeCents: number;
  date: string;
  description: string;
  notes?: string;
  actor: string;
  createdAt: string;
}

export type CashMovementType =
  | 'opening'
  | 'sale_cash'
  | 'other_in'
  | 'expense_out'
  | 'sangria'
  | 'suprimento'
  | 'adjustment';

export interface CashRegisterMovement {
  id: string;
  type: CashMovementType;
  description: string;
  amountCents: number;
  direction: 'in' | 'out';
  actor: string;
  notes?: string;
  createdAt: string;
}

export interface CashRegisterSession {
  id: string;
  accountId: string;
  accountName: string;
  status: 'open' | 'closed';
  openedAt: string;
  openedBy: string;
  closedAt?: string;
  closedBy?: string;
  initialBalanceCents: number;
  cashSalesCents: number;
  otherIncomesCents: number;
  suppliesCents: number;
  expensesOutCents: number;
  withdrawalsSangriaCents: number;
  expectedBalanceCents: number;
  countedBalanceCents?: number;
  differenceCents?: number;
  closingNotes?: string;
  movements: CashRegisterMovement[];
}

export type RecurrenceFrequency =
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'semiannual'
  | 'annual'
  | 'custom_days';

export interface RecurringRule {
  id: string;
  kind: 'income' | 'expense';
  description: string;
  amountCents: number;
  categoryId: string;
  categoryName: string;
  costCenterId: string;
  accountId: string;
  supplierId?: string;
  customerId?: string;
  startDate: string;
  nextDueDate: string;
  endDate?: string;
  frequency: RecurrenceFrequency;
  customIntervalDays?: number;
  status: 'active' | 'paused' | 'finished';
  generatedPeriodKeys: string[];
}

export interface InstallmentPreviewLine {
  number: number;
  totalCount: number;
  dueDate: string;
  amountCents: number;
}

export interface BankStatementRowDemo {
  id: string;
  date: string;
  description: string;
  amountCents: number;
  direction: 'credit' | 'debit';
  accountId: string;
  matchedTransactionId?: string;
  matchedPaymentCode?: string;
  status: 'conciliado' | 'divergente' | 'pendente';
  divergenceReason?: string;
}

export interface FinancialBudgetConfig {
  monthKey: string; // YYYY-MM
  revenueGoalCents: number;
  profitGoalCents: number;
  expenseLimitCents: number;
  receivableGoalCents: number;
  desiredReserveCents: number;
  categoryBudgets: Record<string, number>; // categoryId -> cents
  costCenterBudgets: Record<string, number>; // costCenterId -> cents
}

export interface FinancialAlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  category:
    | 'overdue_payable'
    | 'upcoming_payable'
    | 'overdue_receivable'
    | 'low_balance'
    | 'over_budget'
    | 'low_margin'
    | 'unreconciled'
    | 'cash_diff'
    | 'negative_projection';
  actionTab: FinanceSectionTab;
}

export interface FinanceAuditLogEntry {
  id: string;
  actor: string;
  timestamp: string;
  actionType: string;
  entityType: string;
  entityId: string;
  previousValueSummary?: string;
  newValueSummary: string;
  reason?: string;
}

export interface FinancialSettingsConfig {
  segmentLabel: string;
  timezone: string;
  defaultOperatingAccountId: string;
  defaultGatewayAccountId: string;
  defaultCashAccountId: string;
  lowMarginThresholdPercent: number;
  nearDueDaysAlert: number;
  demoDisclaimer: string;
  permissionsMatrixPreview: {
    key: string;
    label: string;
    roles: string[];
  }[];
}

export interface FinanceDashboardMetrics {
  availableBalanceCents: number;
  grossRevenueCents: number;
  netRevenueCents: number;
  todayReceiptsCents: number;
  monthReceiptsCents: number;
  accountsReceivableCents: number;
  accountsPayableCents: number;
  monthExpensesCents: number;
  overdueExpensesCents: number;
  cogsCents: number;
  paymentFeesCents: number;
  grossProfitCents: number;
  operatingResultCents: number;
  profitMarginPercent: number;
  projectedBalanceCents: number;
}

export interface DreLineItem {
  code: string;
  label: string;
  amountCents: number;
  percentOfNetRevenue: number;
  isSubtotal?: boolean;
  isNegative?: boolean;
}

export interface ProductProfitabilityRow {
  productId: string;
  sku: string;
  name: string;
  categoryName: string;
  unitsSold: number;
  avgSalePriceCents: number;
  unitCostCents: number;
  revenueCents: number;
  discountsCents: number;
  feesCents: number;
  shippingAllocatedCents: number;
  cogsCents: number;
  grossProfitCents: number;
  contributionMarginCents: number;
  grossMarginPercent: number;
  markupPercent: number;
  belowCost: boolean;
  lowMargin: boolean;
}

export interface LaravelFinanceSyncContract {
  endpoints: Record<string, string>;
  tables: string[];
  securityRules: string[];
}
