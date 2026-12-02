import { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  QrCode,
  ShieldAlert,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { formatCentsBRL } from '../../services/installmentCalculator';
import type { PaymentTransactionStatus } from '../../types/payment';

interface PixPaymentProps {
  grossAmountCents: number;
  discountCents: number;
  finalAmountCents: number;
  copyPasteCode: string;
  expiresAt: string;
  instructions: string;
  status: PaymentTransactionStatus;
  onSimulateStatus?: (
    outcome: 'approve' | 'expire' | 'cancel' | 'pending'
  ) => void;
  showSimulatorControls?: boolean;
}

export function PixPayment({
  grossAmountCents,
  discountCents,
  finalAmountCents,
  copyPasteCode,
  expiresAt,
  instructions,
  status,
  onSimulateStatus,
  showSimulatorControls = false,
}: PixPaymentProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyPasteCode);
      setCopied(true);
      showToast('Código Pix demonstrativo copiado!', 'info');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'error');
    }
  };

  const renderStatusBanner = () => {
    if (status === 'Aprovado') {
      return (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
          <div>
            <p className="text-sm font-extrabold">
              Pagamento via Pix Aprovado (Demonstração)
            </p>
            <p className="text-xs text-emerald-700">
              Pedido confirmado e sincronizado com o estoque e histórico do
              cliente.
            </p>
          </div>
        </div>
      );
    }

    if (status === 'Expirado') {
      return (
        <div className="p-4 rounded-2xl bg-stone-100 border border-stone-300 flex items-center gap-3 text-stone-800">
          <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0" />
          <div>
            <p className="text-sm font-extrabold">
              Prazo do Pix Expirado (Demonstração)
            </p>
            <p className="text-xs text-stone-600">
              O tempo de validade deste código demonstrativo venceu. Gere um
              novo pedido ou simule nova tentativa.
            </p>
          </div>
        </div>
      );
    }

    if (status === 'Cancelado') {
      return (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-900">
          <Ban className="w-6 h-6 text-rose-600 shrink-0" />
          <div>
            <p className="text-sm font-extrabold">
              Pagamento Pix Cancelado (Demonstração)
            </p>
            <p className="text-xs text-rose-700">
              Cobrança encerrada e eventuais reservas de estoque liberadas.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-amber-900">
        <Clock className="w-6 h-6 text-amber-700 shrink-0" />
        <div>
          <p className="text-sm font-extrabold">
            Aguardando pagamento via Pix (Demonstração)
          </p>
          <p className="text-xs text-amber-800">
            Validade demonstrativa até{' '}
            {new Date(expiresAt).toLocaleString('pt-BR')}. Nenhuma cobrança
            real será realizada.
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-brand-900" />
          <h3 className="text-sm font-extrabold text-brand-950">
            Pagamento via Pix (Modelo Demonstrativo)
          </h3>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold inline-flex items-center gap-1">
          <ShieldAlert className="w-3.5 h-3.5" />
          Sem valor bancário
        </span>
      </div>

      {renderStatusBanner()}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* QR Code Exclusivamente Ilustrativo */}
        <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-cream-50 border border-stone-200 text-center">
          <div className="w-40 h-40 rounded-xl bg-white border-2 border-dashed border-brand-900/30 flex flex-col items-center justify-center p-3">
            <QrCode className="w-24 h-24 text-brand-900/80" strokeWidth={1.5} />
            <span className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-brand-900">
              QR Code Ilustrativo
            </span>
          </div>
          <p className="text-[11px] text-stone-500 mt-2">
            No ambiente de produção, o QR Code real será gerado pelo gateway
            via backend Laravel.
          </p>
        </div>

        {/* Valores & Copia e Cola */}
        <div className="md:col-span-7 space-y-3">
          <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200/80 space-y-1 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Valor original:</span>
              <span>{formatCentsBRL(grossAmountCents)}</span>
            </div>
            {discountCents > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Desconto no Pix:</span>
                <span>-{formatCentsBRL(discountCents)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold text-brand-950 border-t border-stone-200 pt-1.5">
              <span>Valor a pagar no Pix:</span>
              <span>{formatCentsBRL(finalAmountCents)}</span>
            </div>
          </div>

          {status !== 'Cancelado' && status !== 'Expirado' && (
            <div>
              <label className="block text-[11px] font-bold text-stone-600 mb-1">
                Código Pix Copia e Cola (Demonstração — não válido)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={copyPasteCode}
                  className="flex-1 h-9 px-3 rounded-xl border border-stone-200 bg-stone-50 text-[11px] font-mono text-stone-600"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-9 px-3.5 rounded-xl bg-brand-900 hover:bg-brand-950 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copied ? 'Copiado!' : 'Copiar código'}
                </button>
              </div>
            </div>
          )}

          <p className="text-xs text-stone-600 leading-relaxed">
            {instructions}
          </p>
        </div>
      </div>

      {showSimulatorControls && onSimulateStatus && (
        <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wide">
            Simulador de demonstração Pix:
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSimulateStatus('pending')}
              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-bold cursor-pointer"
            >
              Aguardando
            </button>
            <button
              type="button"
              onClick={() => onSimulateStatus('approve')}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer"
            >
              Simular Aprovado
            </button>
            <button
              type="button"
              onClick={() => onSimulateStatus('expire')}
              className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 text-[11px] font-bold cursor-pointer"
            >
              Simular Expirado
            </button>
            <button
              type="button"
              onClick={() => onSimulateStatus('cancel')}
              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold cursor-pointer"
            >
              Simular Cancelado
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
