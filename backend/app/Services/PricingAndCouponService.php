<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\ShippingMethod;
use App\Models\ShippingRate;
use App\Models\ShippingZone;

class PricingAndCouponService
{
    public function evaluateCoupon(?Coupon $coupon, int $subtotalCents, int $shippingCents): array
    {
        if (! $coupon || ! $coupon->isCurrentlyValid()) {
            return ['valid' => false, 'discount_cents' => 0, 'freight_discount_cents' => 0, 'reason' => 'Cupom inválido ou expirado.'];
        }

        if ($subtotalCents < $coupon->min_order_cents) {
            return ['valid' => false, 'discount_cents' => 0, 'freight_discount_cents' => 0, 'reason' => 'Valor mínimo do pedido não atingido.'];
        }

        $discountCents = 0;
        $freightDiscountCents = 0;

        if ($coupon->discount_kind === 'free_shipping') {
            $freightDiscountCents = $shippingCents;
        } elseif ($coupon->discount_kind === 'fixed') {
            $discountCents = min($subtotalCents, (int) $coupon->discount_value);
        } else {
            // percentage ou first_purchase
            $discountCents = (int) round($subtotalCents * ((int) $coupon->discount_value / 100));
        }

        if ($coupon->max_discount_cents !== null && $discountCents > $coupon->max_discount_cents) {
            $discountCents = (int) $coupon->max_discount_cents;
        }

        return [
            'valid' => true,
            'discount_cents' => $discountCents,
            'freight_discount_cents' => $freightDiscountCents,
            'reason' => null,
        ];
    }

    public function calculateShippingCents(string $methodCode, string $zipCode = '', float $weightKg = 10.0, int $subtotalCents = 0): int
    {
        $method = ShippingMethod::query()->where('code', $methodCode)->where('enabled', true)->first();
        if (! $method) {
            return 0;
        }
        if ($method->code === 'store_pickup') {
            return 0;
        }

        $digits = preg_replace('/\D/', '', $zipCode) ?? '';
        $zone = ShippingZone::query()
            ->where('active', true)
            ->orderByDesc('priority')
            ->get()
            ->first(function (ShippingZone $z) use ($digits) {
                if ($z->zip_start && $z->zip_end && strlen($digits) === 8) {
                    $start = preg_replace('/\D/', '', $z->zip_start);
                    $end = preg_replace('/\D/', '', $z->zip_end);
                    return $digits >= $start && $digits <= $end;
                }
                return true;
            });

        if (! $zone) {
            return (int) $method->base_price_cents;
        }

        $rate = ShippingRate::query()
            ->where('shipping_zone_id', $zone->id)
            ->where(function ($q) use ($method) {
                $q->where('shipping_method_id', $method->id)->orWhereNull('shipping_method_id');
            })
            ->first();

        if (! $rate) {
            return (int) $method->base_price_cents;
        }

        if ($rate->free_shipping_min_cents !== null && $subtotalCents >= $rate->free_shipping_min_cents) {
            return 0;
        }

        return (int) $rate->fixed_fee_cents + (int) round($weightKg * $rate->per_kg_cents);
    }
}
