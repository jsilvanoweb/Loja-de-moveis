import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  Clock,
  CreditCard,
  ExternalLink,
  MapPin,
  MessageCircle,
  PackageCheck,
  Printer,
  RotateCcw,
  Save,
  TrendingUp,
  Truck,
  User,
} from 'lucide-react';
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_LIST,
  PAYMENT_STATUS_STYLES,
} from '../../../data/orderConfig';
import { PaymentService } from '../../../services/paymentService';
import { ShippingService } from '../../../services/shippingService';
import type { Order, OrderStatus, PaymentStatus } from '../../../types/order';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface OrderDetailsViewProps {
  order: Order;
  isUpdating: boolean;
  onBack: () => void;
  onUpdateOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onUpdatePaymentStatus: (
    orderId: string,
    nextPaymentStatus: PaymentStatus
  ) => void;
  onSaveNotes: (orderId: string, notes: string) => void;
  onOpenWhatsApp: (order: Order) => void;
  onOpenPrint: (order: Order) => void;
  onOpenCancel: (order: Order) => void;
  onOpenReturn: (order: Order) => void;
}

const STOCK_STATE_LABELS: Record<Order['stockState'], string> = {
  none: 'Sem reserva/baixa registrada',
  reserved: 'Estoque reservado (aguardando confirmação)',
  deducted: 'Baixa definitiva realizada no estoque',
  released: 'Estoque devolvido após cancelamento',
};

