import { CreditCard, Info, Lock, ShieldCheck } from 'lucide-react';
import {
  InstallmentCalculator,
  formatCentsBRL,
} from '../../services/installmentCalculator';
import type { InstallmentPlanConfig } from '../../types/payment';

interface CreditCardPaymentProps {
  amountCents: number;
  installmentConfig: InstallmentPlanConfig;
  selectedInstallments: number;
  onSelectInstallments: (count: number) => void;
  instructions: string;
}

export function CreditCardPayment({
  amountCents,
  installmentConfig,
  selectedInstallments,
  onSelectInstallments,
  instructions,
}: CreditCardPaymentProps) {
  const options = InstallmentCalculator.calculateAllOptions(
    amountCents,
    installmentConfig
  );
  const currentOption =
    options.find((o) => o.installments === selectedInstallments) ??
    options[0] ??
    InstallmentCalculator.calculateOption(amountCents, 1, installmentConfig);

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-brand-900" />
          <h3 className="text-sm font-extrabold text-brand-950">
            Cartão de Crédito (Prévia Ilustrativa)
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-900 text-[11px] font-bold">
          <Lock className="w-3 h-3" />
          Sem coleta real de cartão
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Cartão exclusivamente ilustrativo (zero coleta de dados reais) */}
        <div className="md:col-span-5">
          <div className="rounded-2xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white p-5 shadow-md space-y-5 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gold-400">
                Cartão Demonstrativo
              </span>
              <CreditCard className="w-5 h-5 text-gold-400" />
            </div>

            <div className="font-mono text-base tracking-widest text-white/95">
              •••• •••• •••• 0000
            </div>

            <div className="flex items-end justify-between text-xs">
              <div>
                <span className="block text-[9px] uppercase text-white/60">
                  Titular Ilustrativo
                </span>
                <span className="font-bold tracking-wide">
                  TITULAR DEMONSTRATIVO
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[9px] uppercase text-white/60">
                  Validade
                </span>
                <span className="font-mono font-bold">MM/AA</span>
              </div>
            </div>
          </div>
        </div>

        {/* Seleção de Parcelamento e Resumo */}
        <div className="md:col-span-7 space-y-3">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Escolha o parcelamento desejado
            </label>
            <select
              value={currentOption.installments}
              onChange={(e) => onSelectInstallments(Number(e.target.value))}
              className="w-full h-11 px-3.5 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm font-bold text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-900/20"
            >
              {options.map((opt) => (
                <option key={opt.installments} value={opt.installments}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200/80 space-y-1.5 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>Valor original da compra:</span>
              <span>{formatCentsBRL(amountCents)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Parcela escolhida:</span>
              <strong className="text-brand-950">
                {currentOption.installments}x de{' '}
                {formatCentsBRL(currentOption.installmentCents)}
              </strong>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Juros ({installmentConfig.monthlyInterestRatePercent}% a.m. após {installmentConfig.interestFreeInstallments}x):</span>
              <span>
                {currentOption.hasInterest
                  ? formatCentsBRL(currentOption.interestCents)
                  : 'Sem juros'}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-brand-950 border-t border-stone-200 pt-1.5">
              <span>Valor final no cartão:</span>
              <span>{formatCentsBRL(currentOption.totalCents)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Área preparada para futuro SDK/Tokenização do gateway */}
      <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">
            Ambiente preparado para campos seguros (Checkout Transparente /
            Hosted Fields)
          </p>
          <p className="text-sky-800 mt-0.5">
            Por segurança, esta prévia frontend não solicita número real de
            cartão nem CVV. Na fase de produção, os campos tokenizados do
            intermediador (Mercado Pago, PagBank ou Stripe) serão montados aqui
            e validados exclusivamente pelo backend Laravel.
          </p>
        </div>
      </div>

      <p className="text-[11px] text-stone-500 flex items-center gap-1.5">
        <Info className="w-3.5 h-3.5 shrink-0" />
        {instructions}
      </p>
    </div>
  );
}
