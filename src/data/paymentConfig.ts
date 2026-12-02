import type {
  CommercialPaymentSettings,
  PaymentGatewayConfig,
  PaymentGatewayId,
  PaymentMethodConfig,
  PaymentTransactionStatus,
  StorePaymentMethodCode,
} from '../types/payment';
import type { PaymentMethod, PaymentStatus } from '../types/order';

export const PAYMENT_TX_STATUS_LIST: PaymentTransactionStatus[] = [
  'Aguardando pagamento',
  'Pendente',
  'Em processamento',
  'Em análise',
  'Aprovado',
  'Recusado',
  'Expirado',
  'Cancelado',
  'Reembolsado',
  'Parcialmente reembolsado',
  'Em contestação',
];

export const PAYMENT_TX_STATUS_STYLES: Record<PaymentTransactionStatus, string> = {
  'Aguardando pagamento': 'bg-amber-50 text-amber-800 border-amber-200',
  Pendente: 'bg-yellow-50 text-yellow-800 border-yellow-200',
  'Em processamento': 'bg-sky-50 text-sky-700 border-sky-200',
  'Em análise': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Aprovado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Recusado: 'bg-rose-50 text-rose-700 border-rose-200',
  Expirado: 'bg-stone-100 text-stone-700 border-stone-300',
  Cancelado: 'bg-stone-100 text-stone-600 border-stone-200',
  Reembolsado: 'bg-purple-50 text-purple-800 border-purple-200',
  'Parcialmente reembolsado': 'bg-orange-50 text-orange-800 border-orange-200',
  'Em contestação': 'bg-red-50 text-red-800 border-red-300',
};

export const PAYMENT_TX_STATUS_COLORS: Record<PaymentTransactionStatus, string> = {
  'Aguardando pagamento': '#d97706',
  Pendente: '#eab308',
  'Em processamento': '#0284c7',
  'Em análise': '#4f46e5',
  Aprovado: '#10b981',
  Recusado: '#e11d48',
  Expirado: '#78716c',
  Cancelado: '#a8a29e',
  Reembolsado: '#9333ea',
  'Parcialmente reembolsado': '#ea580c',
  'Em contestação': '#dc2626',
};

/**
 * Regras de transição entre situações de pagamento para impedir fluxos incoerentes.
 */
export const ALLOWED_PAYMENT_TX_TRANSITIONS: Record<
  PaymentTransactionStatus,
  PaymentTransactionStatus[]
> = {
  'Aguardando pagamento': [
    'Pendente',
    'Em processamento',
    'Em análise',
    'Aprovado',
    'Recusado',
    'Expirado',
    'Cancelado',
  ],
  Pendente: [
    'Em processamento',
    'Em análise',
    'Aprovado',
    'Recusado',
    'Expirado',
    'Cancelado',
  ],
  'Em processamento': [
    'Em análise',
    'Aprovado',
    'Recusado',
    'Cancelado',
  ],
  'Em análise': ['Aprovado', 'Recusado', 'Cancelado'],
  Aprovado: ['Parcialmente reembolsado', 'Reembolsado', 'Em contestação'],
  Recusado: ['Aguardando pagamento', 'Pendente', 'Cancelado'],
  Expirado: ['Aguardando pagamento', 'Cancelado'],
  Cancelado: [],
  Reembolsado: [],
  'Parcialmente reembolsado': ['Reembolsado', 'Em contestação'],
  'Em contestação': ['Aprovado', 'Reembolsado', 'Cancelado'],
};

export function mapTxStatusToOrderPaymentStatus(
  status: PaymentTransactionStatus
): PaymentStatus {
  switch (status) {
    case 'Aguardando pagamento':
    case 'Pendente':
      return 'Pendente';
    case 'Em processamento':
    case 'Em análise':
    case 'Em contestação':
      return 'Em análise';
    case 'Aprovado':
      return 'Aprovado';
    case 'Recusado':
      return 'Recusado';
    case 'Expirado':
    case 'Cancelado':
      return 'Cancelado';
    case 'Reembolsado':
      return 'Reembolsado';
    case 'Parcialmente reembolsado':
      return 'Parcialmente reembolsado';
  }
}

export function mapOrderPaymentMethodToCode(
  method: PaymentMethod
): StorePaymentMethodCode {
  switch (method) {
    case 'Pix':
      return 'pix';
    case 'Cartão de crédito':
      return 'credit_card';
    case 'Cartão de débito':
      return 'debit_card';
    case 'Boleto':
      return 'boleto';
    case 'Dinheiro':
      return 'cash';
    case 'Transferência bancária':
      return 'bank_transfer';
    case 'Pagamento na retirada':
      return 'pickup_payment';
    case 'Pagamento pelo WhatsApp':
      return 'whatsapp_payment';
    default:
      return 'pix';
  }
}

