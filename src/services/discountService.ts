import type { Product } from '../types';
import type { Customer } from '../types/customer';
import type { PaymentMethod } from '../types/order';
import type { PaymentMethodConfig } from '../types/payment';
import type {
  Coupon,
  DiscountEvaluationResult,
  EffectiveProductOffer,
  ProgressiveNextTierHint,
} from '../types/promotion';
import { CampaignService } from './campaignService';
import { CouponService } from './couponService';
import { formatCentsBRL, toCents } from './installmentCalculator';
import { PaymentService } from './paymentService';

export const DiscountService = {
  getEffectiveProductOffer(
    product: Product,
    refDateTime = new Date().toISOString().slice(0, 16)
  ): EffectiveProductOffer {
    const basePrice = product.originalPrice > product.price ? product.originalPrice : product.price;
    const originalPriceCents = toCents(basePrice);
    const catalogPriceCents = toCents(product.price);
    const isSoldOut =
      product.status === 'out_of_stock' || product.stockQuantity <= 0;

    if (isSoldOut) {
      return {
        product,
        originalPriceCents,
        effectivePriceCents: catalogPriceCents,
        discountCents: 0,
        discountPercent: 0,
        sourceType: 'none',
        isFlashSale: false,
        remainingPromoStock: 0,
        isSoldOut: true,
      };
    }

    // 1. Oferta Relâmpago (prioridade máxima dentro do prazo e estoque)
    const flash = CampaignService.getFlashSales(refDateTime).find(
      (fs) =>
        fs.productId === product.id &&
        fs.status === 'active' &&
        fs.allocatedStock - fs.soldCount > 0
    );
    if (flash && flash.promoPriceCents < originalPriceCents) {
      const remaining = Math.min(
        product.stockQuantity,
        flash.allocatedStock - flash.soldCount
      );
      const disc = originalPriceCents - flash.promoPriceCents;
      return {
        product,
        originalPriceCents,
        effectivePriceCents: flash.promoPriceCents,
        discountCents: disc,
        discountPercent: Math.round((disc / originalPriceCents) * 100),
        sourceType: 'flash_sale',
        sourceId: flash.id,
        sourceName: flash.title,
        badgeLabel: flash.badgeLabel,
        endDateTime: flash.endDateTime,
        isFlashSale: true,
        remainingPromoStock: remaining,
        isSoldOut: false,
      };
    }

    // 2. Promoção específica de produto
    const prodPromo = CampaignService.getProductPromotions(refDateTime).find(
      (pp) =>
        pp.productId === product.id &&
        pp.status === 'active' &&
        (pp.campaignStockLimit === null ||
          pp.campaignStockLimit - pp.soldCount > 0)
    );
    if (prodPromo && prodPromo.promoPriceCents < originalPriceCents) {
      const disc = originalPriceCents - prodPromo.promoPriceCents;
      return {
        product,
        originalPriceCents,
        effectivePriceCents: prodPromo.promoPriceCents,
        discountCents: disc,
        discountPercent: prodPromo.discountPercent,
        sourceType: 'product_promo',
        sourceId: prodPromo.id,
        sourceName: prodPromo.badgeLabel,
        badgeLabel: prodPromo.badgeLabel,
        endDateTime: prodPromo.endDateTime,
        isFlashSale: false,
        remainingPromoStock:
          prodPromo.campaignStockLimit !== null
            ? prodPromo.campaignStockLimit - prodPromo.soldCount
            : null,
        isSoldOut: false,
      };
    }

    // 3. Promoção por categoria
    const catPromo = CampaignService.getCategoryPromotions(refDateTime).find(
      (cp) => {
        if (cp.status !== 'active') return false;
        if (cp.excludedProductIds.includes(product.id)) return false;
        const explicitInclude = cp.includedProductIds.includes(product.id);
        const catMatch = cp.categorySlug === product.categorySlug;
        const subMatch =
          cp.subcategoryNames.length === 0 ||
          cp.subcategoryNames.includes(product.subcategory);
        return explicitInclude || (catMatch && subMatch);
      }
    );
    if (catPromo && catPromo.discountPercent > 0) {
      const effective = Math.max(
        0,
        Math.round((catalogPriceCents * (100 - catPromo.discountPercent)) / 100)
      );
      const disc = Math.max(0, originalPriceCents - effective);
      return {
        product,
        originalPriceCents,
        effectivePriceCents: effective,
        discountCents: disc,
        discountPercent: Math.round((disc / originalPriceCents) * 100),
        sourceType: 'category_promo',
        sourceId: catPromo.id,
        sourceName: catPromo.name,
        badgeLabel: `${catPromo.discountPercent}% OFF Categoria`,
        endDateTime: catPromo.endDateTime,
        isFlashSale: false,
        remainingPromoStock: null,
        isSoldOut: false,
      };
    }

    // 4. Campanha comercial ativa
    const campaign = CampaignService.getCampaigns(refDateTime).find(
      (c) =>
        c.status === 'active' &&
        (c.productIds.includes(product.id) ||
          c.categorySlugs.includes(product.categorySlug))
    );
    if (campaign && campaign.discountPercent > 0) {
      const effective = Math.max(
        0,
        Math.round((catalogPriceCents * (100 - campaign.discountPercent)) / 100)
      );
      const disc = Math.max(0, originalPriceCents - effective);
      return {
        product,
        originalPriceCents,
        effectivePriceCents: effective,
        discountCents: disc,
        discountPercent: Math.round((disc / originalPriceCents) * 100),
        sourceType: 'campaign',
        sourceId: campaign.id,
        sourceName: campaign.name,
        badgeLabel: campaign.commercialTitle,
        endDateTime: campaign.endDateTime,
        isFlashSale: false,
        remainingPromoStock: null,
        isSoldOut: false,
      };
    }

    // 5. Desconto nativo do catálogo se houver
    if (catalogPriceCents < originalPriceCents) {
      const disc = originalPriceCents - catalogPriceCents;
      return {
        product,
        originalPriceCents,
        effectivePriceCents: catalogPriceCents,
        discountCents: disc,
        discountPercent: Math.round((disc / originalPriceCents) * 100),
        sourceType: 'catalog_promo',
        badgeLabel: `-${Math.round((disc / originalPriceCents) * 100)}%`,
        isFlashSale: false,
        remainingPromoStock: null,
        isSoldOut: false,
      };
    }

    return {
      product,
      originalPriceCents,
      effectivePriceCents: catalogPriceCents,
      discountCents: 0,
      discountPercent: 0,
      sourceType: 'none',
      isFlashSale: false,
      remainingPromoStock: null,
      isSoldOut: false,
    };
  },

  evaluateCheckoutOrCart(params: {
    items: { product: Product; quantity: number }[];
    couponCode?: string;
    customer?: Customer | null;
    paymentMethod?: PaymentMethod;
    paymentMethodConfig?: PaymentMethodConfig;
    freightCents?: number;
    regionId?: string;
    refDateTime?: string;
  }): DiscountEvaluationResult {
    const refDateTime =
      params.refDateTime ?? new Date().toISOString().slice(0, 16);
    const accSettings = CampaignService.getAccumulationSettings();
    const appliedRules: { name: string; savedCents: number }[] = [];
    const rejectedRules: { name: string; reason: string }[] = [];
    const appliedCampaignNames = new Set<string>();

    // 1. Avaliar preços efetivos dos itens
    const evaluatedItems = params.items.map(({ product, quantity }) => {
      const offer = this.getEffectiveProductOffer(product, refDateTime);
      const qty = Math.max(1, quantity);
      const origTotal = offer.originalPriceCents * qty;
      const effTotal = offer.effectivePriceCents * qty;
      const itemDisc = Math.max(0, origTotal - effTotal);

      if (offer.sourceName && itemDisc > 0) {
        appliedCampaignNames.add(offer.sourceName);
      }

      return {
        product,
        quantity: qty,
        originalUnitCents: offer.originalPriceCents,
        effectiveUnitCents: offer.effectivePriceCents,
        itemDiscountTotalCents: itemDisc,
        subtotalCents: effTotal,
        offerSource: offer.sourceName,
      };
    });

    const originalSubtotalCents = evaluatedItems.reduce(
      (acc, i) => acc + i.originalUnitCents * i.quantity,
      0
    );
    const effectiveSubtotalCents = evaluatedItems.reduce(
      (acc, i) => acc + i.subtotalCents,
      0
    );
    const itemPromosDiscountCents = Math.max(
      0,
      originalSubtotalCents - effectiveSubtotalCents
    );
    if (itemPromosDiscountCents > 0) {
      appliedRules.push({
        name: 'Promoções ativas de catálogo / campanhas',
        savedCents: itemPromosDiscountCents,
      });
    }

    // 2. Desconto Progressivo
    const totalQty = evaluatedItems.reduce((acc, i) => acc + i.quantity, 0);
    const activeProgRule = CampaignService.getProgressiveRules().find(
      (r) =>
        r.active &&
        (!r.startDateTime || refDateTime >= r.startDateTime) &&
        (!r.endDateTime || refDateTime <= r.endDateTime)
    );

    let progressiveDiscountCents = 0;
    let progressiveNextTierHint: ProgressiveNextTierHint | null = null;

    if (activeProgRule && evaluatedItems.length > 0) {
      const eligibleValueOrQty =
        activeProgRule.mode === 'quantity' ? totalQty : effectiveSubtotalCents;
      const sortedTiers = [...activeProgRule.tiers].sort(
        (a, b) => a.minThreshold - b.minThreshold
      );
      const reachedTiers = sortedTiers.filter(
        (t) => eligibleValueOrQty >= t.minThreshold
      );
      const highestTier = reachedTiers[reachedTiers.length - 1];
      const nextTier = sortedTiers.find(
        (t) => eligibleValueOrQty < t.minThreshold
      );

      if (highestTier) {
        progressiveDiscountCents = Math.round(
          (effectiveSubtotalCents * highestTier.discountPercent) / 100
        );
        appliedRules.push({
          name: `${activeProgRule.name} (${highestTier.label})`,
          savedCents: progressiveDiscountCents,
        });
        appliedCampaignNames.add(activeProgRule.name);
      }

      if (nextTier) {
        const missing = Math.max(0, nextTier.minThreshold - eligibleValueOrQty);
        const progressPercent = Math.min(
          100,
          Math.round((eligibleValueOrQty / nextTier.minThreshold) * 100)
        );
        progressiveNextTierHint = {
          ruleName: activeProgRule.name,
          mode: activeProgRule.mode,
          currentPercent: highestTier?.discountPercent ?? 0,
          nextPercent: nextTier.discountPercent,
          missingAmountOrQty: missing,
          progressPercent,
          message:
            activeProgRule.mode === 'quantity'
              ? `Adicione mais ${missing} ${
                  missing === 1 ? 'produto' : 'produtos'
                } para ganhar ${nextTier.discountPercent}% de desconto progressivo!`
              : `Faltam ${formatCentsBRL(missing)} para ganhar ${
                  nextTier.discountPercent
                }% de desconto progressivo!`,
        };
      }
    }

    // 3. Cupom de Desconto
    let couponDiscountCents = 0;
    let couponFreeShippingGranted = false;
    let appliedCoupon: Coupon | null = null;
    let couponRejectionReason: string | null = null;

    const cleanCouponCode = params.couponCode?.trim().toUpperCase();
    if (cleanCouponCode) {
      const found = CouponService.getByCode(cleanCouponCode);
      if (!found) {
        couponRejectionReason = `Cupom "${cleanCouponCode}" não encontrado.`;
      } else {
        const startFull = `${found.startDate}T${found.startTime || '00:00'}`;
        const endFull = `${found.endDate}T${found.endTime || '23:59'}`;

        if (found.status === 'paused' || found.status === 'ended') {
          couponRejectionReason = `O cupom ${found.code} está inativo ou encerrado.`;
        } else if (refDateTime < startFull) {
          couponRejectionReason = `O cupom ${found.code} inicia em ${found.startDate}.`;
        } else if (refDateTime > endFull) {
          couponRejectionReason = `O cupom ${found.code} expirou em ${found.endDate}.`;
        } else if (
          found.totalUsageLimit !== null &&
          found.usageCount + found.reservedCount >= found.totalUsageLimit
        ) {
          couponRejectionReason = `O cupom ${found.code} atingiu o limite máximo de utilizações.`;
        } else if (
          effectiveSubtotalCents < found.minOrderCents
        ) {
          couponRejectionReason = `Valor mínimo para ${found.code}: ${formatCentsBRL(
            found.minOrderCents
          )}.`;
        } else if (
          itemPromosDiscountCents > 0 &&
          (!accSettings.allowPromoPriceWithCoupon || !found.allowAccumulation)
        ) {
          couponRejectionReason = `O cupom ${found.code} não pode ser acumulado com produtos já em promoção.`;
        } else if (
          progressiveDiscountCents > 0 &&
          (!accSettings.allowProgressiveWithCoupon || !found.allowAccumulation)
        ) {
          couponRejectionReason = `O cupom ${found.code} não acumula com desconto progressivo ativo.`;
        } else if (
          found.allowedPaymentMethods.length > 0 &&
          params.paymentMethod &&
          !found.allowedPaymentMethods.includes(params.paymentMethod)
        ) {
          couponRejectionReason = `Cupom ${found.code} válido apenas para: ${found.allowedPaymentMethods.join(
            ', '
          )}.`;
        } else if (
          found.allowedRegionIds.length > 0 &&
          params.regionId &&
          !found.allowedRegionIds.includes(params.regionId)
        ) {
          couponRejectionReason = `O cupom ${found.code} não é válido para a região selecionada.`;
        } else {
          // Validar elegibilidade do cliente
          const cust = params.customer;
          let custOk = true;
          let custErr = '';

          if (found.perCustomerLimit !== null && cust) {
            const usedByCust = CouponService.getUsagesByCoupon(found.id).filter(
              (u) =>
                u.customerId === cust.id && u.reservationState !== 'released'
            ).length;
            if (usedByCust >= found.perCustomerLimit) {
              custOk = false;
              custErr = `Limite de ${found.perCustomerLimit} uso(s) por cliente atingido para ${found.code}.`;
            }
          }

          if (custOk && found.customerEligibility !== 'all') {
            if (!cust) {
              custOk = false;
              custErr = `Entre na sua conta para validar o cupom exclusivo ${found.code}.`;
            } else if (
              found.customerEligibility === 'first_purchase' &&
              cust.ordersCount > 0
            ) {
              custOk = false;
              custErr = `Cupom ${found.code} válido apenas para primeira compra.`;
            } else if (
              found.customerEligibility === 'recurring' &&
              cust.ordersCount < 2
            ) {
              custOk = false;
              custErr = `Cupom ${found.code} exclusivo para clientes recorrentes.`;
            } else if (
              found.customerEligibility === 'reseller' &&
              cust.personType !== 'PJ'
            ) {
              custOk = false;
              custErr = `Cupom ${found.code} exclusivo para clientes PJ / revendedores.`;
            } else if (
              found.customerEligibility === 'selected_customers' &&
              !found.eligibleCustomerIds.includes(cust.id)
            ) {
              custOk = false;
              custErr = `Cupom ${found.code} não está habilitado para este cadastro.`;
            } else if (
              found.customerEligibility === 'custom_tag' &&
              !found.eligibleTagIds.some((tid) => cust.tagIds.includes(tid))
            ) {
              custOk = false;
              custErr = `Cupom ${found.code} restrito a grupo específico de clientes.`;
            }
          }

          // Validar produtos / categorias participantes
          const eligibleItemsSubtotalCents = evaluatedItems
            .filter((item) => {
              const prodMatch =
                found.productIds.length === 0 ||
                found.productIds.includes(item.product.id);
              const catMatch =
                found.categorySlugs.length === 0 ||
                found.categorySlugs.includes(item.product.categorySlug);
              return prodMatch && catMatch;
            })
            .reduce((acc, i) => acc + i.subtotalCents, 0);

          if (!custOk) {
            couponRejectionReason = custErr;
          } else if (eligibleItemsSubtotalCents <= 0) {
            couponRejectionReason = `Nenhum item do carrinho participa das regras do cupom ${found.code}.`;
          } else if (
            found.minQuantity &&
            totalQty < found.minQuantity
          ) {
            couponRejectionReason = `Cupom ${found.code} exige no mínimo ${found.minQuantity} unidades no carrinho.`;
          } else {
            appliedCoupon = found;
            const discountableBaseCents = Math.max(
              0,
              eligibleItemsSubtotalCents - progressiveDiscountCents
            );

            if (found.discountKind === 'free_shipping') {
              couponFreeShippingGranted = true;
              appliedRules.push({
                name: `Cupom ${found.code} (Frete Grátis)`,
                savedCents: params.freightCents ?? 0,
              });
            } else if (found.discountKind === 'fixed') {
              couponDiscountCents = Math.min(
                discountableBaseCents,
                found.discountValue
              );
            } else {
              let pctVal = Math.round(
                (discountableBaseCents * found.discountValue) / 100
              );
              if (found.maxDiscountCents !== null) {
                pctVal = Math.min(pctVal, found.maxDiscountCents);
              }
              couponDiscountCents = Math.min(discountableBaseCents, pctVal);
            }

            if (couponDiscountCents > 0) {
              appliedRules.push({
                name: `Cupom ${found.code}`,
                savedCents: couponDiscountCents,
              });
            }
          }
        }
      }

      if (couponRejectionReason) {
        rejectedRules.push({
          name: `Cupom ${cleanCouponCode}`,
          reason: couponRejectionReason,
        });
      }
    }

    // 4. Desconto por forma de pagamento (ex.: Pix) respeitando acumulação
    const afterCartPromosCents = Math.max(
      0,
      effectiveSubtotalCents - progressiveDiscountCents - couponDiscountCents
    );

    let methodDiscountCents = 0;
    if (params.paymentMethodConfig) {
      const hasCouponOrProg =
        couponDiscountCents > 0 || progressiveDiscountCents > 0;
      const canAccumulateMethod =
        !hasCouponOrProg || accSettings.allowCouponWithPixDiscount;

      if (canAccumulateMethod) {
        const res = PaymentService.calculateMethodPricing(
          afterCartPromosCents,
          params.paymentMethodConfig
        );
        methodDiscountCents = res.discountCents;
        if (methodDiscountCents > 0) {
          appliedRules.push({
            name: `Desconto ${params.paymentMethodConfig.displayName}`,
            savedCents: methodDiscountCents,
          });
        }
      } else if (
        params.paymentMethodConfig.discountPercent > 0 ||
        params.paymentMethodConfig.discountFixedCents > 0
      ) {
        rejectedRules.push({
          name: `Desconto ${params.paymentMethodConfig.displayName}`,
          reason:
            'Configuração comercial impede acumular desconto do Pix com cupom/progressivo.',
        });
      }
    }

    const finalPayableBeforeFreightCents = Math.max(
      0,
      afterCartPromosCents - methodDiscountCents
    );

    const freightDiscountCents = couponFreeShippingGranted
      ? params.freightCents ?? 0
      : 0;

    const totalSavedCents = Math.max(
      0,
      itemPromosDiscountCents +
        progressiveDiscountCents +
        couponDiscountCents +
        methodDiscountCents +
        freightDiscountCents
    );

    return {
      evaluatedItems,
      originalSubtotalCents,
      effectiveSubtotalCents,
      itemPromosDiscountCents,
      progressiveDiscountCents,
      progressiveNextTierHint,
      couponDiscountCents,
      couponFreeShippingGranted,
      appliedCoupon,
      couponRejectionReason,
      methodDiscountCents,
      freightDiscountCents,
      totalSavedCents,
      finalPayableBeforeFreightCents,
      appliedCampaignNames: Array.from(appliedCampaignNames),
      appliedRules,
      rejectedRules,
    };
  },
};
