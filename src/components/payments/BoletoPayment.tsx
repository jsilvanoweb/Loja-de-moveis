import { useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Eye,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { formatCentsBRL } from '../../services/installmentCalculator';
import type { PaymentTransactionStatus } from '../../types/payment';

interface BoletoPaymentProps {
  amountCents: number;
  dueDate: string;
  digitableLine: string;
  instructions: string;
  status: PaymentTransactionStatus;
  orderNumber?: string;
  customerName?: string;
}

export function BoletoPayment({
  amountCents,
  dueDate,
  digitableLine,
  instructions,
  status,
  orderNumber = '#ML-DEMO',
  customerName = 'Cliente Demonstrativo',
}: BoletoPaymentProps) {
  const { showToast } = useToast();
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(digitableLine);
      showToast('Linha digitável demonstrativa copiada.', 'info');
    } catch {
      showToast('Não foi possível copiar.', 'error');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-brand-900" />
          <h3 className="text-sm font-extrabold text-brand-950">
            Boleto Bancário (Modelo Ilustrativo)
          </h3>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
          {status}
        </span>
      </div>

      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
        <span>
          <strong>Atenção:</strong> linha digitável exclusivamente ilustrativa
          e inválida. Este sistema não emite cobranças bancárias reais nesta
          etapa.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200/80">
          <span className="text-stone-500 block">Valor do boleto</span>
          <strong className="text-lg font-extrabold text-brand-950">
            {formatCentsBRL(amountCents)}
          </strong>
        </div>
        <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200/80">
          <span className="text-stone-500 block">Vencimento demonstrativo</span>
          <strong className="text-lg font-extrabold text-brand-950">
            {new Date(`${dueDate}T12:00:00`).toLocaleDateString('pt-BR')}
          </strong>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold text-stone-600 mb-1">
          Linha digitável ilustrativa (inválida para pagamento bancário)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={digitableLine}
            className="flex-1 h-10 px-3 rounded-xl border border-stone-200 bg-stone-50 text-xs font-mono text-stone-600"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="h-10 px-3.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-bold text-brand-950 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copiar modelo
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="h-10 px-3.5 rounded-xl bg-brand-900 hover:bg-brand-950 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Visualizar demonstração
          </button>
        </div>
      </div>

      <p className="text-xs text-stone-600">{instructions}</p>

      {/* Modal Visualização Demonstrativa do Boleto */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-stone-200 overflow-hidden">
            <div className="px-5 py-3.5 bg-brand-950 text-white flex items-center justify-between print:hidden">
              <span className="text-xs font-bold">
                Prévia Ilustrativa de Boleto — Sem Validade Bancária
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-8 px-3 rounded-lg bg-gold-500 text-brand-950 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir modelo
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs text-stone-700">
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-bold text-center">
                DOCUMENTO MERAMENTE ILUSTRATIVO — NÃO PAGAR EM BANCO
              </div>

              <div className="grid grid-cols-2 gap-3 border border-stone-200 rounded-xl p-4">
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase">
                    Beneficiário Demonstrativo
                  </span>
                  <strong>MeuLar Móveis (Plataforma Demo)</strong>
                </div>
                <div className="text-right">
                  <span className="text-stone-400 block text-[10px] uppercase">
                    Vencimento / Pedido
                  </span>
                  <strong>
                    {new Date(`${dueDate}T12:00:00`).toLocaleDateString('pt-BR')}{' '}
                    • {orderNumber}
                  </strong>
                </div>
                <div>
                  <span className="text-stone-400 block text-[10px] uppercase">
                    Pagador
                  </span>
                  <strong>{customerName}</strong>
                </div>
                <div className="text-right">
                  <span className="text-stone-400 block text-[10px] uppercase">
                    Valor do Documento
                  </span>
                  <strong className="text-sm text-brand-950">
                    {formatCentsBRL(amountCents)}
                  </strong>
                </div>
              </div>

              <div className="border border-stone-200 rounded-xl p-4 font-mono text-center bg-stone-50">
                {digitableLine}
              </div>

              <p className="text-[11px] text-stone-500 text-center">
                Na integração com o backend Laravel (Asaas / Mercado Pago /
                PagBank), o boleto registrado será retornado pela API oficial.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
