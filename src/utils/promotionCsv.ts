import { COUPON_STATUS_LABELS, DISCOUNT_KIND_LABELS } from '../data/promotionConfig';
import { formatCentsBRL } from '../services/installmentCalculator';
import type { Coupon } from '../types/promotion';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCouponsCsv(coupons: Coupon[]): string {
  const headers = [
    'Código',
    'Nome Interno',
    'Tipo',
    'Desconto',
    'Mínimo Compra',
    'Utilizações',
    'Limite',
    'Início',
    'Encerramento',
    'Status',
  ];

  const rows = coupons.map((c) => [
    c.code,
    c.internalName,
    DISCOUNT_KIND_LABELS[c.discountKind],
    c.discountKind === 'fixed'
      ? formatCentsBRL(c.discountValue)
      : c.discountKind === 'free_shipping'
      ? 'Frete Grátis'
      : `${c.discountValue}%`,
    formatCentsBRL(c.minOrderCents),
    c.usageCount,
    c.totalUsageLimit ?? 'Ilimitado',
    `${c.startDate} ${c.startTime}`,
    `${c.endDate} ${c.endTime}`,
    COUPON_STATUS_LABELS[c.status],
  ]);

  const lines = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((r) => r.map(escapeCsvCell).join(';')),
  ];

  return `\uFEFF${lines.join('\r\n')}`;
}
