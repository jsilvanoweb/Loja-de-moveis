import { useState } from 'react';
import { Calculator, Save } from 'lucide-react';
import {
  InstallmentCalculator,
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import type {
  CommercialPaymentSettings,
  PaymentMethodConfig,
  StorePaymentMethodCode,
} from '../../../types/payment';

interface PaymentSettingsProps {
  settings: CommercialPaymentSettings;
  methods: PaymentMethodConfig[];
  onSaveSettings: (patch: Partial<CommercialPaymentSettings>) => void;
}

export function PaymentSettings({
  settings,
  methods,
  onSaveSettings,
}: PaymentSettingsProps) {
  const [draft, setDraft] = useState<CommercialPaymentSettings>(settings);
  const [simAmountReais, setSimAmountReais] = useState('1999');

  const simAmountCents = toCents(Number(simAmountReais) || 0);
  const simOptions = InstallmentCalculator.calculateAllOptions(
    simAmountCents,
    draft.installmentConfig
  );

  const toggleInstallmentMethod = (code: StorePaymentMethodCode) => {
    const exists = draft.installmentConfig.enabledMethods.includes(code);
    const nextMethods = exists
      ? draft.installmentConfig.enabledMethods.filter((c) => c !== code)
      : [...draft.installmentConfig.enabledMethods, code];
    setDraft({
      ...draft,
      installmentConfig: {
        ...draft.installmentConfig,
        enabledMethods: nextMethods,
      },
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(draft);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Formulário de Parcelamento e Regras Comerciais */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-5 shadow-xs text-xs"
      >
        <div>
          <h3 className="text-base font-extrabold text-brand-950">
            Configuração de Parcelamento e Exibição Comercial
          </h3>
          <p className="text-stone-500 mt-0.5">
            Reflete dinamicamente nos cards de produtos, página de detalhes,
            carrinho e checkout demonstrativo (cálculos centralizados em
            centavos).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Máximo de parcelas
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={draft.installmentConfig.maxInstallments}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  installmentConfig: {
                    ...draft.installmentConfig,
                    maxInstallments: Number(e.target.value) || 1,
                  },
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Parcelas sem juros
            </label>
            <input
              type="number"
              min={1}
              max={draft.installmentConfig.maxInstallments}
              value={draft.installmentConfig.interestFreeInstallments}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  installmentConfig: {
                    ...draft.installmentConfig,
                    interestFreeInstallments: Number(e.target.value) || 1,
                  },
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Parcela mínima (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min={1}
              value={fromCents(draft.installmentConfig.minInstallmentCents)}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  installmentConfig: {
                    ...draft.installmentConfig,
                    minInstallmentCents: toCents(Number(e.target.value) || 1),
                  },
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Juros demonstrativo (% ao mês após sem juros)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={draft.installmentConfig.monthlyInterestRatePercent}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  installmentConfig: {
                    ...draft.installmentConfig,
                    monthlyInterestRatePercent: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Valor mínimo p/ parcelamento (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={fromCents(draft.installmentConfig.minOrderCents)}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  installmentConfig: {
                    ...draft.installmentConfig,
                    minOrderCents: toCents(Number(e.target.value) || 0),
                  },
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Valor máximo p/ parcelamento (R$, vazio = livre)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={
                draft.installmentConfig.maxOrderCents !== null
                  ? fromCents(draft.installmentConfig.maxOrderCents)
                  : ''
              }
              onChange={(e) =>
                setDraft({
                  ...draft,
                  installmentConfig: {
                    ...draft.installmentConfig,
                    maxOrderCents: e.target.value
                      ? toCents(Number(e.target.value) || 0)
                      : null,
                  },
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>
        </div>

        <div>
          <p className="font-bold text-stone-700 mb-2">
            Disponibilidade de parcelamento por forma
          </p>
          <div className="flex flex-wrap gap-2">
            {methods
              .filter((m) => m.allowInstallments)
              .map((m) => {
                const active = draft.installmentConfig.enabledMethods.includes(
                  m.code
                );
                return (
                  <button
                    key={m.code}
                    type="button"
                    onClick={() => toggleInstallmentMethod(m.code)}
                    className={`px-3 py-1.5 rounded-xl font-bold border ${
                      active
                        ? 'bg-brand-900 text-white border-brand-900'
                        : 'bg-cream-50 text-stone-700 border-stone-200'
                    }`}
                  >
                    {m.displayName}
                  </button>
                );
              })}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-stone-100">
          <label className="flex items-center gap-2 font-semibold text-brand-950 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.preventStackedMethodDiscount}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  preventStackedMethodDiscount: e.target.checked,
                })
              }
            />
            Impedir acúmulo indevido de desconto por forma com cupons/descontos
            manuais
          </label>
          <label className="flex items-center gap-2 font-semibold text-brand-950 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.showPixDiscountOnCatalog}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  showPixDiscountOnCatalog: e.target.checked,
                })
              }
            />
            Exibir preço à vista com desconto Pix nos cards e página do produto
          </label>
          <label className="flex items-center gap-2 font-semibold text-brand-950 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.showInstallmentsOnCatalog}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  showInstallmentsOnCatalog: e.target.checked,
                })
              }
            />
            Exibir simulação de parcelas nos cards e página do produto
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="h-10 px-5 rounded-xl bg-brand-900 hover:bg-brand-950 text-white font-bold inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Salvar configurações de parcelamento
          </button>
        </div>
      </form>

      {/* Simulador Administrativo de Parcelamento */}
      <div className="xl:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs text-xs">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-gold-600" />
          <div>
            <h3 className="text-sm font-extrabold text-brand-950">
              Simulador Administrativo de Parcelamento
            </h3>
            <p className="text-[11px] text-stone-500">
              Cálculo demonstrativo (condições reais confirmadas pelo gateway no
              backend).
            </p>
          </div>
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Valor original da compra (R$)
          </label>
          <input
            type="number"
            min={1}
            step="0.01"
            value={simAmountReais}
            onChange={(e) => setSimAmountReais(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-stone-200 font-extrabold text-brand-950"
          />
        </div>

        <div className="border border-stone-200 rounded-xl overflow-hidden max-h-96 overflow-y-auto">
          <table className="w-full text-left">
            <thead className="bg-cream-50 text-[10px] uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="py-2 px-3">Parcelas</th>
                <th className="py-2 px-2 text-right">Parcela</th>
                <th className="py-2 px-2 text-right">Juros</th>
                <th className="py-2 px-3 text-right">Valor Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {simOptions.map((opt) => (
                <tr key={opt.installments}>
                  <td className="py-2 px-3 font-bold text-brand-950">
                    {opt.installments}x{' '}
                    <span className="font-normal text-stone-500">
                      {opt.hasInterest ? '(c/ juros)' : '(s/ juros)'}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right font-semibold">
                    {formatCentsBRL(opt.installmentCents)}
                  </td>
                  <td className="py-2 px-2 text-right text-stone-500">
                    {opt.interestCents > 0
                      ? formatCentsBRL(opt.interestCents)
                      : 'R$ 0,00'}
                  </td>
                  <td className="py-2 px-3 text-right font-bold text-brand-900">
                    {formatCentsBRL(opt.totalCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
