import type { Product } from './index';
import type { PaymentMethod } from './order';

export type DiscountKind =
  | 'percentage'
  | 'fixed'
  | 'free_shipping'
  | 'first_purchase'
  | 'category'
  | 'product'
  | 'quantity_tier'
  | 'progressive'
  | 'customer_exclusive'
  | 'payment_method'
  | 'min_order_value'
  | 'buy_x_get_discount'
  | 'buy_x_discount_on_y';

export type CustomerEligibilityGroup =
  | 'all'
  | 'first_purchase'
  | 'recurring'
  | 'vip'
  | 'inactive'
  | 'reseller'
  | 'selected_customers'
  | 'custom_tag';

export type CouponStatus =
  | 'active'
  | 'scheduled'
  | 'paused'
  | 'ended'
  | 'exhausted';

export type CampaignLifecycleStatus =
  | 'active'
  | 'scheduled'
  | 'paused'
  | 'cancelled'
  | 'ended';

export interface Coupon {
  id: string;
  internalName: string;
  code: string;
  description: string;
  discountKind: DiscountKind;
  discountValue: number;
  minOrderCents: number;
  maxDiscountCents: number | null;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  totalUsageLimit: number | null;
  usageCount: number;
  reservedCount: number;
  perCustomerLimit: number | null;
  productIds: string[];
  categorySlugs: string[];
  customerEligibility: CustomerEligibilityGroup;
  eligibleCustomerIds: string[];
  eligibleTagIds: string[];
  allowedPaymentMethods: PaymentMethod[];
  allowedRegionIds: string[];
  allowAccumulation: boolean;
  minQuantity?: number;
  buyProductId?: string;
  rewardProductId?: string;
  status: CouponStatus;
  createdAt: string;
}

export interface ProductPromoPriceHistory {
  id: string;
  priceCents: number;
  note: string;
  changedAt: string;
}

export interface ProductPromotion {
  id: string;
  productId: string;
  originalPriceCents: number;
  promoPriceCents: number;
  discountPercent: number;
  startDateTime: string;
  endDateTime: string;
  campaignStockLimit: number | null;
  soldCount: number;
  perCustomerLimit: number | null;
  featuredOnHome: boolean;
  badgeLabel: string;
  status: 'active' | 'scheduled' | 'paused' | 'ended';
  priceHistory: ProductPromoPriceHistory[];
  createdAt: string;
}

export interface CategoryPromotion {
  id: string;
  name: string;
  categorySlug: string;
  subcategoryNames: string[];
  discountPercent: number;
  includedProductIds: string[];
  excludedProductIds: string[];
  freeShippingEnabled: boolean;
  startDateTime: string;
  endDateTime: string;
  status: 'active' | 'scheduled' | 'paused' | 'ended';
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  description: string;
  bannerImage: string;
  accentColor: string;
  commercialTitle: string;
  subtitle: string;
  ctaText: string;
  targetLink: string;
  productIds: string[];
  categorySlugs: string[];
  discountPercent: number;
  startDateTime: string;
  endDateTime: string;
  priority: number;
  status: CampaignLifecycleStatus;
  featuredOnHome: boolean;
  createdAt: string;
}

export interface FlashSale {
  id: string;
  title: string;
  productId: string;
  promoPriceCents: number;
  startDateTime: string;
  endDateTime: string;
  allocatedStock: number;
  soldCount: number;
  perCustomerLimit: number | null;
  badgeLabel: string;
  featuredOnHome: boolean;
  status: 'active' | 'scheduled' | 'paused' | 'ended';
  createdAt: string;
}

export interface ProgressiveTier {
  id: string;
  minThreshold: number;
  discountPercent: number;
  label: string;
}

export interface ProgressiveDiscountRule {
  id: string;
  name: string;
  mode: 'quantity' | 'order_value';
  tiers: ProgressiveTier[];
  allowMultipleTiers: boolean;
  allowAccumulation: boolean;
  productIds: string[];
  categorySlugs: string[];
  startDateTime: string;
  endDateTime: string;
  active: boolean;
}

