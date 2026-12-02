import type { Order } from '../types/order';
import { formatCurrencyBRL } from './formatters';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildOrdersCsv(orders: Order[]): string {
  const headers = [
    'Pedido',
    'Cliente',
    'Documento',
    'Data/Hora',
    'Qtd. Itens',
    'Subtotal',
    'Desconto (R$)',
    'Desconto (%)',
    'Frete',
    'Acréscimos',
    'Total',
    'Forma Pagamento',
    'Situação Pagamento',
    'Situação Pedido',
    'Entrega',
    'Origem Venda',
  ];

  const rows = orders.map((o) => [
    o.orderNumber,
    o.customerNameSnapshot,
    o.customerDocumentSnapshot,
    o.createdAt.replace('T', ' '),
    o.itemsCount,
    formatCurrencyBRL(o.subtotal),
    formatCurrencyBRL(o.discountAmount),
    `${o.discountPercent}%`,
    formatCurrencyBRL(o.shippingFee),
    formatCurrencyBRL(o.surcharges),
    formatCurrencyBRL(o.total),
    o.paymentMethod,
    o.paymentStatus,
    o.orderStatus,
    o.deliveryType,
    o.salesOrigin,
  ]);

  const lines = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((r) => r.map(escapeCsvCell).join(';')),
  ];

  return `\uFEFF${lines.join('\r\n')}`;
}
