import { Copy, MessageCircle, Printer, X } from 'lucide-react';
import { STORE_CONFIG } from '../../../data/storeConfig';
import { useToast } from '../../../contexts/ToastContext';
import type { Order } from '../../../types/order';
import { formatCurrencyBRL } from '../../../utils/formatters';
import { buildWhatsAppUrl } from '../../../utils/whatsapp';

interface OrderPrintModalProps {
  order: Order | null;
  onClose: () => void;
}

export function OrderPrintModal({ order, onClose }: OrderPrintModalProps) {
  const { showToast } = useToast();

  if (!order) return null;

  const percentDisc = Number(
    ((order.subtotal * order.discountPercent) / 100).toFixed(2)
  );
  const totalDisc = order.discountAmount + percentDisc;

  const summaryPlainText = [
    `RESUMO COMERCIAL DO PEDIDO ${order.orderNumber} (NÃO É NOTA FISCAL)`,
    `${STORE_CONFIG.name} — ${STORE_CONFIG.phone}`,
    `Data: ${new Date(order.createdAt).toLocaleString('pt-BR')}`,
    `Cliente: ${order.customerNameSnapshot} (${order.customerDocumentSnapshot})`,
    `Telefone: ${order.customerPhoneSnapshot}`,
    `Entrega: ${order.deliveryType}${
      order.deliveryAddress
        ? ` — ${order.deliveryAddress.street}, ${order.deliveryAddress.number}, ${order.deliveryAddress.neighborhood}, ${order.deliveryAddress.city}/${order.deliveryAddress.state}`
        : ' (Retirada na loja)'
    }`,
    '',
    'ITENS:',
    ...order.items.map(
      (i) =>
        `- ${i.quantity}x ${i.productName}${
          i.variationLabel ? ` (${i.variationLabel})` : ''
        } | ${formatCurrencyBRL(i.unitPrice)} = ${formatCurrencyBRL(i.subtotal)}`
    ),
    '',
    `Subtotal: ${formatCurrencyBRL(order.subtotal)}`,
    totalDisc > 0 ? `Descontos: -${formatCurrencyBRL(totalDisc)}` : '',
    `Frete: ${
      order.shippingFee > 0 ? formatCurrencyBRL(order.shippingFee) : 'Grátis'
    }`,
    order.surcharges > 0
      ? `Acréscimos: ${formatCurrencyBRL(order.surcharges)}`
      : '',
    `TOTAL: ${formatCurrencyBRL(order.total)}`,
    `Pagamento: ${order.paymentMethod} (${order.paymentStatus})`,
    `Situação do pedido: ${order.orderStatus}`,
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryPlainText);
      showToast('Resumo do pedido copiado para a área de transferência.', 'success');
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-stone-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Toolbar não impressa */}
        <div className="px-5 py-3.5 bg-brand-950 text-white flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div>
            <h3 className="text-sm font-bold">
              Comprovante Comercial — {order.orderNumber}
            </h3>
            <p className="text-[11px] text-white/70">
              Documento auxiliar interno (não substitui NF-e)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar
            </button>
            <a
              href={buildWhatsAppUrl(order.customerPhoneSnapshot, summaryPlainText)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-8 px-3 rounded-lg bg-gold-500 text-brand-950 hover:bg-gold-400 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / Salvar PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Corpo imprimível */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-xs text-stone-700">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-stone-200 pb-5">
            <div>
              <p className="text-lg font-extrabold text-brand-950 tracking-tight">
                {STORE_CONFIG.name}
              </p>
              <p className="text-stone-500">{STORE_CONFIG.tagline}</p>
              <p className="text-stone-500 mt-1">{STORE_CONFIG.address}</p>
              <p className="text-stone-500">
                CNPJ: {STORE_CONFIG.cnpj} • Tel: {STORE_CONFIG.phone}
              </p>
            </div>
            <div className="sm:text-right">
              <span className="inline-block px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wide mb-2">
                Resumo Comercial • Não é Nota Fiscal
              </span>
              <p className="text-base font-extrabold text-brand-950">
                Pedido {order.orderNumber}
              </p>
              <p className="text-stone-500">
                Emissão:{' '}
                {new Date(order.createdAt).toLocaleString('pt-BR')}
              </p>
              <p className="text-stone-500">Origem: {order.salesOrigin}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-cream-50 rounded-xl p-4 border border-stone-200/80">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                Dados do Cliente
              </p>
              <p className="font-bold text-brand-950 mt-1">
                {order.customerNameSnapshot}
              </p>
              <p>Doc.: {order.customerDocumentSnapshot}</p>
              <p>Tel.: {order.customerPhoneSnapshot}</p>
              <p>E-mail: {order.customerEmailSnapshot}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                Entrega ({order.deliveryType})
              </p>
              {order.deliveryAddress ? (
                <p className="mt-1">
                  {order.deliveryAddress.street}, {order.deliveryAddress.number}
                  {order.deliveryAddress.complement
                    ? ` — ${order.deliveryAddress.complement}`
                    : ''}
                  <br />
                  {order.deliveryAddress.neighborhood} —{' '}
                  {order.deliveryAddress.city}/{order.deliveryAddress.state}
                  <br />
                  CEP: {order.deliveryAddress.zipCode}
                </p>
              ) : (
                <p className="mt-1 font-semibold text-brand-900">
                  Retirada presencial na loja física.
                </p>
              )}
              {order.estimatedDeliveryDate && (
                <p className="mt-1 text-stone-500">
                  Previsão:{' '}
                  {new Date(order.estimatedDeliveryDate).toLocaleDateString(
                    'pt-BR'
                  )}
                </p>
              )}
            </div>
          </div>

          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] uppercase text-stone-500">
                <th className="py-2 text-left">Produto</th>
                <th className="py-2 text-center">Qtd.</th>
                <th className="py-2 text-right">Unitário</th>
                <th className="py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-brand-950">
                      {item.productName}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      SKU: {item.productSku}
                      {item.variationLabel ? ` • ${item.variationLabel}` : ''}
                    </p>
                  </td>
                  <td className="py-2.5 text-center font-semibold">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 text-right">
                    {formatCurrencyBRL(item.unitPrice)}
                  </td>
                  <td className="py-2.5 text-right font-bold text-brand-950">
                    {formatCurrencyBRL(item.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-col sm:flex-row justify-between gap-4 border-t border-stone-200 pt-4">
            <div className="space-y-1">
              <p>
                <strong>Pagamento:</strong> {order.paymentMethod} (
                {order.paymentStatus})
              </p>
              <p>
                <strong>Situação do pedido:</strong> {order.orderStatus}
              </p>
              {order.deliveryNotes && (
                <p className="text-stone-500">
                  <strong>Obs. entrega:</strong> {order.deliveryNotes}
                </p>
              )}
            </div>
            <div className="sm:w-64 space-y-1.5">
              <div className="flex justify-between">
                <span>Subtotal dos produtos:</span>
                <span>{formatCurrencyBRL(order.subtotal)}</span>
              </div>
              {totalDisc > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Descontos:</span>
                  <span>-{formatCurrencyBRL(totalDisc)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Frete:</span>
                <span>
                  {order.shippingFee > 0
                    ? formatCurrencyBRL(order.shippingFee)
                    : 'Grátis'}
                </span>
              </div>
              {order.surcharges > 0 && (
                <div className="flex justify-between">
                  <span>Acréscimos:</span>
                  <span>{formatCurrencyBRL(order.surcharges)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-brand-950 border-t border-stone-200 pt-2">
                <span>TOTAL DO PEDIDO:</span>
                <span>{formatCurrencyBRL(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
