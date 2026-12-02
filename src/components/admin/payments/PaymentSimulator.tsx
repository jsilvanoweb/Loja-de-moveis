import { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  FlaskConical,
  Power,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { PaymentTransaction } from '../../../types/payment';
import { PaymentStatus } from './PaymentStatus';

interface PaymentSimulatorProps {
  simulatorEnabled: boolean;
  transactions: PaymentTransaction[];
  isSimulating: boolean;
  onToggleSimulator: (enabled: boolean) => void;
  onSimulate: (
    txId: string,
    outcome:
      | 'approve'
      | 'refuse'
      | 'pending'
      | 'expire'
      | 'cancel'
      | 'refund_total'
      | 'refund_partial'
  ) => void;
}

export function PaymentSimulator({
  simulatorEnabled,
  transactions,
  isSimulating,
  onToggleSimulator,
  onSimulate,
}: PaymentSimulatorProps) {
  const [selectedTxId, setSelectedTxId] = useState(
    () => transactions[0]?.id ?? ''
  );

  const targetTx =
    transactions.find((t) => t.id === selectedTxId) ?? transactions[0];

  return (
    <div className="space-y-5">
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 text-xs text-amber-950">
          <FlaskConical className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-extrabold">
              Simulador de Pagamentos — Ferramenta Exclusiva de Demonstração
            </p>
            <p className="mt-1 text-amber-900">
              Utilize esta ferramenta apenas para testar a integração entre
              Pagamentos, Pedidos, Estoque, Clientes e Dashboard. Desative antes
              de publicar em produção.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleSimulator(!simulatorEnabled)}
          className={`h-10 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-2 shrink-0 border ${
            simulatorEnabled
              ? 'bg-emerald-700 text-white border-emerald-700'
              : 'bg-white text-stone-700 border-stone-300'
          }`}
        >
          <Power className="w-4 h-4" />
          {simulatorEnabled ? 'Simulador Ativo (Demo)' : 'Simulador Desativado'}
        </button>
      </div>

      {!simulatorEnabled ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-stone-500">
          <ShieldAlert className="w-8 h-8 text-stone-300 mx-auto mb-2" />
          O simulador demonstrativo está desativado. Ative o botão acima para
          realizar testes em desenvolvimento.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-5 shadow-xs text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block font-bold text-stone-700 mb-1.5">
                Selecione a transação para simular evento de retorno
              </label>
              <select
                value={targetTx?.id ?? ''}
                onChange={(e) => setSelectedTxId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold text-brand-950 bg-white"
              >
                {transactions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.transactionCode} — Pedido {t.orderNumber} (
                    {formatCentsBRL(t.chargedAmountCents)}) [{t.status}]
                  </option>
                ))}
              </select>
            </div>

            {targetTx && (
              <div className="p-3 rounded-xl bg-cream-50 border border-stone-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-stone-400 block text-[11px]">
                    Estado atual ({targetTx.methodLabel})
                  </span>
                  <strong className="text-brand-950">
                    {targetTx.customerNameSnapshot}
                  </strong>
                </div>
                <PaymentStatus status={targetTx.status} />
              </div>
            )}
          </div>

          {targetTx && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <button
                type="button"
                disabled={isSimulating}
                onClick={() => onSimulate(targetTx.id, 'approve')}
                className="p-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-bold text-left space-y-1 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>Pagamento Aprovado</span>
                </div>
                <p className="text-[11px] font-normal text-emerald-800">
                  Confirma pedido e efetiva estoque (idempotente).
                </p>
              </button>

              <button
                type="button"
                disabled={isSimulating}
                onClick={() => onSimulate(targetTx.id, 'pending')}
                className="p-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-bold text-left space-y-1 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-700" />
                  <span>Pagamento Pendente</span>
                </div>
                <p className="text-[11px] font-normal text-amber-800">
                  Mantém pedido aguardando confirmação.
                </p>
              </button>

              <button
                type="button"
                disabled={isSimulating}
                onClick={() => onSimulate(targetTx.id, 'refuse')}
                className="p-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-900 font-bold text-left space-y-1 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <XCircle className="w-4 h-4 text-rose-700" />
                  <span>Pagamento Recusado</span>
                </div>
                <p className="text-[11px] font-normal text-rose-800">
                  Atualiza pagamento p/ Recusado sem baixar estoque.
                </p>
              </button>

              <button
                type="button"
                disabled={isSimulating}
                onClick={() => onSimulate(targetTx.id, 'expire')}
                className="p-3.5 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-900 font-bold text-left space-y-1 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-stone-700" />
                  <span>Pagamento Expirado</span>
                </div>
                <p className="text-[11px] font-normal text-stone-700">
                  Libera reserva de estoque e cancela pedido.
                </p>
              </button>

              <button
                type="button"
                disabled={isSimulating}
                onClick={() => onSimulate(targetTx.id, 'cancel')}
                className="p-3.5 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 font-bold text-left space-y-1 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <Ban className="w-4 h-4 text-stone-700" />
                  <span>Pagamento Cancelado</span>
                </div>
                <p className="text-[11px] font-normal text-stone-600">
                  Cancela cobrança e devolve reserva ao estoque.
                </p>
              </button>

              <button
                type="button"
                disabled={
                  isSimulating ||
                  targetTx.paidAmountCents - targetTx.refundedAmountCents <= 0
                }
                onClick={() => onSimulate(targetTx.id, 'refund_partial')}
                className="p-3.5 rounded-xl bg-orange-50 hover:bg-orange-100 disabled:opacity-40 border border-orange-200 text-orange-900 font-bold text-left space-y-1 transition-colors"
              >
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4 text-orange-700" />
                  <span>Reembolso Parcial (50%)</span>
                </div>
                <p className="text-[11px] font-normal text-orange-800">
                  Estorna metade do saldo pago (sem alterar estoque).
                </p>
              </button>

              <button
                type="button"
                disabled={
                  isSimulating ||
                  targetTx.paidAmountCents - targetTx.refundedAmountCents <= 0
                }
                onClick={() => onSimulate(targetTx.id, 'refund_total')}
                className="p-3.5 rounded-xl bg-purple-50 hover:bg-purple-100 disabled:opacity-40 border border-purple-200 text-purple-900 font-bold text-left space-y-1 transition-colors sm:col-span-2"
              >
                <div className="flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4 text-purple-700" />
                  <span>Reembolso Total</span>
                </div>
                <p className="text-[11px] font-normal text-purple-800">
                  Estorna 100% do saldo pago preservando histórico original.
                </p>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