export interface AccumulationSettings {
  allowPromoPriceWithCoupon: boolean;
  allowCouponWithPixDiscount: boolean;
  allowProgressiveWithCoupon: boolean;
  allowFreeShippingWithCoupon: boolean;
  allowCampaignWithProductPromo: boolean;
  priorityOrder: (
    | 'flash_sale'
    | 'product_promo'
    | 'category_promo'
    | 'campaign'
    | 'progressive'
    | 'coupon'
    | 'pix'
  )[];
  timezone: string;
}

export interface CouponUsageRecord {
  id: string;
  couponId?: string;
  couponCode?: string;
  campaignId?: string;
  campaignName?: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerNameSnapshot: string;
  usedAt: string;
  originalAmountCents: number;
  discountAmountCents: number;
  freightDiscountCents: number;
  finalAmountCents: number;
  orderStatus: string;
  reservationState: 'reserved' | 'confirmed' | 'released';
}

export interface EffectiveProductOffer {
  product: Product;
  originalPriceCents: number;
  effectivePriceCents: number;
  discountCents: number;
  discountPercent: number;
  sourceType:
    | 'flash_sale'
    | 'product_promo'
    | 'category_promo'
    | 'campaign'
    | 'catalog_promo'
    | 'none';
  sourceId?: string;
  sourceName?: string;
  badgeLabel?: string;
  endDateTime?: string;
  isFlashSale: boolean;
  remainingPromoStock: number | null;
  isSoldOut: boolean;
}

export interface ProgressiveNextTierHint {
  ruleName: string;
  mode: 'quantity' | 'order_value';
  currentPercent: number;
  nextPercent: number;
  missingAmountOrQty: number;
  progressPercent: number;
  message: string;
}

export interface DiscountEvaluationResult {
  evaluatedItems: {
    product: Product;
    quantity: number;
    originalUnitCents: number;
    effectiveUnitCents: number;
    itemDiscountTotalCents: number;
    subtotalCents: number;
    offerSource?: string;
  }[];
  originalSubtotalCents: number;
  effectiveSubtotalCents: number;
  itemPromosDiscountCents: number;
  progressiveDiscountCents: number;
  progressiveNextTierHint: ProgressiveNextTierHint | null;
  couponDiscountCents: number;
  couponFreeShippingGranted: boolean;
  appliedCoupon: Coupon | null;
  couponRejectionReason: string | null;
  methodDiscountCents: number;
  freightDiscountCents: number;
  totalSavedCents: number;
  finalPayableBeforeFreightCents: number;
  appliedCampaignNames: string[];
  appliedRules: { name: string; savedCents: number }[];
  rejectedRules: { name: string; reason: string }[];
}

export interface PromotionDashboardMetrics {
  totalCampaigns: number;
  activeCampaigns: number;
  scheduledCampaigns: number;
  endedCampaigns: number;
  availableCoupons: number;
  totalCouponUsages: number;
  totalDiscountsGrantedCents: number;
  ordersWithPromotionsCount: number;
  associatedRevenueCents: number;
  estimatedIncrementalRevenueCents: number;
  promoAverageTicketCents: number;
  productsOnPromotionCount: number;
  couponsPerformance: { code: string; uses: number; discountReais: number }[];
  campaignsPerformance: {
    name: string;
    orders: number;
    revenueReais: number;
  }[];
  discountsByPeriod: { label: string; descontos: number; faturamento: number }[];
  topPromoProducts: { name: string; units: number; revenueReais: number }[];
}

export interface LaravelValidateCouponRequest {
  code: string;
  customerId?: string;
  paymentMethod?: PaymentMethod;
  regionId?: string;
  items: { productId: string; quantity: number }[];
}

export interface LaravelReserveCouponUsageContract {
  couponId: string;
  orderId: string;
  customerId: string;
  idempotencyKey: string;
}
