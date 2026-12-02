import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CampaignService } from '../services/campaignService';
import { CouponService } from '../services/couponService';
import type {
  AccumulationSettings,
  Campaign,
  CategoryPromotion,
  Coupon,
  CouponStatus,
  FlashSale,
  ProductPromotion,
  ProgressiveDiscountRule,
} from '../types/promotion';

export const PROMOTIONS_QUERY_KEY = ['promotions'] as const;

export function useCouponsQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'coupons'],
    queryFn: () => CouponService.getAll(),
  });
}

export function useCouponUsagesQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'usages'],
    queryFn: () => CouponService.getUsages(),
  });
}

export function useProductPromotionsQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'product-promos'],
    queryFn: () => CampaignService.getProductPromotions(),
  });
}

export function useCategoryPromotionsQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'category-promos'],
    queryFn: () => CampaignService.getCategoryPromotions(),
  });
}

export function useCampaignsQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'campaigns'],
    queryFn: () => CampaignService.getCampaigns(),
  });
}

export function useFlashSalesQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'flash-sales'],
    queryFn: () => CampaignService.getFlashSales(),
  });
}

export function useProgressiveRulesQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'progressive'],
    queryFn: () => CampaignService.getProgressiveRules(),
  });
}

export function useAccumulationSettingsQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'accumulation'],
    queryFn: () => CampaignService.getAccumulationSettings(),
  });
}

export function usePromotionMetricsQuery() {
  return useQuery({
    queryKey: [...PROMOTIONS_QUERY_KEY, 'metrics'],
    queryFn: () => CampaignService.getDashboardMetrics(),
  });
}

export function usePromotionMutations() {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: PROMOTIONS_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['shipping'] });
  };

  const upsertCoupon = useMutation({
    mutationFn: async (
      input: Omit<
        Coupon,
        'id' | 'usageCount' | 'reservedCount' | 'createdAt'
      > & { id?: string }
    ) => CouponService.upsert(input),
    onSuccess: invalidateAll,
  });

  const duplicateCoupon = useMutation({
    mutationFn: async (id: string) => CouponService.duplicate(id),
    onSuccess: invalidateAll,
  });

  const setCouponStatus = useMutation({
    mutationFn: async (params: { id: string; status: CouponStatus }) =>
      CouponService.setStatus(params.id, params.status),
    onSuccess: invalidateAll,
  });

  const deleteOrArchiveCoupon = useMutation({
    mutationFn: async (id: string) => CouponService.deleteOrArchive(id),
    onSuccess: invalidateAll,
  });

  const upsertProductPromo = useMutation({
    mutationFn: async (
      input: Omit<
        ProductPromotion,
        'id' | 'soldCount' | 'priceHistory' | 'createdAt'
      > & { id?: string }
    ) => CampaignService.upsertProductPromotion(input),
    onSuccess: invalidateAll,
  });

  const upsertCategoryPromo = useMutation({
    mutationFn: async (
      input: Omit<CategoryPromotion, 'id' | 'createdAt'> & { id?: string }
    ) => CampaignService.upsertCategoryPromotion(input),
    onSuccess: invalidateAll,
  });

  const deleteCategoryPromo = useMutation({
    mutationFn: async (id: string) =>
      CampaignService.deleteCategoryPromotion(id),
    onSuccess: invalidateAll,
  });

  const upsertCampaign = useMutation({
    mutationFn: async (
      input: Omit<Campaign, 'id' | 'createdAt'> & { id?: string }
    ) => CampaignService.upsertCampaign(input),
    onSuccess: invalidateAll,
  });

  const upsertFlashSale = useMutation({
    mutationFn: async (
      input: Omit<FlashSale, 'id' | 'soldCount' | 'createdAt'> & {
        id?: string;
      }
    ) => CampaignService.upsertFlashSale(input),
    onSuccess: invalidateAll,
  });

  const upsertProgressiveRule = useMutation({
    mutationFn: async (
      rule: Omit<ProgressiveDiscountRule, 'id'> & { id?: string }
    ) => CampaignService.upsertProgressiveRule(rule),
    onSuccess: invalidateAll,
  });

  const updateAccumulationSettings = useMutation({
    mutationFn: async (patch: Partial<AccumulationSettings>) =>
      CampaignService.updateAccumulationSettings(patch),
    onSuccess: invalidateAll,
  });

  return {
    upsertCoupon,
    duplicateCoupon,
    setCouponStatus,
    deleteOrArchiveCoupon,
    upsertProductPromo,
    upsertCategoryPromo,
    deleteCategoryPromo,
    upsertCampaign,
    upsertFlashSale,
    upsertProgressiveRule,
    updateAccumulationSettings,
  };
}
