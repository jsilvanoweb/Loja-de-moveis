import type {
  AccumulationSettings,
  CampaignLifecycleStatus,
  CouponStatus,
  CustomerEligibilityGroup,
  DiscountKind,
} from '../types/promotion';
import { STORE_CONFIG } from './storeConfig';

export const DISCOUNT_KIND_LABELS: Record<DiscountKind, string> = {
  percentage: 'Percentual (%)',
  fixed: 'Valor fixo (R$)',
  free_shipping: 'Frete grátis',
  first_purchase: 'Primeira compra',
  category: 'Por categoria',
  product: 'Por produto específico',
  quantity_tier: 'Por quantidade mínima',
  progressive: 'Desconto progressivo',
  customer_exclusive: 'Exclusivo de clientes/grupo',
  payment_method: 'Por forma de pagamento',
  min_order_value: 'Acima de valor mínimo',
  buy_x_get_discount: 'Compre X un. e ganhe desconto',
  buy_x_discount_on_y: 'Compre X e ganhe desconto em Y',
};

export const CUSTOMER_ELIGIBILITY_LABELS: Record<
  CustomerEligibilityGroup,
  string
> = {
  all: 'Todos os clientes',
  first_purchase: 'Primeira compra',
  recurring: 'Clientes recorrentes',
  vip: 'Clientes VIP',
  inactive: 'Clientes inativos (reativação)',
  reseller: 'Revendedores / Arquitetos / PJ',
  selected_customers: 'Clientes selecionados',
  custom_tag: 'Etiquetas personalizadas',
};

export const COUPON_STATUS_LABELS: Record<CouponStatus, string> = {
  active: 'Ativo',
  scheduled: 'Programado',
  paused: 'Pausado',
  ended: 'Encerrado',
  exhausted: 'Esgotado',
};

export const COUPON_STATUS_STYLES: Record<CouponStatus, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  paused: 'bg-amber-50 text-amber-800 border-amber-200',
  ended: 'bg-stone-100 text-stone-600 border-stone-200',
  exhausted: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignLifecycleStatus, string> = {
  active: 'Ativa',
  scheduled: 'Programada',
  paused: 'Pausada',
  cancelled: 'Cancelada',
  ended: 'Encerrada',
};

export const CAMPAIGN_STATUS_STYLES: Record<CampaignLifecycleStatus, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  paused: 'bg-amber-50 text-amber-800 border-amber-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  ended: 'bg-stone-100 text-stone-600 border-stone-200',
};

export const INITIAL_ACCUMULATION_SETTINGS: AccumulationSettings = {
  allowPromoPriceWithCoupon: true,
  allowCouponWithPixDiscount: true,
  allowProgressiveWithCoupon: false,
  allowFreeShippingWithCoupon: true,
  allowCampaignWithProductPromo: false,
  priorityOrder: [
    'flash_sale',
    'product_promo',
    'category_promo',
    'campaign',
    'progressive',
    'coupon',
    'pix',
  ],
  timezone: 'America/Sao_Paulo',
};

export function buildPromotionWhatsAppMessage(params: {
  campaignName: string;
  couponCode?: string;
  conditions: string;
  endDateTime: string;
  productsList?: string[];
}): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://meular.exemplo.com';
  const endStr = new Date(params.endDateTime).toLocaleDateString('pt-BR');
  const lines = [
    `*${params.campaignName}* — ${STORE_CONFIG.name}`,
    '',
    params.conditions,
    params.couponCode ? `Use o cupom: *${params.couponCode}*` : '',
    params.productsList && params.productsList.length > 0
      ? `Destaques: ${params.productsList.slice(0, 4).join(', ')}`
      : '',
    `Válido até: ${endStr}`,
    `Confira todas as ofertas: ${origin}/ofertas`,
  ]
    .filter(Boolean)
    .join('\n');

  return lines;
}
