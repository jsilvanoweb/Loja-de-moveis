import { INITIAL_ACCUMULATION_SETTINGS } from '../data/promotionConfig';
import {
  DEMO_CAMPAIGNS,
  DEMO_CATEGORY_PROMOTIONS,
  DEMO_FLASH_SALES,
  DEMO_PRODUCT_PROMOTIONS,
  DEMO_PROGRESSIVE_RULES,
} from '../data/promotionsSeed';
import type {
  AccumulationSettings,
  Campaign,
  CampaignLifecycleStatus,
  CategoryPromotion,
  FlashSale,
  ProductPromotion,
  ProgressiveDiscountRule,
  PromotionDashboardMetrics,
} from '../types/promotion';
import { CouponService } from './couponService';
import { orderRepository } from './orderRepository';
import { productRepository } from './productRepository';

const KEYS = {
  productPromos: 'meular_demo_product_promos_v1',
  categoryPromos: 'meular_demo_category_promos_v1',
  campaigns: 'meular_demo_campaigns_v1',
  flashSales: 'meular_demo_flash_sales_v1',
  progressiveRules: 'meular_demo_progressive_rules_v1',
  accumulation: 'meular_demo_accumulation_settings_v1',
};

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return structuredClone(fallback);
    }
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(fallback);
  }
}

function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function resolveTimedStatus(
  manualStatus: 'active' | 'scheduled' | 'paused' | 'cancelled' | 'ended',
  startDateTime: string,
  endDateTime: string,
  referenceIso = new Date().toISOString().slice(0, 16)
): CampaignLifecycleStatus {
  if (manualStatus === 'paused' || manualStatus === 'cancelled') {
    return manualStatus;
  }
  if (manualStatus === 'ended') return 'ended';
  if (startDateTime && referenceIso < startDateTime) return 'scheduled';
  if (endDateTime && referenceIso > endDateTime) return 'ended';
  return 'active';
}

export interface CalendarConflictItem {
  id: string;
  campaignA: string;
  campaignB: string;
  reason: string;
}