export const INITIAL_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    code: 'pix',
    orderPaymentMethod: 'Pix',
    displayName: 'Pix à vista',
    description: 'Aprovação instantânea em ambiente demonstrativo com desconto à vista.',
    enabled: true,
    displayOrder: 1,
    minAmountCents: 1000,
    maxAmountCents: null,
    discountPercent: 5,
    discountFixedCents: 0,
    surchargePercent: 0,
    surchargeFixedCents: 0,
    instructions:
      'Utilize o QR Code ilustrativo ou o código Copia e Cola de demonstração. Nenhuma cobrança real será efetuada.',
    allowInstallments: false,
    defaultGatewayId: 'mercado_pago',
    estimatedFeePercent: 0.9,
  },
  {
    code: 'credit_card',
    orderPaymentMethod: 'Cartão de crédito',
    displayName: 'Cartão de Crédito',
    description: 'Parcelamento em até 10x sem juros no demonstrativo.',
    enabled: true,
    displayOrder: 2,
    minAmountCents: 2000,
    maxAmountCents: null,
    discountPercent: 0,
    discountFixedCents: 0,
    surchargePercent: 0,
    surchargeFixedCents: 0,
    instructions:
      'Tela ilustrativa preparada para tokenização segura via gateway no backend Laravel.',
    allowInstallments: true,
    defaultGatewayId: 'mercado_pago',
    estimatedFeePercent: 3.9,
  },
  {
    code: 'debit_card',
    orderPaymentMethod: 'Cartão de débito',
    displayName: 'Cartão de Débito',
    description: 'Pagamento à vista no débito (maquininha ou futuro checkout).',
    enabled: true,
    displayOrder: 3,
    minAmountCents: 1000,
    maxAmountCents: null,
    discountPercent: 2,
    discountFixedCents: 0,
    surchargePercent: 0,
    surchargeFixedCents: 0,
    instructions:
      'Disponível em atendimento presencial ou integração futura de débito online.',
    allowInstallments: false,
    defaultGatewayId: 'pagbank',
    estimatedFeePercent: 1.9,
  },
  {
    code: 'boleto',
    orderPaymentMethod: 'Boleto',
    displayName: 'Boleto Bancário',
    description: 'Compensação em até 2 dias úteis em ambiente real.',
    enabled: true,
    displayOrder: 4,
    minAmountCents: 5000,
    maxAmountCents: 2500000,
    discountPercent: 3,
    discountFixedCents: 0,
    surchargePercent: 0,
    surchargeFixedCents: 0,
    instructions:
      'O boleto gerado nesta etapa é exclusivamente ilustrativo e possui linha digitável inválida.',
    allowInstallments: false,
    defaultGatewayId: 'asaas',
    estimatedFeePercent: 1.5,
  },
  {
    code: 'bank_transfer',
    orderPaymentMethod: 'Transferência bancária',
    displayName: 'Transferência Bancária (TED/DOC)',
    description: 'Transferência direta mediante envio do comprovante.',
    enabled: true,
    displayOrder: 5,
    minAmountCents: 5000,
    maxAmountCents: null,
    discountPercent: 4,
    discountFixedCents: 0,
    surchargePercent: 0,
    surchargeFixedCents: 0,
    instructions:
      'Os dados bancários institucionais serão exibidos após confirmação no backend.',
    allowInstallments: false,
    defaultGatewayId: 'manual',
    estimatedFeePercent: 0,
  },
  {
    code: 'cash',
    orderPaymentMethod: 'Dinheiro',
    displayName: 'Dinheiro',
    description: 'Pagamento em espécie na loja ou entrega local.',
    enabled: true,
    displayOrder: 6,
    minAmountCents: 100,
    maxAmountCents: 1000000,
    discountPercent: 5,
    discountFixedCents: 0,
    surchargePercent: 0,
    surchargeFixedCents: 0,
    instructions: 'Pagamento presencial sujeito a conferência no recebimento.',
    allowInstallments: false,
    defaultGatewayId: 'manual',
    estimatedFeePercent: 0,
  },
  {
    code: 'pickup_payment',
    orderPaymentMethod: 'Pagamento na retirada',
    displayName: 'Pagamento na Retirada',
    description: 'Pague ao retirar o produto diretamente na loja física.',
    enabled: true,
    displayOrder: 7,
    minAmountCents: 1000,
    maxAmountCents: null,
    discountPercent: 3,
    discountFixedCents: 0,
    surchargePercent: 0,
    surchargeFixedCents: 0,
    instructions:
      'Apresente o número do pedido no balcão da loja física dentro do prazo combinado.',
    allowInstallments: true,
    defaultGatewayId: 'manual',
    estimatedFeePercent: 0,
  },
  {
    code: 'whatsapp_payment',
    orderPaymentMethod: 'Pagamento pelo WhatsApp',
    displayName: 'Combinar pelo WhatsApp',
    description: 'Atendimento consultivo com link de pagamento ou entrada combinada.',
    enabled: true,
    displayOrder: 8,
    minAmountCents: 1000,
    maxAmountCents: null,
    discountPercent: 0,
    discountFixedCents: 0,
    surchargePercent: 0,
    surchargeFixedCents: 0,
    instructions:
      'Nossa equipe entrará em contato pelo WhatsApp oficial para concluir a negociação.',
    allowInstallments: true,
    defaultGatewayId: 'manual',
    estimatedFeePercent: 1.0,
  },
];

