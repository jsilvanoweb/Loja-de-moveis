import type {
  CommercialPaymentSettings,
  InstallmentOption,
  InstallmentPlanConfig,
  PaymentMethodConfig,
} from '../types/payment';
import { formatCurrencyBRL } from '../utils/formatters';

export function toCents(reais: number): number {
  if (!Number.isFinite(reais)) return 0;
  return Math.round(reais * 100);
}

export function fromCents(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

export function formatCentsBRL(cents: number): string {
  return formatCurrencyBRL(fromCents(cents));
}

export interface CatalogProductPaymentSummary {
  basePriceCents: number;
  cashDiscountPercent: number;
  cashPriceCents: number;
  bestInstallmentsCount: number;
  bestInstallmentValueCents: number;
  bestInstallmentHasInterest: boolean;
  showPixDiscount: boolean;
  showInstallments: boolean;
  demoLabel: string;
}

export const InstallmentCalculator = {
  toCents,
  fromCents,
  formatCentsBRL,

  calculateOption(
    amountCents: number,
    installments: number,
    config: InstallmentPlanConfig
  ): InstallmentOption {
    const safeAmount = Math.max(0, Math.round(amountCents));
    const safeCount = Math.max(1, Math.min(installments, config.maxInstallments));

    const hasInterest = safeCount > config.interestFreeInstallments;
    let totalCents = safeAmount;

    if (hasInterest && config.monthlyInterestRatePercent > 0) {
      // Price table simples/composta em centavos para simulação demonstrativa
      const rate = config.monthlyInterestRatePercent / 100;
      const factor = Math.pow(1 + rate, safeCount);
      const monthlyCents = Math.round(
        (safeAmount * (rate * factor)) / (factor - 1)
      );
      totalCents = monthlyCents * safeCount;
    }

    const installmentCents = Math.round(totalCents / safeCount);
    const interestCents = Math.max(0, totalCents - safeAmount);

    const formattedInstallment = formatCentsBRL(installmentCents);
    const label = hasInterest
      ? `${safeCount}x de ${formattedInstallment} (c/ juros • Total ${formatCentsBRL(totalCents)})`
      : `${safeCount}x de ${formattedInstallment} sem juros`;

    return {
      installments: safeCount,
      installmentCents,
      totalCents,
      interestCents,
      hasInterest,
      label,
    };
  },

  calculateAllOptions(
    amountCents: number,
    config: InstallmentPlanConfig
  ): InstallmentOption[] {
    const safeAmount = Math.max(0, Math.round(amountCents));
    if (safeAmount <= 0) return [];

    if (
      safeAmount < config.minOrderCents ||
      (config.maxOrderCents !== null && safeAmount > config.maxOrderCents)
    ) {
      return [this.calculateOption(safeAmount, 1, config)];
    }

    const options: InstallmentOption[] = [];
    for (let n = 1; n <= config.maxInstallments; n += 1) {
      const opt = this.calculateOption(safeAmount, n, config);
      if (n > 1 && opt.installmentCents < config.minInstallmentCents) {
        break;
      }
      options.push(opt);
    }

    return options.length > 0
      ? options
      : [this.calculateOption(safeAmount, 1, config)];
  },

  getCatalogSummary(
    priceReais: number,
    methods: PaymentMethodConfig[],
    settings: CommercialPaymentSettings
  ): CatalogProductPaymentSummary {
    const basePriceCents = toCents(priceReais);
    const pixMethod = methods.find((m) => m.code === 'pix' && m.enabled);
    const cashDiscountPercent =
      settings.showPixDiscountOnCatalog && pixMethod
        ? pixMethod.discountPercent
        : 0;
    const discountCents = pixMethod
      ? Math.round((basePriceCents * pixMethod.discountPercent) / 100) +
        pixMethod.discountFixedCents
      : 0;
    const cashPriceCents =
      settings.showPixDiscountOnCatalog && pixMethod
        ? Math.max(0, basePriceCents - discountCents)
        : basePriceCents;

    const options = this.calculateAllOptions(
      basePriceCents,
      settings.installmentConfig
    );
    const interestFreeOptions = options.filter((o) => !o.hasInterest);
    const bestOption =
      interestFreeOptions[interestFreeOptions.length - 1] ??
      options[options.length - 1] ??
      this.calculateOption(basePriceCents, 1, settings.installmentConfig);

    return {
      basePriceCents,
      cashDiscountPercent,
      cashPriceCents,
      bestInstallmentsCount: bestOption.installments,
      bestInstallmentValueCents: bestOption.installmentCents,
      bestInstallmentHasInterest: bestOption.hasInterest,
      showPixDiscount: Boolean(
        settings.showPixDiscountOnCatalog && pixMethod && cashPriceCents < basePriceCents
      ),
      showInstallments:
        settings.showInstallmentsOnCatalog && bestOption.installments > 1,
      demoLabel: settings.demoModeLabel,
    };
  },
};
