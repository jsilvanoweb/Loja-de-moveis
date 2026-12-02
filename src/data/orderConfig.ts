import type {
  DeliveryType,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  SalesOrigin,
} from '../types/order';
import { STORE_CONFIG } from './storeConfig';
import { formatCurrencyBRL } from '../utils/formatters';

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'Aguardando pagamento',
  'Confirmado',
  'Em preparação',
  'Pronto para retirada',
  'Enviado',
  'Em transporte',
  'Entregue',
  'Cancelado',
];

export const PAYMENT_STATUS_LIST: PaymentStatus[] = [
  'Pendente',
  'Em análise',
  'Aprovado',
  'Recusado',
  'Cancelado',
  'Reembolsado',
  'Parcialmente reembolsado',
];

export const ORDER_MODULE_CONFIG = {
  orderNumberPrefix: '#ML-',
  paymentMethods: [
    'Pix',
    'Cartão de crédito',
    'Cartão de débito',
    'Dinheiro',
    'Boleto',
    'Transferência bancária',
    'Pagamento na retirada',
    'Pagamento pelo WhatsApp',
    'Outros',
  ] as PaymentMethod[],
  deliveryTypes: [
    'Entrega própria',
    'Transportadora',
    'Retirada na loja',
  ] as DeliveryType[],
  salesOrigins: [
    'Loja virtual',
    'WhatsApp',
    'Venda presencial',
    'Venda manual pelo painel',
    'Instagram',
    'Outros canais',
  ] as SalesOrigin[],
  estimatedFeeRates: {
    Pix: 0.009,
    'Cartão de crédito': 0.039,
    'Cartão de débito': 0.019,
    Dinheiro: 0,
    Boleto: 0.015,
    'Transferência bancária': 0,
    'Pagamento na retirada': 0,
    'Pagamento pelo WhatsApp': 0.01,
    Outros: 0.02,
  } as Record<PaymentMethod, number>,
};

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  'Aguardando pagamento': 'bg-amber-50 text-amber-800 border-amber-200',
  Confirmado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Em preparação': 'bg-sky-50 text-sky-700 border-sky-200',
  'Pronto para retirada': 'bg-purple-50 text-purple-800 border-purple-200',
  Enviado: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'Em transporte': 'bg-orange-50 text-orange-800 border-orange-200',
  Entregue: 'bg-brand-50 text-brand-900 border-brand-200',
  Cancelado: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  Pendente: 'bg-amber-50 text-amber-800 border-amber-200',
  'Em análise': 'bg-sky-50 text-sky-700 border-sky-200',
  Aprovado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Recusado: 'bg-rose-50 text-rose-700 border-rose-200',
  Cancelado: 'bg-stone-100 text-stone-600 border-stone-200',
  Reembolsado: 'bg-purple-50 text-purple-800 border-purple-200',
  'Parcialmente reembolsado': 'bg-orange-50 text-orange-800 border-orange-200',
};

/**
 * Transições válidas entre situações do pedido para impedir fluxos incoerentes.
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  'Aguardando pagamento': ['Confirmado', 'Cancelado'],
  Confirmado: ['Em preparação', 'Pronto para retirada', 'Enviado', 'Cancelado'],
  'Em preparação': ['Pronto para retirada', 'Enviado', 'Em transporte', 'Cancelado'],
  'Pronto para retirada': ['Entregue', 'Cancelado'],
  Enviado: ['Em transporte', 'Entregue', 'Cancelado'],
  'Em transporte': ['Entregue', 'Cancelado'],
  Entregue: [],
  Cancelado: [],
};

export function buildOrderWhatsAppTemplates(order: Order) {
  const firstName = order.customerNameSnapshot.split(' ')[0];
  const itemsText = order.items
    .map(
      (i) =>
        `• ${i.quantity}x ${i.productName}${i.variationLabel ? ` (${i.variationLabel})` : ''} — ${formatCurrencyBRL(i.subtotal)}`
    )
    .join('\n');

  return [
    {
      id: 'confirm',
      label: 'Confirmação de pedido',
      text: `Olá, ${firstName}! Seu pedido ${order.orderNumber} na ${STORE_CONFIG.name} foi confirmado no valor de ${formatCurrencyBRL(order.total)}. Estamos cuidando de tudo para você!`,
    },
    {
      id: 'summary',
      label: 'Resumo da compra',
      text: `Resumo do Pedido ${order.orderNumber} — ${STORE_CONFIG.name}\n\n${itemsText}\n\nTotal: ${formatCurrencyBRL(order.total)}\nPagamento: ${order.paymentMethod} (${order.paymentStatus})\nEntrega: ${order.deliveryType}`,
    },
    {
      id: 'pending',
      label: 'Pagamento pendente',
      text: `Olá, ${firstName}! Identificamos que o pedido ${order.orderNumber} (${formatCurrencyBRL(order.total)}) ainda está aguardando pagamento via ${order.paymentMethod}. Precisa de ajuda para concluir?`,
    },
    {
      id: 'shipped',
      label: 'Pedido enviado',
      text: `Boas notícias, ${firstName}! O pedido ${order.orderNumber} já foi enviado via ${order.deliveryType}. Em breve estará com você!`,
    },
    {
      id: 'pickup',
      label: 'Disponível para retirada',
      text: `Olá, ${firstName}! Seu pedido ${order.orderNumber} está pronto para retirada na ${STORE_CONFIG.name} (${STORE_CONFIG.address}).`,
    },
    {
      id: 'delivered',
      label: 'Pedido entregue',
      text: `Olá, ${firstName}! Consta que seu pedido ${order.orderNumber} foi entregue. Esperamos que você aproveite muito sua compra na ${STORE_CONFIG.name}!`,
    },
  ];
}
