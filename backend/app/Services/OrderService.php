<?php

namespace App\Services;

use App\Models\AccountReceivable;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Shipment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly PricingAndCouponService $pricingService
    ) {}

    public function createOrder(array $input, ?User $actor = null): Order
    {
        $idempotencyKey = $input['idempotency_key'] ?? (string) Str::uuid();

        $existing = Order::query()->where('idempotency_key', $idempotencyKey)->first();
        if ($existing) {
            return $existing->load(['items', 'statusHistory', 'payments', 'shipment']);
        }

        return DB::transaction(function () use ($input, $idempotencyKey, $actor) {
            $customer = Customer::query()->findOrFail($input['customer_id']);
            $rawItems = $input['items'] ?? [];
            if (empty($rawItems)) {
                throw ValidationException::withMessages(['items' => ['O pedido deve conter ao menos um item.']]);
            }

            $subtotalCents = 0;
            $estimatedCostCents = 0;
            $totalWeightKg = 0.0;
            $preparedLines = [];

            // Recalcula todos os preços exclusivamente pelo banco de dados — nunca confia no navegador
            foreach ($rawItems as $line) {
                $product = Product::query()->lockForUpdate()->findOrFail($line['product_id']);
                $variant = ! empty($line['product_variant_id'])
                    ? ProductVariant::query()->where('product_id', $product->id)->lockForUpdate()->findOrFail($line['product_variant_id'])
                    : null;

                $qty = max(1, (int) $line['quantity']);
                $unitPriceCents = $variant && $variant->price_cents
                    ? (int) $variant->price_cents
                    : $product->effectivePriceCents();
                $unitCostCents = (int) $product->cost_price_cents;
                $lineSubtotal = $unitPriceCents * $qty;

                $subtotalCents += $lineSubtotal;
                $estimatedCostCents += $unitCostCents * $qty;
                $totalWeightKg += (float) $product->weight_kg * $qty;

                $preparedLines[] = [
                    'product' => $product,
                    'variant' => $variant,
                    'quantity' => $qty,
                    'unit_price_cents' => $unitPriceCents,
                    'unit_cost_cents' => $unitCostCents,
                    'subtotal_cents' => $lineSubtotal,
                ];
            }

            $deliveryType = $input['delivery_type'] ?? 'own_delivery';
            $zipCode = $input['delivery_address']['zip_code'] ?? '';
            $shippingCents = $this->pricingService->calculateShippingCents($deliveryType, $zipCode, $totalWeightKg, $subtotalCents);

            $couponCode = ! empty($input['coupon_code']) ? strtoupper(trim($input['coupon_code'])) : null;
            $couponDiscountCents = 0;
            $coupon = null;
            if ($couponCode) {
                $coupon = Coupon::query()->where('code', $couponCode)->lockForUpdate()->first();
                $eval = $this->pricingService->evaluateCoupon($coupon, $subtotalCents, $shippingCents);
                if ($eval['valid']) {
                    $couponDiscountCents = $eval['discount_cents'];
                    $shippingCents = max(0, $shippingCents - $eval['freight_discount_cents']);
                    $coupon->increment('usage_count');
                } else {
                    throw ValidationException::withMessages(['coupon_code' => [$eval['reason']]]);
                }
            }

            $methodCode = $input['payment_method_code'] ?? 'pix';
            $paymentMethod = PaymentMethod::query()->where('code', $methodCode)->first();
            $methodDiscountCents = 0;
            if ($paymentMethod && $paymentMethod->discount_percent > 0 && $couponDiscountCents === 0) {
                $methodDiscountCents = (int) round(($subtotalCents - $couponDiscountCents) * ((float) $paymentMethod->discount_percent / 100));
            }

            $discountTotal = $couponDiscountCents + $methodDiscountCents;
            $totalCents = max(0, $subtotalCents - $discountTotal + $shippingCents);
            $orderNumber = 'ML-' . (1000 + (Order::query()->withTrashed()->max('id') ?? 0) + 1);

            $order = Order::create([
                'order_number' => $orderNumber,
                'idempotency_key' => $idempotencyKey,
                'customer_id' => $customer->id,
                'customer_name_snapshot' => $customer->name,
                'customer_email_snapshot' => $customer->email,
                'customer_phone_snapshot' => $customer->whatsapp ?: $customer->phone,
                'customer_document_snapshot' => $customer->document,
                'delivery_type' => $deliveryType,
                'delivery_address_snapshot' => $input['delivery_address'] ?? null,
                'coupon_code' => $coupon?->code,
                'subtotal_cents' => $subtotalCents,
                'discount_cents' => $discountTotal,
                'shipping_fee_cents' => $shippingCents,
                'surcharges_cents' => 0,
                'total_cents' => $totalCents,
                'estimated_cost_cents' => $estimatedCostCents,
                'payment_method' => $paymentMethod?->display_name ?? $methodCode,
                'payment_status' => 'Pendente',
                'order_status' => 'Aguardando pagamento',
                'sales_origin' => $input['sales_origin'] ?? 'Loja Online',
                'stock_deducted' => true,
                'internal_notes' => $input['notes'] ?? null,
            ]);

            foreach ($preparedLines as $item) {
                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $item['product']->id,
                    'product_variant_id' => $item['variant']?->id,
                    'product_name_snapshot' => $item['product']->name,
                    'product_sku_snapshot' => $item['variant']?->sku ?? $item['product']->sku,
                    'variation_label' => $item['variant'] ? "{$item['variant']->type}: {$item['variant']->name}" : null,
                    'quantity' => $item['quantity'],
                    'unit_price_cents' => $item['unit_price_cents'],
                    'unit_cost_cents' => $item['unit_cost_cents'],
                    'subtotal_cents' => $item['subtotal_cents'],
                ]);

                $this->inventoryService->adjustStock(
                    productId: $item['product']->id,
                    quantityDelta: -$item['quantity'],
                    type: 'order_deduction',
                    reason: "Baixa automática pedido #{$order->order_number}",
                    actor: $actor,
                    variantId: $item['variant']?->id,
                    referenceType: 'order',
                    referenceId: (string) $order->id
                );
            }

            $customer->increment('orders_count');
            $customer->increment('total_spent_cents', $totalCents);
            $customer->update(['last_order_at' => now()]);

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'order_status' => $order->order_status,
                'payment_status' => $order->payment_status,
                'title' => 'Pedido criado no servidor',
                'description' => 'Valores e estoque validados atomicamente no backend.',
                'actor_id' => $actor?->id,
                'actor_name' => $actor ? ($actor->display_name ?: $actor->name) : $customer->name,
                'created_at' => now(),
            ]);

            $payment = Payment::create([
                'order_id' => $order->id,
                'payment_method_id' => $paymentMethod?->id,
                'payment_code' => 'PAY-' . $order->id . '-' . strtoupper(Str::random(4)),
                'idempotency_key' => 'pay-order-' . $order->id,
                'method_code' => $methodCode,
                'gateway' => $methodCode === 'cash' ? 'manual' : 'pending_gateway',
                'status' => 'Aguardando pagamento',
                'gross_amount_cents' => $totalCents,
                'discount_cents' => $discountTotal,
                'fee_amount_cents' => 0,
                'net_amount_cents' => $totalCents,
                'paid_amount_cents' => 0,
                'refunded_amount_cents' => 0,
            ]);

            AccountReceivable::create([
                'idempotency_key' => 'rec-order-' . $order->id,
                'customer_id' => $customer->id,
                'order_id' => $order->id,
                'payment_id' => $payment->id,
                'description' => "Pedido #{$order->order_number} ({$customer->name})",
                'original_amount_cents' => $totalCents,
                'received_amount_cents' => 0,
                'pending_amount_cents' => $totalCents,
                'fee_cents' => 0,
                'competence_date' => now()->toDateString(),
                'due_date' => now()->addDays(2)->toDateString(),
                'status' => 'Previsto',
            ]);

            Shipment::create([
                'order_id' => $order->id,
                'delivery_code' => 'ENT-' . $order->order_number,
                'status' => 'Aguardando preparação',
                'freight_charged_cents' => $shippingCents,
            ]);

            AuditService::record($actor, 'pedidos', 'ORDER_CREATED', 'Order', $order->id, null, $order->order_number);

            return $order->load(['items', 'statusHistory', 'payments', 'shipment']);
        });
    }

    public function cancelOrder(Order $order, string $reason, ?User $actor = null): Order
    {
        return DB::transaction(function () use ($order, $reason, $actor) {
            $locked = Order::query()->lockForUpdate()->with('items')->findOrFail($order->id);
            if ($locked->order_status === 'Cancelado') {
                return $locked;
            }

            if ($locked->stock_deducted) {
                foreach ($locked->items as $item) {
                    $this->inventoryService->adjustStock(
                        productId: $item->product_id,
                        quantityDelta: $item->quantity,
                        type: 'return',
                        reason: "Estorno de estoque por cancelamento #{$locked->order_number}",
                        actor: $actor,
                        variantId: $item->product_variant_id,
                        referenceType: 'order_cancel',
                        referenceId: (string) $locked->id
                    );
                }
                $locked->stock_deducted = false;
            }

            $prevStatus = $locked->order_status;
            $locked->order_status = 'Cancelado';
            $locked->cancellation_reason = $reason;
            $locked->cancelled_at = now();
            $locked->save();

            OrderStatusHistory::create([
                'order_id' => $locked->id,
                'order_status' => 'Cancelado',
                'payment_status' => $locked->payment_status,
                'title' => 'Pedido cancelado',
                'description' => $reason,
                'actor_id' => $actor?->id,
                'actor_name' => $actor ? ($actor->display_name ?: $actor->name) : 'Sistema',
                'created_at' => now(),
            ]);

            AuditService::record($actor, 'pedidos', 'ORDER_CANCELLED', 'Order', $locked->id, $prevStatus, 'Cancelado', $reason);

            return $locked->fresh(['items', 'statusHistory', 'payments', 'shipment']);
        });
    }
}