export const INITIAL_COMMERCIAL_PAYMENT_SETTINGS: CommercialPaymentSettings = {
  installmentConfig: {
    maxInstallments: 12,
    interestFreeInstallments: 10,
    minInstallmentCents: 5000,
    monthlyInterestRatePercent: 1.99,
    minOrderCents: 5000,
    maxOrderCents: null,
    enabledMethods: ['credit_card', 'pickup_payment', 'whatsapp_payment'],
  },
  preventStackedMethodDiscount: true,
  showPixDiscountOnCatalog: true,
  showInstallmentsOnCatalog: true,
  pixExpirationMinutes: 30,
  boletoDueDays: 3,
  simulatorEnabled: true,
  demoModeLabel: 'Ambiente Demonstrativo (Sem cobrança real)',
};

export const INITIAL_PAYMENT_GATEWAYS: PaymentGatewayConfig[] = [
  {
    id: 'mercado_pago',
    name: 'Mercado Pago',
    shortLabel: 'MP',
    description:
      'Intermediador completo para Pix, Cartão de Crédito com tokenização e Checkout Transparente.',
    compatibleMethods: ['pix', 'credit_card', 'debit_card', 'boleto'],
    environment: 'demonstracao',
    activeInDemo: true,
    connectionStatus: 'not_connected_demo',
    webhookEndpointHint: '/api/webhooks/payments/mercado-pago',
    notes:
      'Credenciais e Access Token deverão ser configurados exclusivamente no .env / painel seguro do backend Laravel.',
  },
  {
    id: 'asaas',
    name: 'Asaas',
    shortLabel: 'AS',
    description:
      'Especializado em boletos registrados, Pix automatizado, cobranças recorrentes e régua de avisos.',
    compatibleMethods: ['boleto', 'pix', 'credit_card'],
    environment: 'demonstracao',
    activeInDemo: true,
    connectionStatus: 'not_connected_demo',
    webhookEndpointHint: '/api/webhooks/payments/asaas',
    notes: 'Preparado para API v3 do Asaas com validação de token de webhook no Laravel.',
  },
  {
    id: 'pagbank',
    name: 'PagBank (PagSeguro)',
    shortLabel: 'PB',
    description:
      'Suporte a cartão de crédito, débito online, Pix e integração multicanal.',
    compatibleMethods: ['credit_card', 'debit_card', 'pix', 'boleto'],
    environment: 'demonstracao',
    activeInDemo: true,
    connectionStatus: 'not_connected_demo',
    webhookEndpointHint: '/api/webhooks/payments/pagbank',
    notes: 'Chaves públicas/privadas gerenciadas exclusivamente no servidor backend.',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    shortLabel: 'ST',
    description:
      'Plataforma internacional para cartões com Stripe Elements / PaymentIntents e webhooks assinados.',
    compatibleMethods: ['credit_card'],
    environment: 'demonstracao',
    activeInDemo: false,
    connectionStatus: 'not_connected_demo',
    webhookEndpointHint: '/api/webhooks/payments/stripe',
    notes: 'Requer validação de assinatura Stripe-Signature no backend PHP/Laravel.',
  },
  {
    id: 'other_future',
    name: 'Outros Intermediadores Futuros',
    shortLabel: 'API',
    description:
      'Slot extensível para Pagar.me, Cielo, Rede, Stone ou gateways regionais conforme o segmento do lojista.',
    compatibleMethods: ['pix', 'credit_card', 'debit_card', 'boleto'],
    environment: 'demonstracao',
    activeInDemo: false,
    connectionStatus: 'configured_backend_pending',
    webhookEndpointHint: '/api/webhooks/payments/custom',
    notes: 'Arquitetura multi-tenant preparada para provedores plugáveis no Laravel.',
  },
];

export const GATEWAY_DISPLAY_NAMES: Record<PaymentGatewayId, string> = {
  mercado_pago: 'Mercado Pago (Demo)',
  asaas: 'Asaas (Demo)',
  pagbank: 'PagBank (Demo)',
  stripe: 'Stripe (Demo)',
  manual: 'Registro Manual / Loja',
  other_future: 'Provedor Futuro',
};