export function OrderDetailsView({
  order,
  isUpdating,
  onBack,
  onUpdateOrderStatus,
  onUpdatePaymentStatus,
  onSaveNotes,
  onOpenWhatsApp,
  onOpenPrint,
  onOpenCancel,
  onOpenReturn,
}: OrderDetailsViewProps) {
  const [notesDraft, setNotesDraft] = useState(order.internalNotes);

  const allowedTransitions = ALLOWED_ORDER_TRANSITIONS[order.orderStatus] ?? [];
  const percentDisc = Number(
    ((order.subtotal * order.discountPercent) / 100).toFixed(2)
  );
  const totalDisc = order.discountAmount + percentDisc;
  const canCancel =
    order.orderStatus !== 'Cancelado' && order.orderStatus !== 'Entregue';
  const canReturn = order.orderStatus === 'Entregue';

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-3.5 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-brand-950">
                Pedido {order.orderNumber}
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  ORDER_STATUS_STYLES[order.orderStatus]
                }`}
              >
                {order.orderStatus}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  PAYMENT_STATUS_STYLES[order.paymentStatus]
                }`}
              >
                Pagamento: {order.paymentStatus}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Registrado em{' '}
              {new Date(order.createdAt).toLocaleString('pt-BR')} • Origem:{' '}
              <strong className="text-brand-900">{order.salesOrigin}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenWhatsApp(order)}
            className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => onOpenPrint(order)}
            className="h-9 px-3.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Imprimir / PDF
          </button>
          {canReturn && (
            <button
              type="button"
              onClick={() => onOpenReturn(order)}
              className="h-9 px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Registrar devolução
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={() => onOpenCancel(order)}
              className="h-9 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Ban className="w-4 h-4" />
              Cancelar pedido
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Coluna Esquerda 2/3 */}
        <div className="xl:col-span-2 space-y-6">
          {/* Fluxo de Status Separados (Pedido x Pagamento) */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950">
              Controle de Situação do Pedido e Pagamento
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-cream-50 border border-stone-200/80 space-y-2.5">
                <p className="text-xs font-bold text-brand-950">
                  Avançar situação do pedido
                </p>
                {allowedTransitions.length === 0 ? (
                  <p className="text-xs text-stone-500">
                    Este pedido está em estado final ({order.orderStatus}).
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {allowedTransitions.map((nextStatus) =>
                      nextStatus === 'Cancelado' ? null : (
                        <button
                          key={nextStatus}
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            onUpdateOrderStatus(order.id, nextStatus)
                          }
                          className="px-3 py-1.5 rounded-xl bg-brand-900 hover:bg-brand-950 disabled:opacity-50 text-white text-xs font-bold transition-colors"
                        >
                          Mover para: {nextStatus}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-cream-50 border border-stone-200/80 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-brand-950">
                    Situação do pagamento ({order.paymentMethod})
                  </label>
                  {(() => {
                    const linkedTx =
                      PaymentService.getTransactionsByOrderId(order.id)[0];
                    if (!linkedTx) return null;
                    return (
                      <Link
                        to={`/admin/pagamentos?transacao=${linkedTx.id}`}
                        className="text-[11px] font-bold text-brand-900 hover:underline inline-flex items-center gap-1"
                      >
                        {linkedTx.transactionCode}
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    );
                  })()}
                </div>
                <select
                  value={order.paymentStatus}
                  disabled={isUpdating}
                  onChange={(e) =>
                    onUpdatePaymentStatus(
                      order.id,
                      e.target.value as PaymentStatus
                    )
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-bold text-brand-950"
                >
                  {PAYMENT_STATUS_LIST.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-stone-500">
                  Status financeiro independente do fluxo de separação e envio.
                </p>
              </div>
            </div>

            {order.cancellationReason && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                <strong>Motivo do cancelamento:</strong>{' '}
                {order.cancellationReason}
              </div>
            )}
          </section>

          {/* Itens com Snapshot */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-brand-950">
                Itens do Pedido (Snapshot no momento da venda)
              </h3>
              <span className="text-xs font-semibold text-stone-500">
                {order.itemsCount}{' '}
                {order.itemsCount === 1 ? 'unidade' : 'unidades'}
              </span>
            </div>

            <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.productImage}
                      alt={item.productName}
                      className="w-12 h-12 rounded-lg object-cover border border-stone-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-brand-950 truncate">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        SKU: {item.productSku} • {item.categoryName}
                        {item.variationLabel
                          ? ` • ${item.variationLabel}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-extrabold text-brand-950">
                      {formatCurrencyBRL(item.subtotal)}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {item.quantity}x {formatCurrencyBRL(item.unitPrice)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Entrega */}
            <div className="p-4 rounded-xl bg-cream-50 border border-stone-200/80 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-brand-900 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-brand-950">
                    Modalidade: {order.deliveryType}
                  </p>
                  {(() => {
                    const linkedShip =
                      ShippingService.getShipmentsByOrderId(order.id)[0];
                    if (!linkedShip) return null;
                    return (
                      <Link
                        to={`/admin/entregas?entrega=${linkedShip.id}`}
                        className="mt-1 text-[11px] font-bold text-brand-900 hover:underline inline-flex items-center gap-1"
                      >
                        Logística: {linkedShip.deliveryCode} ({linkedShip.status})
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    );
                  })()}
                  {order.estimatedDeliveryDate && (
                    <p className="text-stone-600 mt-0.5">
                      Previsão:{' '}
                      {new Date(order.estimatedDeliveryDate).toLocaleDateString(
                        'pt-BR'
                      )}
                    </p>
                  )}
                  {order.deliveryNotes && (
                    <p className="text-stone-500 mt-1">
                      Obs.: {order.deliveryNotes}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-900 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-brand-950">
                    Endereço de entrega
                  </p>
                  {order.deliveryAddress ? (
                    <p className="text-stone-600 mt-0.5">
                      {order.deliveryAddress.street},{' '}
                      {order.deliveryAddress.number}
                      {order.deliveryAddress.complement
                        ? ` — ${order.deliveryAddress.complement}`
                        : ''}
                      <br />
                      {order.deliveryAddress.neighborhood} —{' '}
                      {order.deliveryAddress.city}/{order.deliveryAddress.state}{' '}
                      ({order.deliveryAddress.zipCode})
                    </p>
                  ) : (
                    <p className="text-stone-600 mt-0.5">
                      Retirada presencial na loja.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Devoluções registradas */}
          {order.returns.length > 0 && (
            <section className="bg-white rounded-2xl border border-amber-200 p-5 space-y-3 shadow-xs">
              <h3 className="text-sm font-extrabold text-amber-900 flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                Devoluções e Reembolsos Registrados ({order.returns.length})
              </h3>
              <div className="space-y-3">
                {order.returns.map((ret) => (
                  <div
                    key={ret.id}
                    className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between font-bold text-amber-950">
                      <span>
                        Devolução {ret.type} —{' '}
                        {formatCurrencyBRL(ret.refundAmount)}
                      </span>
                      <span className="text-[11px] font-medium text-stone-500">
                        {new Date(ret.createdAt).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-stone-700">
                      <strong>Motivo:</strong> {ret.reason}
                    </p>
                    <p className="text-stone-600">
                      <strong>Itens:</strong>{' '}
                      {ret.items
                        .map((i) => `${i.quantity}x ${i.productName}`)
                        .join(', ')}
                    </p>
                    <p className="text-[11px] font-semibold text-brand-900">
                      {ret.restocked
                        ? 'Estoque reabastecido automaticamente'
                        : 'Sem retorno ao estoque'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Linha do Tempo */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <Clock className="w-4 h-4 text-gold-600" />
              Linha do Tempo do Pedido
            </h3>
            <div className="space-y-3">
              {order.timeline.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start gap-3 border-l-2 border-brand-200 pl-3.5 py-0.5"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-brand-950">
                        {ev.title}
                      </p>
                      <span className="text-[11px] text-stone-400">
                        {new Date(ev.createdAt).toLocaleString('pt-BR')} •{' '}
                        {ev.actor}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {ev.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Coluna Lateral 1/3 */}
        <div className="space-y-6">
          {/* Cliente */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                <User className="w-4 h-4 text-brand-800" />
                Cliente
              </h3>
              <Link
                to={`/admin/clientes?cliente=${order.customerId}`}
                className="text-xs font-bold text-brand-900 hover:underline inline-flex items-center gap-1"
              >
                Abrir perfil
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
            <div className="text-xs space-y-1 text-stone-600">
              <p className="font-bold text-brand-950 text-sm">
                {order.customerNameSnapshot}
              </p>
              <p>Documento: {order.customerDocumentSnapshot}</p>
              <p>Telefone: {order.customerPhoneSnapshot}</p>
              <p>E-mail: {order.customerEmailSnapshot}</p>
            </div>
          </section>

          {/* Resumo Financeiro & Preparo Backend */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-gold-600" />
              Resumo Financeiro
            </h3>
            <div className="space-y-1.5 text-xs text-stone-600">
              <div className="flex justify-between">
                <span>Subtotal produtos</span>
                <span>{formatCurrencyBRL(order.subtotal)}</span>
              </div>
              {totalDisc > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Descontos</span>
                  <span>-{formatCurrencyBRL(totalDisc)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Frete cobrado</span>
                <span>
                  {order.shippingFee > 0
                    ? formatCurrencyBRL(order.shippingFee)
                    : 'Grátis'}
                </span>
              </div>
              {order.surcharges > 0 && (
                <div className="flex justify-between">
                  <span>Acréscimos</span>
                  <span>{formatCurrencyBRL(order.surcharges)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-brand-950 border-t border-stone-200 pt-2">
                <span>Total do pedido</span>
                <span>{formatCurrencyBRL(order.total)}</span>
              </div>
              {(order.appliedCouponCode ||
                order.appliedCampaignName ||
                (order.totalSaved && order.totalSaved > 0)) && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] space-y-0.5">
                  {order.appliedCouponCode && (
                    <p>
                      <strong>Cupom aplicado:</strong> {order.appliedCouponCode}
                    </p>
                  )}
                  {order.appliedCampaignName && (
                    <p>
                      <strong>Campanha:</strong> {order.appliedCampaignName}
                    </p>
                  )}
                  {order.totalSaved && order.totalSaved > 0 && (
                    <p>
                      <strong>Economia total registrada:</strong>{' '}
                      {formatCurrencyBRL(order.totalSaved)}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-cream-50 border border-stone-200/80 space-y-1 text-[11px] text-stone-600">
              <p className="font-bold text-brand-950 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
                Estimativa financeira (futuro Financeiro)
              </p>
              <div className="flex justify-between">
                <span>Taxa estimada ({order.paymentMethod}):</span>
                <span>
                  -{formatCurrencyBRL(order.financialSummary.estimatedPaymentFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>CMV estimado dos itens:</span>
                <span>
                  -
                  {formatCurrencyBRL(order.financialSummary.estimatedCostOfGoods)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-emerald-800 border-t border-stone-200 pt-1">
                <span>Margem líquida estimada:</span>
                <span>
                  {formatCurrencyBRL(order.financialSummary.estimatedProfit)}
                </span>
              </div>
            </div>
          </section>

          {/* Sincronização de Estoque */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-brand-800" />
              Integração com Estoque
            </h3>
            <p className="text-xs text-stone-600">
              {STOCK_STATE_LABELS[order.stockState]}
            </p>
            <Link
              to="/admin/estoque/historico"
              className="text-xs font-bold text-brand-900 hover:underline inline-flex items-center gap-1"
            >
              Ver movimentações no histórico de estoque
              <ExternalLink className="w-3 h-3" />
            </Link>
          </section>

          {/* Observações internas */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950">
              Observações Internas
            </h3>
            <textarea
              rows={4}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              placeholder="Anotações da equipe sobre atendimento, entrega ou negociação..."
              className="w-full rounded-xl border border-stone-200 p-3 text-xs text-brand-950"
            />
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onSaveNotes(order.id, notesDraft)}
              className="w-full h-9 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Salvar observação
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
