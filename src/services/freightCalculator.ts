import {
  INITIAL_ASSEMBLY_SERVICES,
  INITIAL_COMMERCIAL_SHIPPING_SETTINGS,
  INITIAL_DELIVERY_REGIONS,
  INITIAL_FREE_SHIPPING_CAMPAIGNS,
  INITIAL_FREIGHT_RULES,
  INITIAL_SHIPPING_METHODS,
} from '../data/shippingConfig';
import type { Product } from '../types';
import type {
  AssemblyServiceConfig,
  CommercialShippingSettings,
  DeliveryRegion,
  FreeShippingCampaign,
  FreightQuoteMethodOption,
  FreightQuoteResult,
  FreightRule,
  PackageDimensionsCm,
  ShippingMethodConfig,
} from '../types/shipping';
import { toCents } from './installmentCalculator';
import { onlyDigits } from '../utils/validators';

export interface FreightCartItemInput {
  product: Product;
  quantity: number;
  weightKgOverride?: number;
  dimensionsCmOverride?: PackageDimensionsCm;
}

export function resolveProductDimensionsCm(product: Product): PackageDimensionsCm {
  const height = product.heightCm > 0 ? product.heightCm : 85;
  const width = product.widthCm > 0 ? product.widthCm : 120;
  const depth = product.depthCm > 0 ? product.depthCm : 75;
  return { height, width, depth };
}

export function resolveProductWeightKg(product: Product): number {
  if (product.shippingWeightKg > 0) return product.shippingWeightKg;
  if (product.weightKg > 0) return product.weightKg;
  return 25;
}

export function addBusinessDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, days));
  return d.toISOString().slice(0, 10);
}

