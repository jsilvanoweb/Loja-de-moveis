<?php

namespace Tests\Unit;

use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Services\InventoryService;
use App\Services\PricingAndCouponService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrderPricingServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_coupon_evaluation_applies_max_discount_cap_and_free_shipping(): void
    {
        $service = new PricingAndCouponService();

        $pctCoupon = new Coupon([
            'code' => 'VIP20',
            'discount_kind' => 'percentage',
            'discount_value' => 20,
            'min_order_cents' => 50000,
            'max_discount_cents' => 30000,
            'status' => 'active',
        ]);

        $res = $service->evaluateCoupon($pctCoupon, 250000, 10000);
        $this->assertTrue($res['valid']);
        $this->assertSame(30000, $res['discount_cents']); // limitado a R$ 300,00 (20% seria R$ 500)

        $freeShipping = new Coupon([
            'code' => 'FRETEZERO',
            'discount_kind' => 'free_shipping',
            'discount_value' => 0,
            'min_order_cents' => 10000,
            'status' => 'active',
        ]);

        $resShip = $service->evaluateCoupon($freeShipping, 100000, 14500);
        $this->assertTrue($resShip['valid']);
        $this->assertSame(14500, $resShip['freight_discount_cents']);
    }

    public function test_inventory_weighted_average_cost_recalculation(): void
    {
        $cat = Category::create([
            'name' => 'Salas Unit',
            'slug' => 'salas-unit',
            'active' => true,
        ]);

        $product = Product::create([
            'category_id' => $cat->id,
            'sku' => 'UNIT-COST-01',
            'name' => 'Rack Carvalho Unit',
            'slug' => 'rack-carvalho-unit',
            'sale_price_cents' => 120000,
            'cost_price_cents' => 40000, // 400,00
            'stock_quantity' => 10,
            'min_stock' => 2,
            'status' => 'active',
        ]);

        $inventory = new InventoryService();
        // Entrada de 10 unidades a R$ 600,00 -> custo médio ponderado esperado = R$ 500,00 (50000 centavos)
        $inventory->adjustStock(
            productId: $product->id,
            quantityDelta: 10,
            type: 'entry',
            reason: 'Compra fornecedor teste unitário',
            unitCostCents: 60000
        );

        $fresh = $product->fresh();
        $this->assertSame(20, $fresh->stock_quantity);
        $this->assertSame(50000, $fresh->cost_price_cents);
    }
}
