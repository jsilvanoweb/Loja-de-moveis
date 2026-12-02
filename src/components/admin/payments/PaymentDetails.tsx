import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  ExternalLink,
  RotateCcw,
  Save,
  TrendingUp,
  User,
} from 'lucide-react';
import { ALLOWED_PAYMENT_TX_TRANSITIONS } from '../../../data/paymentConfig';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type {
  PaymentTransaction,
  PaymentTransactionStatus,
} from '../../../types/payment';
import { BoletoPayment } from '../../payments/BoletoPayment';
import { PixPayment } from '../../payments/PixPayment';
import { PaymentStatus } from './PaymentStatus';
import { PaymentTimeline } from './PaymentTimeline';

interface PaymentDetailsProps {
  transaction: PaymentTransaction;
  isUpdating: boolean;
  onBack: () => void;
  onUpdateStatus: (
    txId: string,
    nextStatus: PaymentTransactionStatus
  ) => void;
  onSaveNotes: (txId: string, notes: string) => void;
  onOpenRefund: (tx: PaymentTransaction) => void;
}

export function PaymentDetails({
  transaction,
  isUpdating,
  onBack,
  onUpdateStatus,
  onSaveNotes,
  onOpenRefund,
}: PaymentDetailsProps) {
  const [notesDraft, setNotesDraft] = useState(transaction.adminNotes);
  const [pendingConfirmStatus, setPendingConfirmStatus] =
    useState<PaymentTransactionStatus | null>(null);

  const allowedTransitions =
    ALLOWED_PAYMENT_TX_TRANSITIONS[transaction.status] ?? [];
  const canRefund =
    transaction.status === 'Aprovado' ||
    transaction.status === 'Parcialmente reembolsado' ||
    transaction.status === 'Em contestação';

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
                {transaction.transactionCode}
              </h2>
              <PaymentStatus status={transaction.status} />
              {transaction.isManual && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
                  Pagamento Manual
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Criada em{' '}
              {new Date(transaction.createdAt).toLocaleString('pt-BR')}
              {transaction.approvedAt
                ? ` • Aprovada em ${new Date(
                    transaction.approvedAt
                  ).toLocaleString('pt-BR')}`
                : ''}{' '}
              • Intermediador: <strong>{transaction.gatewayName}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/admin/pedidos?pedido=${transaction.orderId}`}
            className="h-9 px-3.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5"
          >
            Ver Pedido {transaction.orderNumber}
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          {canRefund && (
            <button
              type="button"
              onClick={() => onOpenRefund(transaction)}
              className="h-9 px-3.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Solicitar Reembolso (Demo)
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Coluna Esquerda 2/3 */}
        <div className="xl:col-span-2 space-y-6">
          {/* Transições de Status */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950">
              Situação da Transação (Separada do Status de Entrega/Pedido)
            </h3>

            {allowedTransitions.length === 0 ? (
              <p className="text-xs text-stone-500">
                Esta transação atingiu estado final ({transaction.status}).
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {allowedTransitions.map((next) => (
                    <button
                      key={next}
                      type="button"
                      disabled={isUpdating}
                      onClick={() => setPendingConfirmStatus(next)}
                      className="px-3 py-1.5 rounded-xl bg-cream-100 hover:bg-brand-900 hover:text-white text-brand-950 text-xs font-bold border border-stone-200 transition-colors"
                    >
                      Alterar para: {next}
                    </button>
                  ))}
                </div>

                {pendingConfirmStatus && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-amber-950">
                      Confirmar alteração de{' '}
                      <strong>{transaction.status}</strong> para{' '}
                      <strong>{pendingConfirmStatus}</strong>? (Sincroniza o
                      pedido relacionado.)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingConfirmStatus(null)}
                        className="h-8 px-3 rounded-lg border border-stone-200 bg-white text-stone-700 font-semibold"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => {
                          onUpdateStatus(transaction.id, pendingConfirmStatus);
                          setPendingConfirmStatus(null);
                        }}
                        className="h-8 px-3 rounded-lg bg-brand-900 text-white font-bold"
                      >
                        Confirmar alteração
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Modelo Pix / Boleto se aplicável */}
          {transaction.pixDemo && (
            <PixPayment
              grossAmountCents={transaction.grossAmountCents}
              discountCents={transaction.discountCents}
              finalAmountCents={transaction.chargedAmountCents}
              copyPasteCode={transaction.pixDemo.copyPasteCode}
              expiresAt={transaction.pixDemo.expiresAt}
              instructions="Cobrança Pix demonstrativa gerada para conferência administrativa."
              status={transaction.status}
            />
          )}

          {transaction.boletoDemo && (
            <BoletoPayment
              amountCents={transaction.chargedAmountCents}
              dueDate={transaction.boletoDemo.dueDate}
              digitableLine={transaction.boletoDemo.digitableLine}
              instructions={transaction.boletoDemo.instructions}
              status={transaction.status}
              orderNumber={transaction.orderNumber}
              customerName={transaction.customerNameSnapshot}
            />
          )}

          {/* Reembolsos */}
          {transaction.refunds.length > 0 && (
            <section className="bg-white rounded-2xl border border-purple-200 p-5 space-y-3 shadow-xs">
              <h3 className="text-sm font-extrabold text-purple-900 flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                Histórico de Reembolsos ({transaction.refunds.length})
              </h3>
              <div className="space-y-2.5">
                {transaction.refunds.map((ref) => (
                  <div
                    key={ref.id}
                    className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-purple-950">
                      <span>
                        Reembolso {ref.type} —{' '}
                        {formatCentsBRL(ref.amountCents)} ({ref.status})
                      </span>
                      <span className="text-[11px] font-medium text-stone-500">
                        {new Date(ref.createdAt).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <p>
                      <strong>Motivo:</strong> {ref.reason}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Solicitado por: {ref.requestedBy}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Linha do Tempo */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950">
              Linha do Tempo da Transação
            </h3>
            <PaymentTimeline events={transaction.timeline} />
          </section>
        </div>

        {/* Coluna Lateral 1/3 */}
        <div className="space-y-6">
          {/* Cliente & Pedido */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                <User className="w-4 h-4 text-brand-800" />
                Cliente & Pedido
              </h3>
              <Link
                to={`/admin/clientes?cliente=${transaction.customerId}`}
                className="font-bold text-brand-900 hover:underline inline-flex items-center gap-1"
              >
                Abrir perfil
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
            <p className="font-bold text-brand-950 text-sm">
              {transaction.customerNameSnapshot}
            </p>
            <p className="text-stone-600">
              Documento: {transaction.customerDocumentSnapshot}
            </p>
            <p className="text-stone-600">
              Pedido vinculado:{' '}
              <Link
                to={`/admin/pedidos?pedido=${transaction.orderId}`}
                className="font-bold text-brand-900 hover:underline"
              >
                {transaction.orderNumber}
              </Link>
            </p>
            {transaction.manualReceiptRef && (
              <p className="text-stone-600">
                Comprovante: <strong>{transaction.manualReceiptRef}</strong>
              </p>
            )}
          </section>

          {/* Separação de Valores (Preparação Financeiro) */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs text-xs">
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-gold-600" />
              Detalhamento Monetário
            </h3>
            <div className="space-y-1.5 text-stone-600">
              <div className="flex justify-between">
                <span>Forma / Parcelamento</span>
                <strong className="text-brand-950">
                  {transaction.methodLabel} ({transaction.installmentsCount}x)
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Valor bruto original</span>
                <span>{formatCentsBRL(transaction.grossAmountCents)}</span>
              </div>
              {transaction.discountCents > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Desconto concedido</span>
                  <span>-{formatCentsBRL(transaction.discountCents)}</span>
                </div>
              )}
              {transaction.surchargeCents > 0 && (
                <div className="flex justify-between text-amber-800">
                  <span>Acréscimos</span>
                  <span>+{formatCentsBRL(transaction.surchargeCents)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-brand-950 border-t border-stone-100 pt-1.5">
                <span>Valor cobrado</span>
                <span>{formatCentsBRL(transaction.chargedAmountCents)}</span>
              </div>
              <div className="flex justify-between">
                <span>Valor efetivamente pago</span>
                <span>{formatCentsBRL(transaction.paidAmountCents)}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>Taxa do intermediador</span>
                <span>-{formatCentsBRL(transaction.feeAmountCents)}</span>
              </div>
              <div className="flex justify-between">
                <span>Valor líquido previsto</span>
                <span>{formatCentsBRL(transaction.netAmountCents)}</span>
              </div>
              {transaction.refundedAmountCents > 0 && (
                <div className="flex justify-between text-purple-700 font-semibold">
                  <span>Valor reembolsado</span>
                  <span>
                    -{formatCentsBRL(transaction.refundedAmountCents)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm font-extrabold text-emerald-800 border-t border-stone-200 pt-2">
                <span>Recebido líquido pela loja</span>
                <span>
                  {formatCentsBRL(transaction.effectiveReceivedCents)}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-cream-50 border border-stone-200/80 text-[11px] text-stone-500 flex items-start gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>
                Estrutura separada para conciliação futura no módulo Financeiro e
                contas a receber.
              </span>
            </div>
          </section>

          {/* Observações Administrativas */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950">
              Observações Administrativas
            </h3>
            <textarea
              rows={4}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              className="w-full rounded-xl border border-stone-200 p-3 text-xs text-brand-950"
            />
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onSaveNotes(transaction.id, notesDraft)}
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
