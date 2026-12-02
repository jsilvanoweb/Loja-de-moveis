import type { PaymentMethod, PaymentStatus } from './order';

export type PaymentTransactionStatus =
  | 'Aguardando pagamento'
  | 'Pendente'
  | 'Em processamento'
  | 'Em análise'
  | 'Aprovado'
  | 'Recusado'
  | 'Expirado'
  | 'Cancelado'
  | 'Reembolsado'
  | 'Parcialmente reembolsado'
  | 'Em contestação';

export type StorePaymentMethodCode =
  | 'pix'
  | 'credit_card'
  | 'debit_card'
  | 'boleto'
  | 'cash'
  | 'bank_transfer'
  | 'pickup_payment'
  | 'whatsapp_payment';

export type PaymentGatewayId =
  | 'mercado_pago'
  | 'asaas'
  | 'pagbank'
  | 'stripe'
  | 'manual'
  | 'other_future';

export type GatewayEnvironmentMode = 'demonstracao' | 'sandbox' | 'producao';

export interface PaymentMethodConfig {
  code: StorePaymentMethodCode;
  orderPaymentMethod: PaymentMethod;
  displayName: string;
  description: string;
  enabled: boolean;
  displayOrder: number;
  minAmountCents: number;
  maxAmountCents: number | null;
  discountPercent: number;
  discountFixedCents: number;
  surchargePercent: number;
  surchargeFixedCents: number;
  instructions: string;
  allowInstallments: boolean;
  defaultGatewayId: PaymentGatewayId;
  estimatedFeePercent: number;
}

export interface InstallmentPlanConfig {
  maxInstallments: number;
  interestFreeInstallments: number;
  minInstallmentCents: number;
  monthlyInterestRatePercent: number;
  minOrderCents: number;
  maxOrderCents: number | null;
  enabledMethods: StorePaymentMethodCode[];
}

export interface InstallmentOption {
  installments: number;
  installmentCents: number;
  totalCents: number;
  interestCents: number;
  hasInterest: boolean;
  label: string;
}

export interface CommercialPaymentSettings {
  installmentConfig: InstallmentPlanConfig;
  preventStackedMethodDiscount: boolean;
  showPixDiscountOnCatalog: boolean;
  showInstallmentsOnCatalog: boolean;
  pixExpirationMinutes: number;
  boletoDueDays: number;
  simulatorEnabled: boolean;
  demoModeLabel: string;
}

export interface PaymentGatewayConfig {
  id: PaymentGatewayId;
  name: string;
  shortLabel: string;
  description: string;
  compatibleMethods: StorePaymentMethodCode[];
  environment: GatewayEnvironmentMode;
  activeInDemo: boolean;
  connectionStatus: 'not_connected_demo' | 'configured_backend_pending';
  webhookEndpointHint: string;
  notes: string;
}

export interface PaymentRefundRecord {
  id: string;
  transactionId: string;
  type: 'total' | 'parcial';
  amountCents: number;
  reason: string;
  notes?: string;
  status: 'Solicitado (Demo)' | 'Concluído (Demo)';
  requestedBy: string;
  createdAt: string;
}

export interface PaymentTimelineEvent {
  id: string;
  title: string;
  description: string;
  status?: PaymentTransactionStatus;
  actor: string;
  createdAt: string;
}

export interface PixDemoPayload {
  copyPasteCode: string;
  expiresAt: string;
  discountAppliedCents: number;
  isDemoOnly: true;
}

export interface BoletoDemoPayload {
  digitableLine: string;
  dueDate: string;
  bankName: string;
  instructions: string;
  isDemoOnly: true;
}

export interface CardDemoPayload {
  holderLabel: string;
  maskedLast4: string;
  brandLabel: string;
  isDemoOnly: true;
}

export interface PaymentTransaction {
  id: string;
  transactionCode: string;
  idempotencyKey: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerNameSnapshot: string;
  customerDocumentSnapshot: string;

  methodCode: StorePaymentMethodCode;
  methodLabel: string;
  gatewayId: PaymentGatewayId;
  gatewayName: string;
  environment: GatewayEnvironmentMode;

  isManual: boolean;
  manualReceiptRef?: string;
  responsibleActor?: string;

  grossAmountCents: number;
  discountCents: number;
  surchargeCents: number;
  chargedAmountCents: number;
  paidAmountCents: number;
  feeAmountCents: number;
  netAmountCents: number;
  refundedAmountCents: number;
  effectiveReceivedCents: number;

  installmentsCount: number;
  installmentValueCents: number;

  status: PaymentTransactionStatus;
  createdAt: string;
  approvedAt?: string;
  expiresAt?: string;

  pixDemo?: PixDemoPayload;
  boletoDemo?: BoletoDemoPayload;
  cardDemo?: CardDemoPayload;

  refunds: PaymentRefundRecord[];
  timeline: PaymentTimelineEvent[];
  adminNotes: string;
}

export interface PaymentDashboardMetrics {
  totalReceivedCount: number;
  totalGrossReceivedCents: number;
  todayReceivedCents: number;
  todayCount: number;
  monthReceivedCents: number;
  monthCount: number;
  pendingCount: number;
  pendingCents: number;
  approvedCount: number;
  approvedCents: number;
  refusedCount: number;
  cancelledCount: number;
  refundedCount: number;
  refundedCents: number;
  totalFeesCents: number;
  totalNetReceivedCents: number;
  byMethod: { method: string; amountReais: number; count: number }[];
  byStatus: { status: string; count: number; color: string }[];
  dailySeries: { label: string; bruto: number; liquido: number }[];
}

export interface ManualPaymentInput {
  orderId: string;
  methodCode: StorePaymentMethodCode;
  amountCents: number;
  dateTime: string;
  responsible: string;
  receiptRef?: string;
  notes?: string;
  markAsApproved: boolean;
}

export interface RefundRequestInput {
  type: 'total' | 'parcial';
  amountCents: number;
  reason: string;
  notes?: string;
}

/**
 * Contratos preparados para futura integração com Laravel API + Webhooks reais.
 * Nenhum segredo/token deve transitar pelo frontend.
 */
export interface LaravelCreateChargeRequestContract {
  orderId: string;
  methodCode: StorePaymentMethodCode;
  installmentsCount: number;
  customerSnapshotId: string;
  idempotencyKey: string;
}

export interface LaravelWebhookEventContract {
  provider: PaymentGatewayId;
  eventId: string;
  eventType:
    | 'payment.created'
    | 'payment.approved'
    | 'payment.refused'
    | 'payment.expired'
    | 'payment.cancelled'
    | 'payment.refunded'
    | 'payment.chargeback';
  externalTransactionId: string;
  orderNumber: string;
  paidAmountCents: number;
  feeAmountCents: number;
  receivedAt: string;
  signatureHeaderVerifiedInBackend: boolean;
}

export interface OrderPaymentSyncMapping {
  txStatus: PaymentTransactionStatus;
  orderPaymentStatus: PaymentStatus;
}
