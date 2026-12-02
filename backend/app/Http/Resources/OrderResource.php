<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'orderNumber' => $this->order_number,
            'customerId' => (string) $this->customer_id,
            'customerNameSnapshot' => $this->customer_name_snapshot,
            'customerEmailSnapshot' => $this->customer_email_snapshot,
            'customerPhoneSnapshot' => $this->customer_phone_snapshot,
            'deliveryType' => $this->delivery_type,
            'deliveryAddress' => $this->delivery_address_snapshot,
            'couponCode' => $this->coupon_code,
            'subtotal' => round($this->subtotal_cents / 100, 2),
            'subtotalCents' => (int) $this->subtotal_cents,
            'discountAmount' => round($this->discount_cents / 100, 2),
            'discountCents' => (int) $this->discount_cents,
            'shippingFee' => round($this->shipping_fee_cents / 100, 2),
            'shippingFeeCents' => (int) $this->shipping_fee_cents,
            'total' => round($this->total_cents / 100, 2),
            'totalCents' => (int) $this->total_cents,
            'paymentMethod' => $this->payment_method,
            'paymentStatus' => $this->payment_status,
            'orderStatus' => $this->order_status,
            'salesOrigin' => $this->sales_origin,
            'items' => $this->items->map(fn ($i) => [
                'id' => (string) $i->id,
                'productId' => (string) $i->product_id,
                'productName' => $i->product_name_snapshot,
                'productSku' => $i->product_sku_snapshot,
                'variationLabel' => $i->variation_label,
                'quantity' => (int) $i->quantity,
                'unitPrice' => round($i->unit_price_cents / 100, 2),
                'subtotal' => round($i->subtotal_cents / 100, 2),
            ])->all(),
            'statusHistory' => $this->statusHistory->map(fn ($h) => [
                'id' => (string) $h->id,
                'orderStatus' => $h->order_status,
                'paymentStatus' => $h->payment_status,
                'title' => $h->title,
                'description' => $h->description,
                'actor' => $h->actor_name,
                'createdAt' => $h->created_at?->toIso8601String(),
            ])->all(),
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
