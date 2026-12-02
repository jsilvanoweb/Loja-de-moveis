import { DEMO_COUPONS, DEMO_COUPON_USAGES } from '../data/promotionsSeed';
import type {
  Coupon,
  CouponStatus,
  CouponUsageRecord,
} from '../types/promotion';

const COUPONS_KEY = 'meular_demo_coupons_v1';
const USAGES_KEY = 'meular_demo_coupon_usages_v1';

function readCoupons(): Coupon[] {
  try {
    const raw = localStorage.getItem(COUPONS_KEY);
    if (!raw) {
      localStorage.setItem(COUPONS_KEY, JSON.stringify(DEMO_COUPONS));
      return structuredClone(DEMO_COUPONS);
    }
    const parsed = JSON.parse(raw) as Coupon[];
    return Array.isArray(parsed) ? parsed : structuredClone(DEMO_COUPONS);
  } catch {
    return structuredClone(DEMO_COUPONS);
  }
}

function writeCoupons(list: Coupon[]): void {
  try {
    localStorage.setItem(COUPONS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function readUsages(): CouponUsageRecord[] {
  try {
    const raw = localStorage.getItem(USAGES_KEY);
    if (!raw) {
      localStorage.setItem(USAGES_KEY, JSON.stringify(DEMO_COUPON_USAGES));
      return structuredClone(DEMO_COUPON_USAGES);
    }
    const parsed = JSON.parse(raw) as CouponUsageRecord[];
    return Array.isArray(parsed)
      ? parsed
      : structuredClone(DEMO_COUPON_USAGES);
  } catch {
    return structuredClone(DEMO_COUPON_USAGES);
  }
}

function writeUsages(list: CouponUsageRecord[]): void {
  try {
    localStorage.setItem(USAGES_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export const CouponService = {
  getAll(): Coupon[] {
    return readCoupons().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getById(id: string): Coupon | undefined {
    return readCoupons().find((c) => c.id === id);
  },

  getByCode(code: string): Coupon | undefined {
    const clean = code.trim().toUpperCase();
    if (!clean) return undefined;
    return readCoupons().find((c) => c.code.trim().toUpperCase() === clean);
  },

  generateRandomCode(prefix = 'MEULAR'): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let attempt = '';
    for (let i = 0; i < 10; i += 1) {
      let suffix = '';
      for (let j = 0; j < 5; j += 1) {
        suffix += chars[Math.floor(Math.random() * chars.length)];
      }
      attempt = `${prefix}${suffix}`;
      if (!this.getByCode(attempt)) return attempt;
    }
    return `${prefix}${Date.now().toString().slice(-4)}`;
  },

  upsert(
    input: Omit<Coupon, 'id' | 'usageCount' | 'reservedCount' | 'createdAt'> & {
      id?: string;
    }
  ): Coupon {
    const normalizedCode = input.code.trim().toUpperCase();
    if (!normalizedCode) {
      throw new Error('Informe o código do cupom.');
    }
    if (input.discountValue < 0) {
      throw new Error('O valor do desconto não pode ser negativo.');
    }
    if (
      (input.discountKind === 'percentage' ||
        input.discountKind === 'first_purchase' ||
        input.discountKind === 'category' ||
        input.discountKind === 'product') &&
      input.discountValue > 100
    ) {
      throw new Error('O desconto percentual não pode ultrapassar 100%.');
    }

    const list = readCoupons();
    const duplicate = list.find(
      (c) =>
        c.code.trim().toUpperCase() === normalizedCode && c.id !== input.id
    );
    if (duplicate) {
      throw new Error(
        `Já existe um cupom com o código "${normalizedCode}" (códigos não diferenciam maiúsculas/minúsculas).`
      );
    }

    const existing = input.id ? list.find((c) => c.id === input.id) : undefined;
    const record: Coupon = {
      ...input,
      code: normalizedCode,
      id: existing?.id ?? `cup-${Date.now()}`,
      usageCount: existing?.usageCount ?? 0,
      reservedCount: existing?.reservedCount ?? 0,
      createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
    };

    const next = existing
      ? list.map((c) => (c.id === record.id ? record : c))
      : [record, ...list];
    writeCoupons(next);
    return record;
  },

  duplicate(id: string): Coupon {
    const original = this.getById(id);
    if (!original) throw new Error('Cupom não encontrado.');
    const copyCode = this.generateRandomCode(`${original.code.slice(0, 6)}`);
    return this.upsert({
      internalName: `${original.internalName} (Cópia)`,
      code: copyCode,
      description: original.description,
      discountKind: original.discountKind,
      discountValue: original.discountValue,
      minOrderCents: original.minOrderCents,
      maxDiscountCents: original.maxDiscountCents,
      startDate: original.startDate,
      startTime: original.startTime,
      endDate: original.endDate,
      endTime: original.endTime,
      totalUsageLimit: original.totalUsageLimit,
      perCustomerLimit: original.perCustomerLimit,
      productIds: [...original.productIds],
      categorySlugs: [...original.categorySlugs],
      customerEligibility: original.customerEligibility,
      eligibleCustomerIds: [...original.eligibleCustomerIds],
      eligibleTagIds: [...original.eligibleTagIds],
      allowedPaymentMethods: [...original.allowedPaymentMethods],
      allowedRegionIds: [...original.allowedRegionIds],
      allowAccumulation: original.allowAccumulation,
      minQuantity: original.minQuantity,
      buyProductId: original.buyProductId,
      rewardProductId: original.rewardProductId,
      status: 'paused',
    });
  },

  setStatus(id: string, status: CouponStatus): Coupon {
    const list = readCoupons();
    const target = list.find((c) => c.id === id);
    if (!target) throw new Error('Cupom não encontrado.');
    const updated: Coupon = { ...target, status };
    writeCoupons(list.map((c) => (c.id === id ? updated : c)));
    return updated;
  },

  deleteOrArchive(id: string): { deleted: boolean; coupon?: Coupon } {
    const list = readCoupons();
    const target = list.find((c) => c.id === id);
    if (!target) throw new Error('Cupom não encontrado.');
    const usages = readUsages().filter((u) => u.couponId === id);

    if (target.usageCount > 0 || usages.length > 0) {
      // Preserva histórico de cupons já utilizados em pedidos
      const ended = this.setStatus(id, 'ended');
      return { deleted: false, coupon: ended };
    }

    writeCoupons(list.filter((c) => c.id !== id));
    return { deleted: true };
  },

  // --- Histórico e Reservas por Pedido ---
  getUsages(): CouponUsageRecord[] {
    return readUsages().sort((a, b) => b.usedAt.localeCompare(a.usedAt));
  },

  getUsagesByCoupon(couponId: string): CouponUsageRecord[] {
    return this.getUsages().filter((u) => u.couponId === couponId);
  },

  recordOrderUsage(params: {
    coupon?: Coupon;
    campaignId?: string;
    campaignName?: string;
    orderId: string;
    orderNumber: string;
    customerId: string;
    customerNameSnapshot: string;
    originalAmountCents: number;
    discountAmountCents: number;
    freightDiscountCents: number;
    finalAmountCents: number;
    orderStatus: string;
    isPendingOrder: boolean;
  }): CouponUsageRecord {
    const usages = readUsages();
    const existing = usages.find((u) => u.orderId === params.orderId);
    if (existing) return existing;

    const record: CouponUsageRecord = {
      id: `cu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      couponId: params.coupon?.id,
      couponCode: params.coupon?.code,
      campaignId: params.campaignId,
      campaignName: params.campaignName,
      orderId: params.orderId,
      orderNumber: params.orderNumber,
      customerId: params.customerId,
      customerNameSnapshot: params.customerNameSnapshot,
      usedAt: new Date().toISOString().slice(0, 19),
      originalAmountCents: params.originalAmountCents,
      discountAmountCents: params.discountAmountCents,
      freightDiscountCents: params.freightDiscountCents,
      finalAmountCents: params.finalAmountCents,
      orderStatus: params.orderStatus,
      reservationState: params.isPendingOrder ? 'reserved' : 'confirmed',
    };

    writeUsages([record, ...usages]);

    if (params.coupon) {
      const coupons = readCoupons();
      writeCoupons(
        coupons.map((c) => {
          if (c.id !== params.coupon?.id) return c;
          const nextUsage = params.isPendingOrder
            ? c.usageCount
            : c.usageCount + 1;
          const nextReserved = params.isPendingOrder
            ? c.reservedCount + 1
            : c.reservedCount;
          const exhausted =
            c.totalUsageLimit !== null &&
            nextUsage + nextReserved >= c.totalUsageLimit;
          return {
            ...c,
            usageCount: nextUsage,
            reservedCount: nextReserved,
            status: exhausted ? 'exhausted' : c.status,
          };
        })
      );
    }

    return record;
  },

  confirmUsageForOrder(orderId: string, orderStatus = 'Confirmado'): void {
    const usages = readUsages();
    const target = usages.find((u) => u.orderId === orderId);
    if (!target) return;

    const nextUsages = usages.map((u) =>
      u.orderId === orderId
        ? { ...u, orderStatus, reservationState: 'confirmed' as const }
        : u
    );
    writeUsages(nextUsages);

    if (target.reservationState === 'reserved' && target.couponId) {
      const coupons = readCoupons();
      writeCoupons(
        coupons.map((c) => {
          if (c.id !== target.couponId) return c;
          return {
            ...c,
            reservedCount: Math.max(0, c.reservedCount - 1),
            usageCount: c.usageCount + 1,
          };
        })
      );
    }
  },

  releaseUsageForOrder(orderId: string): void {
    const usages = readUsages();
    const target = usages.find((u) => u.orderId === orderId);
    if (!target || target.reservationState === 'released') return;

    writeUsages(
      usages.map((u) =>
        u.orderId === orderId
          ? {
              ...u,
              orderStatus: 'Cancelado',
              reservationState: 'released' as const,
            }
          : u
      )
    );

    if (target.couponId) {
      const coupons = readCoupons();
      writeCoupons(
        coupons.map((c) => {
          if (c.id !== target.couponId) return c;
          const nextReserved =
            target.reservationState === 'reserved'
              ? Math.max(0, c.reservedCount - 1)
              : c.reservedCount;
          const nextUsage =
            target.reservationState === 'confirmed'
              ? Math.max(0, c.usageCount - 1)
              : c.usageCount;
          const nextStatus: CouponStatus =
            c.status === 'exhausted' &&
            (c.totalUsageLimit === null ||
              nextReserved + nextUsage < c.totalUsageLimit)
              ? 'active'
              : c.status;
          return {
            ...c,
            reservedCount: nextReserved,
            usageCount: nextUsage,
            status: nextStatus,
          };
        })
      );
    }
  },
};
