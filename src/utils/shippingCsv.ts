import type { Shipment } from '../types/shipping';
import { formatCentsBRL } from '../services/installmentCalculator';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildShipmentsCsv(shipments: Shipment[]): string {
  const headers = [
    'Entrega',
    'Pedido',
    'Cliente',
    'Cidade/UF',
    'Endereço',
    'Modalidade',
    'Transportadora/Motorista',
    'Data Prevista',
    'Valor Frete',
    'Custo Entrega',
    'Rastreamento',
    'Situação',
  ];

  const rows = shipments.map((s) => {
    const addr = s.deliveryAddressSnapshot;
    const totalCostCents =
      s.carrierCostCents + s.ownDeliveryCostCents + s.additionalCostCents;
    return [
      s.deliveryCode,
      s.orderNumber,
      s.customerNameSnapshot,
      addr ? `${addr.city}/${addr.state}` : 'Retirada Loja',
      addr
        ? `${addr.street}, ${addr.number} — ${addr.neighborhood}`
        : 'Balcão Showroom',
      s.methodName,
      s.carrierName || s.driverName || 'A definir',
      s.scheduledDate || s.estimatedDate,
      formatCentsBRL(s.freightChargedCents),
      formatCentsBRL(totalCostCents),
      s.trackingCode,
      s.status,
    ];
  });

  const lines = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((r) => r.map(escapeCsvCell).join(';')),
  ];

  return `\uFEFF${lines.join('\r\n')}`;
}
