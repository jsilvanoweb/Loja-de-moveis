import type { PaymentTransaction } from '../types/payment';
import { formatCentsBRL } from '../services/installmentCalculator';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPaymentsCsv(transactions: PaymentTransaction[]): string {
  const headers = [
    'Transação',
    'Pedido',
    'Cliente',
    'Documento',
    'Forma Pagamento',
    'Intermediador',
    'Valor Bruto',
    'Descontos',
    'Acréscimos',
    'Taxa Operação',
    'Valor Líquido',
    'Reembolsado',
    'Parcelas',
    'Data/Hora',
    'Situação',
  ];

  const rows = transactions.map((t) => [
    t.transactionCode,
    t.orderNumber,
    t.customerNameSnapshot,
    t.customerDocumentSnapshot,
    t.methodLabel,
    t.gatewayName,
    formatCentsBRL(t.grossAmountCents),
    formatCentsBRL(t.discountCents),
    formatCentsBRL(t.surchargeCents),
    formatCentsBRL(t.feeAmountCents),
    formatCentsBRL(t.netAmountCents),
    formatCentsBRL(t.refundedAmountCents),
    `${t.installmentsCount}x`,
    t.createdAt.replace('T', ' '),
    t.status,
  ]);

  const lines = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((r) => r.map(escapeCsvCell).join(';')),
  ];

  return `\uFEFF${lines.join('\r\n')}`;
}