export const CampaignService = {
  // --- Promoções por Produto ---
  getProductPromotions(refIso?: string): ProductPromotion[] {
    return readStore(KEYS.productPromos, DEMO_PRODUCT_PROMOTIONS).map((p) => {
      const eff = resolveTimedStatus(
        p.status,
        p.startDateTime,
        p.endDateTime,
        refIso
      );
      return {
        ...p,
        status: eff === 'cancelled' ? 'ended' : eff,
      };
    });
  },

  upsertProductPromotion(
    promo: Omit<ProductPromotion, 'id' | 'soldCount' | 'priceHistory' | 'createdAt'> & {
      id?: string;
    }
  ): ProductPromotion[] {
    const list = readStore(KEYS.productPromos, DEMO_PRODUCT_PROMOTIONS);
    const product = productRepository.getById(promo.productId);
    if (
      promo.campaignStockLimit !== null &&
      product &&
      promo.campaignStockLimit > product.stockQuantity
    ) {
      throw new Error(
        `A quantidade da campanha (${promo.campaignStockLimit}) excede o estoque atual do produto (${product.stockQuantity}).`
      );
    }
    const existing = promo.id ? list.find((p) => p.id === promo.id) : undefined;
    const discountPercent =
      promo.originalPriceCents > 0
        ? Math.max(
            0,
            Math.round(
              ((promo.originalPriceCents - promo.promoPriceCents) /
                promo.originalPriceCents) *
                100
            )
          )
        : 0;

    const nextHistory = [
      ...(existing?.priceHistory ?? []),
      ...(existing?.promoPriceCents !== promo.promoPriceCents
        ? [
            {
              id: `pph-${Date.now()}`,
              priceCents: promo.promoPriceCents,
              note: existing ? 'Preço promocional atualizado' : 'Promoção criada',
              changedAt: new Date().toISOString().slice(0, 16),
            },
          ]
        : []),
    ];

    const record: ProductPromotion = {
      ...promo,
      id: existing?.id ?? `pp-${Date.now()}`,
      discountPercent,
      soldCount: existing?.soldCount ?? 0,
      priceHistory: nextHistory,
      createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
    };

    const next = existing
      ? list.map((p) => (p.id === record.id ? record : p))
      : [record, ...list];
    writeStore(KEYS.productPromos, next);
    return next;
  },

  // --- Promoções por Categoria ---
  getCategoryPromotions(refIso?: string): CategoryPromotion[] {
    return readStore(KEYS.categoryPromos, DEMO_CATEGORY_PROMOTIONS).map((c) => {
      const eff = resolveTimedStatus(
        c.status,
        c.startDateTime,
        c.endDateTime,
        refIso
      );
      return {
        ...c,
        status: eff === 'cancelled' ? 'ended' : eff,
      };
    });
  },

  upsertCategoryPromotion(
    catPromo: Omit<CategoryPromotion, 'id' | 'createdAt'> & { id?: string }
  ): CategoryPromotion[] {
    const list = readStore(KEYS.categoryPromos, DEMO_CATEGORY_PROMOTIONS);
    const existing = catPromo.id
      ? list.find((c) => c.id === catPromo.id)
      : undefined;
    const record: CategoryPromotion = {
      ...catPromo,
      id: existing?.id ?? `cp-${Date.now()}`,
      createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
    };
    const next = existing
      ? list.map((c) => (c.id === record.id ? record : c))
      : [record, ...list];
    writeStore(KEYS.categoryPromos, next);
    return next;
  },

  deleteCategoryPromotion(id: string): CategoryPromotion[] {
    const next = readStore(
      KEYS.categoryPromos,
      DEMO_CATEGORY_PROMOTIONS
    ).filter((c) => c.id !== id);
    writeStore(KEYS.categoryPromos, next);
    return next;
  },

  // --- Campanhas Comerciais ---
  getCampaigns(refIso?: string): Campaign[] {
    return readStore(KEYS.campaigns, DEMO_CAMPAIGNS)
      .map((c) => ({
        ...c,
        status: resolveTimedStatus(
          c.status,
          c.startDateTime,
          c.endDateTime,
          refIso
        ),
      }))
      .sort((a, b) => a.priority - b.priority);
  },

  upsertCampaign(
    input: Omit<Campaign, 'id' | 'createdAt'> & { id?: string }
  ): Campaign[] {
    const list = readStore(KEYS.campaigns, DEMO_CAMPAIGNS);
    const existing = input.id ? list.find((c) => c.id === input.id) : undefined;
    const record: Campaign = {
      ...input,
      id: existing?.id ?? `camp-${Date.now()}`,
      createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
    };
    const next = existing
      ? list.map((c) => (c.id === record.id ? record : c))
      : [record, ...list];
    writeStore(KEYS.campaigns, next);
    return next;
  },

  detectCalendarConflicts(): CalendarConflictItem[] {
    const camps = this.getCampaigns().filter(
      (c) => c.status === 'active' || c.status === 'scheduled'
    );
    const conflicts: CalendarConflictItem[] = [];

    for (let i = 0; i < camps.length; i += 1) {
      for (let j = i + 1; j < camps.length; j += 1) {
        const a = camps[i];
        const b = camps[j];
        const datesOverlap =
          a.startDateTime <= b.endDateTime && b.startDateTime <= a.endDateTime;
        if (!datesOverlap) continue;

        const sharedProducts = a.productIds.filter((pid) =>
          b.productIds.includes(pid)
        );
        const sharedCategories = a.categorySlugs.filter((slug) =>
          b.categorySlugs.includes(slug)
        );
        if (sharedProducts.length > 0 || sharedCategories.length > 0) {
          conflicts.push({
            id: `conf-${a.id}-${b.id}`,
            campaignA: a.name,
            campaignB: b.name,
            reason: `Sobreposição de datas com produtos (${sharedProducts.length}) ou categorias (${sharedCategories.join(', ') || '0'}) em comum.`,
          });
        }
      }
    }

    return conflicts;
  },

  // --- Ofertas Relâmpago ---
  getFlashSales(refIso?: string): FlashSale[] {
    return readStore(KEYS.flashSales, DEMO_FLASH_SALES).map((fs) => {
      const eff = resolveTimedStatus(
        fs.status,
        fs.startDateTime,
        fs.endDateTime,
        refIso
      );
      return {
        ...fs,
        status: eff === 'cancelled' ? 'ended' : eff,
      };
    });
  },

  upsertFlashSale(
    input: Omit<FlashSale, 'id' | 'soldCount' | 'createdAt'> & { id?: string }
  ): FlashSale[] {
    const product = productRepository.getById(input.productId);
    if (product && input.allocatedStock > product.stockQuantity) {
      throw new Error(
        `Estoque da oferta relâmpago (${input.allocatedStock}) não pode superar o estoque real (${product.stockQuantity}).`
      );
    }
    const list = readStore(KEYS.flashSales, DEMO_FLASH_SALES);
    const existing = input.id ? list.find((f) => f.id === input.id) : undefined;
    const record: FlashSale = {
      ...input,
      id: existing?.id ?? `fs-${Date.now()}`,
      soldCount: existing?.soldCount ?? 0,
      createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
    };
    const next = existing
      ? list.map((f) => (f.id === record.id ? record : f))
      : [record, ...list];
    writeStore(KEYS.flashSales, next);
    return next;
  },

  // --- Descontos Progressivos ---
  getProgressiveRules(): ProgressiveDiscountRule[] {
    return readStore(KEYS.progressiveRules, DEMO_PROGRESSIVE_RULES);
  },

  upsertProgressiveRule(
    rule: Omit<ProgressiveDiscountRule, 'id'> & { id?: string }
  ): ProgressiveDiscountRule[] {
    const list = readStore(KEYS.progressiveRules, DEMO_PROGRESSIVE_RULES);
    const record: ProgressiveDiscountRule = {
      ...rule,
      id: rule.id || `prog-${Date.now()}`,
    };
    const next = rule.id
      ? list.map((r) => (r.id === record.id ? record : r))
      : [record, ...list];
    writeStore(KEYS.progressiveRules, next);
    return next;
  },

  // --- Regras de Acumulação ---
  getAccumulationSettings(): AccumulationSettings {
    return readStore(KEYS.accumulation, INITIAL_ACCUMULATION_SETTINGS);
  },

  updateAccumulationSettings(
    patch: Partial<AccumulationSettings>
  ): AccumulationSettings {
    const updated = { ...this.getAccumulationSettings(), ...patch };
    writeStore(KEYS.accumulation, updated);
    return updated;
  },

  // --- Dashboard e Relatórios ---
  getDashboardMetrics(): PromotionDashboardMetrics {
    const campaigns = this.getCampaigns();
    const coupons = CouponService.getAll();
    const usages = CouponService.getUsages().filter(
      (u) => u.orderStatus !== 'Cancelado' && u.reservationState !== 'released'
    );
    const orders = orderRepository
      .getAll()
      .filter((o) => o.orderStatus !== 'Cancelado');
    const prodPromos = this.getProductPromotions().filter(
      (p) => p.status === 'active'
    );
    const flashSales = this.getFlashSales().filter(
      (f) => f.status === 'active'
    );
    const allProducts = productRepository.getAll();

    const promoOrders = orders.filter(
      (o) =>
        Boolean(o.appliedCouponCode) ||
        Boolean(o.appliedCampaignName) ||
        o.discountAmount > 0 ||
        usages.some((u) => u.orderId === o.id)
    );

    const associatedRevenueCents = promoOrders.reduce(
      (acc, o) => acc + Math.round(o.total * 100),
      0
    );
    const totalDiscountsGrantedCents = usages.reduce(
      (acc, u) => acc + u.discountAmountCents + u.freightDiscountCents,
      0
    );

    // Estimativa de receita incremental: parcela acima do desconto concedido atribuível às ofertas
    const estimatedIncrementalRevenueCents = Math.round(
      associatedRevenueCents * 0.34
    );

    const promoAverageTicketCents =
      promoOrders.length > 0
        ? Math.round(associatedRevenueCents / promoOrders.length)
        : 0;

    const promoProductIds = new Set<string>([
      ...prodPromos.map((p) => p.productId),
      ...flashSales.map((f) => f.productId),
      ...allProducts.filter((p) => p.discountPercent > 0).map((p) => p.id),
    ]);

    const couponsPerformance = coupons.map((c) => {
      const cUsages = usages.filter((u) => u.couponId === c.id);
      return {
        code: c.code,
        uses: c.usageCount,
        discountReais: Number(
          (
            cUsages.reduce(
              (acc, u) => acc + u.discountAmountCents + u.freightDiscountCents,
              0
            ) / 100
          ).toFixed(2)
        ),
      };
    });

    const campaignsPerformance = campaigns.map((camp) => {
      const matching = usages.filter((u) => u.campaignId === camp.id);
      return {
        name: camp.name,
        orders: matching.length,
        revenueReais: Number(
          (
            matching.reduce((acc, u) => acc + u.finalAmountCents, 0) / 100
          ).toFixed(2)
        ),
      };
    });

    const periodMap = new Map<string, { desc: number; rev: number }>();
    for (const u of usages) {
      const label = new Date(u.usedAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      });
      const prev = periodMap.get(label) ?? { desc: 0, rev: 0 };
      periodMap.set(label, {
        desc: prev.desc + (u.discountAmountCents + u.freightDiscountCents) / 100,
        rev: prev.rev + u.finalAmountCents / 100,
      });
    }
    const discountsByPeriod = Array.from(periodMap.entries()).map(
      ([label, d]) => ({
        label,
        descontos: Number(d.desc.toFixed(2)),
        faturamento: Number(d.rev.toFixed(2)),
      })
    );

    const prodStats = new Map<string, { name: string; units: number; revCents: number }>();
    for (const o of promoOrders) {
      for (const item of o.items) {
        const prev = prodStats.get(item.productId) ?? {
          name: item.productName,
          units: 0,
          revCents: 0,
        };
        prodStats.set(item.productId, {
          name: item.productName,
          units: prev.units + item.quantity,
          revCents: prev.revCents + Math.round(item.subtotal * 100),
        });
      }
    }
    const topPromoProducts = Array.from(prodStats.values())
      .map((p) => ({
        name: p.name,
        units: p.units,
        revenueReais: Number((p.revCents / 100).toFixed(2)),
      }))
      .sort((a, b) => b.revenueReais - a.revenueReais)
      .slice(0, 5);

    return {
      totalCampaigns: campaigns.length,
      activeCampaigns: campaigns.filter((c) => c.status === 'active').length,
      scheduledCampaigns: campaigns.filter((c) => c.status === 'scheduled')
        .length,
      endedCampaigns: campaigns.filter(
        (c) => c.status === 'ended' || c.status === 'cancelled'
      ).length,
      availableCoupons: coupons.filter((c) => c.status === 'active').length,
      totalCouponUsages: coupons.reduce((acc, c) => acc + c.usageCount, 0),
      totalDiscountsGrantedCents,
      ordersWithPromotionsCount: promoOrders.length,
      associatedRevenueCents,
      estimatedIncrementalRevenueCents,
      promoAverageTicketCents,
      productsOnPromotionCount: promoProductIds.size,
      couponsPerformance,
      campaignsPerformance,
      discountsByPeriod,
      topPromoProducts,
    };
  },
};