export const FreightCalculator = {
  resolveRegion(
    cepDigits: string,
    regions: DeliveryRegion[],
    cityHint?: string,
    stateHint?: string
  ): DeliveryRegion | null {
    const cleanCep = onlyDigits(cepDigits).padEnd(8, '0').slice(0, 8);
    const activeRegions = [...regions]
      .filter((r) => r.status === 'active')
      .sort((a, b) => b.priority - a.priority);

    // Regra única pela maior prioridade para evitar conflito entre faixas
    for (const region of activeRegions) {
      if (region.scopeType === 'zip_range' && region.zipStart && region.zipEnd) {
        const start = onlyDigits(region.zipStart).padStart(8, '0');
        const end = onlyDigits(region.zipEnd).padStart(8, '9');
        if (cleanCep.length === 8 && cleanCep >= start && cleanCep <= end) {
          return region;
        }
      } else if (region.scopeType === 'city' && region.city && cityHint) {
        if (
          region.city.trim().toLowerCase() === cityHint.trim().toLowerCase()
        ) {
          return region;
        }
      } else if (region.scopeType === 'state' && region.state && stateHint) {
        if (
          region.state.trim().toUpperCase() === stateHint.trim().toUpperCase()
        ) {
          return region;
        }
      } else if (region.scopeType === 'custom') {
        return region;
      }
    }

    return activeRegions[0] ?? null;
  },

  calculateQuote(params: {
    cep: string;
    items: FreightCartItemInput[];
    subtotalCents: number;
    cityHint?: string;
    stateHint?: string;
    methods?: ShippingMethodConfig[];
    regions?: DeliveryRegion[];
    rules?: FreightRule[];
    campaigns?: FreeShippingCampaign[];
    assemblyServices?: AssemblyServiceConfig[];
    settings?: CommercialShippingSettings;
  }): FreightQuoteResult {
    const cepDigits = onlyDigits(params.cep);
    const methods = (params.methods ?? INITIAL_SHIPPING_METHODS)
      .filter((m) => m.enabled)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const regions = params.regions ?? INITIAL_DELIVERY_REGIONS;
    const rules = (params.rules ?? INITIAL_FREIGHT_RULES)
      .filter((r) => r.active)
      .sort((a, b) => b.priority - a.priority);
    const campaigns = params.campaigns ?? INITIAL_FREE_SHIPPING_CAMPAIGNS;
    const assemblyServices =
      params.assemblyServices ?? INITIAL_ASSEMBLY_SERVICES;
    const settings =
      params.settings ?? INITIAL_COMMERCIAL_SHIPPING_SETTINGS;

    const matchedRegion = this.resolveRegion(
      cepDigits,
      regions,
      params.cityHint,
      params.stateHint
    );

    let totalWeightKg = 0;
    let totalVolumeM3 = 0;
    const maxItemDimensionsCm: PackageDimensionsCm = {
      height: 0,
      width: 0,
      depth: 0,
    };

    for (const entry of params.items) {
      const qty = Math.max(1, entry.quantity);
      const unitWeight =
        entry.weightKgOverride ?? resolveProductWeightKg(entry.product);
      const dims =
        entry.dimensionsCmOverride ?? resolveProductDimensionsCm(entry.product);

      totalWeightKg += unitWeight * qty;
      const unitVolM3 = (dims.height * dims.width * dims.depth) / 1_000_000;
      totalVolumeM3 += unitVolM3 * qty;

      maxItemDimensionsCm.height = Math.max(
        maxItemDimensionsCm.height,
        dims.height
      );
      maxItemDimensionsCm.width = Math.max(
        maxItemDimensionsCm.width,
        dims.width
      );
      maxItemDimensionsCm.depth = Math.max(
        maxItemDimensionsCm.depth,
        dims.depth
      );
    }

    totalWeightKg = Number(totalWeightKg.toFixed(2));
    totalVolumeM3 = Number(totalVolumeM3.toFixed(3));

    const todayIso = new Date().toISOString().slice(0, 10);
    const activeCampaign = campaigns.find(
      (c) =>
        c.active &&
        (!c.startDate || c.startDate <= todayIso) &&
        (!c.endDate || c.endDate >= todayIso)
    );

    let freeShippingCampaignInfo: FreightQuoteResult['freeShippingCampaignInfo'] =
      null;

    if (activeCampaign) {
      const regionMatch =
        activeCampaign.regionIds.length === 0 ||
        (matchedRegion !== null &&
          activeCampaign.regionIds.includes(matchedRegion.id));
      const productsMatch =
        activeCampaign.productIds.length === 0 ||
        params.items.some((i) =>
          activeCampaign.productIds.includes(i.product.id)
        );
      const categoriesMatch =
        activeCampaign.categorySlugs.length === 0 ||
        params.items.some((i) =>
          activeCampaign.categorySlugs.includes(i.product.categorySlug)
        );

      const eligibleByScope = regionMatch && productsMatch && categoriesMatch;
      const missingCents = Math.max(
        0,
        activeCampaign.minOrderCents - params.subtotalCents
      );
      const qualified = eligibleByScope && missingCents === 0;
      const progressPercent =
        activeCampaign.minOrderCents > 0
          ? Math.min(
              100,
              Math.round(
                (params.subtotalCents / activeCampaign.minOrderCents) * 100
              )
            )
          : 100;

      freeShippingCampaignInfo = {
        campaignName: activeCampaign.name,
        minOrderCents: activeCampaign.minOrderCents,
        currentSubtotalCents: params.subtotalCents,
        missingCents,
        progressPercent,
        qualified,
        reasonIfNotQualified: !regionMatch
          ? 'Região fora da campanha promocional de frete grátis.'
          : !productsMatch || !categoriesMatch
          ? 'Produtos fora dos itens participantes da campanha.'
          : undefined,
      };
    }

    const restrictions: string[] = [];
    const options: FreightQuoteMethodOption[] = [];

    if (
      matchedRegion &&
      totalWeightKg > matchedRegion.maxWeightKg
    ) {
      restrictions.push(
        `Peso total (${totalWeightKg} kg) excede o limite regional de ${matchedRegion.maxWeightKg} kg.`
      );
    }

    for (const method of methods) {
      // Compatibilidade regional
      const regionSupportsMethod =
        !matchedRegion ||
        ((matchedRegion.availableMethodIds.includes(method.id) ||
          method.supportedRegionIds.includes(matchedRegion.id)) &&
          (!method.requiresAddress ||
            params.subtotalCents >= matchedRegion.minOrderCents ||
            params.subtotalCents === 0));

      if (!regionSupportsMethod) {
        if (method.requiresAddress && matchedRegion) {
          restrictions.push(
            `${method.name}: indisponível para ${matchedRegion.name} ou pedido abaixo do mínimo regional.`
          );
        }
        continue;
      }

      // Compatibilidade de peso e dimensões
      if (totalWeightKg > method.maxWeightKg) {
        restrictions.push(
          `${method.name}: excede o limite de peso (${method.maxWeightKg} kg).`
        );
        continue;
      }

      if (
        maxItemDimensionsCm.height > method.maxDimensionsCm.height ||
        maxItemDimensionsCm.width > method.maxDimensionsCm.width ||
        maxItemDimensionsCm.depth > method.maxDimensionsCm.depth
      ) {
        restrictions.push(
          `${method.name}: dimensões da embalagem (${maxItemDimensionsCm.height}×${maxItemDimensionsCm.width}×${maxItemDimensionsCm.depth} cm) excedem o limite (${method.maxDimensionsCm.height}×${method.maxDimensionsCm.width}×${method.maxDimensionsCm.depth} cm).`
        );
        continue;
      }

      // Cálculo demonstrativo base
      let priceCents = method.basePriceCents;
      let appliedRuleName = 'Tarifa base da modalidade';

      if (method.code === 'store_pickup') {
        priceCents = 0;
        appliedRuleName = 'Retirada gratuita na loja';
      } else if (matchedRegion) {
        const regionalCalc =
          matchedRegion.fixedFeeCents +
          Math.round(totalWeightKg * matchedRegion.perKgCents) +
          Math.round(totalVolumeM3 * matchedRegion.perCubicMeterCents);

        if (method.code === 'express') {
          priceCents = Math.max(method.basePriceCents, regionalCalc + 4900);
          appliedRuleName = `Expresso + ${matchedRegion.name}`;
        } else if (method.code === 'assembly_delivery') {
          priceCents = Math.max(method.basePriceCents, regionalCalc + 6900);
          appliedRuleName = `Entrega + Montagem (${matchedRegion.name})`;
        } else {
          priceCents = Math.max(method.basePriceCents, regionalCalc);
          appliedRuleName = `Região ${matchedRegion.name} (peso/cubagem)`;
        }
      }

      // Regras extras de peso/volume/valor
      for (const rule of rules) {
        const appliesToMethod =
          rule.methodIds.length === 0 || rule.methodIds.includes(method.id);
        const appliesToRegion =
          !rule.regionId ||
          (matchedRegion && rule.regionId === matchedRegion.id);
        if (!appliesToMethod || !appliesToRegion) continue;

        if (rule.type === 'free_pickup' && method.code === 'store_pickup') {
          priceCents = 0;
          appliedRuleName = rule.name;
          break;
        }
        if (
          rule.type === 'weight_range' &&
          (rule.minWeightKg === undefined || totalWeightKg >= rule.minWeightKg) &&
          (rule.maxWeightKg === undefined || totalWeightKg <= rule.maxWeightKg)
        ) {
          priceCents += rule.extraFeeCents;
          appliedRuleName = `${appliedRuleName} + ${rule.name}`;
        }
        if (
          rule.type === 'volume' &&
          (rule.minVolumeM3 === undefined || totalVolumeM3 >= rule.minVolumeM3) &&
          (rule.maxVolumeM3 === undefined || totalVolumeM3 <= rule.maxVolumeM3)
        ) {
          priceCents += rule.extraFeeCents;
          appliedRuleName = `${appliedRuleName} + ${rule.name}`;
        }
        if (
          rule.type === 'fixed' &&
          method.code !== 'store_pickup'
        ) {
          priceCents = rule.baseFeeCents;
          appliedRuleName = rule.name;
        }
        if (
          rule.type === 'free_above' &&
          rule.minOrderCents !== undefined &&
          params.subtotalCents >= rule.minOrderCents
        ) {
          priceCents = 0;
          appliedRuleName = rule.name;
        }
      }

      const originalPriceCents = priceCents;
      let discountCents = 0;
      let isFreeShipping = priceCents === 0;

      // Campanha de Frete Grátis
      if (
        activeCampaign &&
        freeShippingCampaignInfo?.qualified &&
        (activeCampaign.methodIds.length === 0 ||
          activeCampaign.methodIds.includes(method.id))
      ) {
        discountCents = originalPriceCents;
        priceCents = 0;
        isFreeShipping = true;
        appliedRuleName = `Campanha: ${activeCampaign.name}`;
      } else if (
        matchedRegion?.freeShippingMinCents !== null &&
        matchedRegion?.freeShippingMinCents !== undefined &&
        params.subtotalCents >= matchedRegion.freeShippingMinCents &&
        method.code !== 'express' &&
        method.code !== 'assembly_delivery'
      ) {
        discountCents = originalPriceCents;
        priceCents = 0;
        isFreeShipping = true;
        appliedRuleName = `Frete grátis regional acima de R$ ${(
          matchedRegion.freeShippingMinCents / 100
        ).toFixed(2)}`;
      }

      const minDays = matchedRegion
        ? Math.max(1, Math.min(method.minDays, matchedRegion.minDays))
        : method.minDays;
      const maxDays = matchedRegion
        ? Math.max(minDays, Math.max(method.maxDays, matchedRegion.minDays))
        : method.maxDays;

      options.push({
        methodId: method.id,
        methodCode: method.code,
        methodName: method.name,
        orderDeliveryType: method.orderDeliveryType,
        description: method.description,
        priceCents,
        originalPriceCents,
        discountCents,
        minDays,
        maxDays,
        estimatedDateIso: addBusinessDaysIso(maxDays),
        appliedRuleName,
        isFreeShipping,
        requiresAddress: method.requiresAddress,
      });
    }

    // Serviços opcionais de montagem
    const eligibleAssemblyServices =
      settings.assemblyServicesModuleEnabled &&
      (!matchedRegion || matchedRegion.assemblyAvailable)
        ? assemblyServices.filter((svc) => {
            if (!svc.enabled) return false;
            const regOk =
              svc.regionIds.length === 0 ||
              (matchedRegion !== null &&
                svc.regionIds.includes(matchedRegion.id));
            const catOk =
              svc.categorySlugs.length === 0 ||
              params.items.some((i) =>
                svc.categorySlugs.includes(i.product.categorySlug)
              );
            const prodOk =
              svc.productIds.length === 0 ||
              params.items.some((i) =>
                svc.productIds.includes(i.product.id)
              );
            return regOk && catOk && prodOk;
          })
        : [];

    return {
      cepDigits,
      matchedRegion,
      totalWeightKg,
      totalVolumeM3,
      maxItemDimensionsCm,
      options,
      restrictions,
      eligibleAssemblyServices,
      freeShippingCampaignInfo,
      isDemonstrative: true,
    };
  },

  calculateCartEstimateCents(product: Product, quantity: number): number {
    return toCents(product.price) * Math.max(1, quantity);
  },
};
