<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DemoCatalogSeeder;
use Database\Seeders\ProductionBootstrapSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CatalogOrderStockTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductionBootstrapSeeder::class);
        $this->seed(DemoCatalogSeeder::class);
    }

    public function test_admin_can_crud_product_and_upload_image_safely(): void
    {
        Storage::fake('public');

        $owner = User::query()->where('email', 'admin@meularmoveis.com.br')->firstOrFail();
        $token = $owner->createToken('test')->plainTextToken;
        $category = Category::query()->firstOrFail();

        $create = $this->withToken($token)->postJson('/api/v1/products', [
            'category_id' => $category->id,
            'sku' => 'ML-TEST-900',
            'name' => 'Poltrona Carvalho Test',
            'sale_price_cents' => 159000,
            'promo_price_cents' => 129000,
            'cost_price_cents' => 70000,
            'stock_quantity' => 5,
            'min_stock' => 2,
            'status' => 'active',
            'is_promotion' => true,
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.sku', 'ML-TEST-900')
            ->assertJsonPath('data.price', 1290)
            ->assertJsonPath('data.originalPrice', 1590);

        $productId = $create->json('data.id');
        $slug = $create->json('data.slug');

        $this->getJson("/api/v1/products/{$slug}")
            ->assertOk()
            ->assertJsonPath('data.sku', 'ML-TEST-900');

        $tinyPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
        $fakeImage = UploadedFile::fake()->createWithContent('poltrona.png', $tinyPng);
        $this->withToken($token)
            ->post("/api/v1/products/{$productId}/images", [
                'image' => $fakeImage,
                'alt_text' => 'Poltrona em ângulo frontal',
            ])
            ->assertCreated();

        $this->assertDatabaseHas('product_images', [
            'product_id' => $productId,
            'alt_text' => 'Poltrona em ângulo frontal',
        ]);
    }

    public function test_customer_creation_blocks_duplicate_email(): void
    {
        $payload = [
            'name' => 'Mariana Almeida',
            'email' => 'mariana.teste@example.com',
            'phone' => '11999990000',
            'marketing_opt_in' => true,
        ];

        $this->postJson('/api/v1/customers', $payload)->assertCreated();
        $this->postJson('/api/v1/customers', $payload)->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_order_recalculates_prices_on_server_honors_idempotency_and_restores_stock_on_cancel(): void
    {
        $product = Product::query()->where('sku', 'ML-SOFA-001')->firstOrFail();
        $initialStock = $product->stock_quantity; // 12
        $customer = Customer::query()->firstOrFail();

        // Cliente tenta manipular preço e desconto enviando campos arbitrários — servidor deve ignorar e calcular
        $orderPayload = [
            'customer_id' => $customer->id,
            'delivery_type' => 'Retirada na loja',
            'payment_method_code' => 'pix',
            'coupon_code' => 'BEMVINDO10',
            'price' => 1,
            'total_cents' => 100,
            'items' => [
                [
                    'product_id' => $product->id,
                    'quantity' => 2,
                    'unit_price_cents' => 100,
                ],
            ],
        ];

        $first = $this->withHeaders(['Idempotency-Key' => 'idem-order-001'])
            ->postJson('/api/v1/orders', $orderPayload);

        $first->assertCreated();

        // ML-SOFA-001 promo_price_cents = 249000 => 2x = 498000; cupom BEMVINDO10 (-10%) = -49800 => 448200
        $first->assertJsonPath('data.subtotalCents', 498000)
            ->assertJsonPath('data.discountCents', 49800)
            ->assertJsonPath('data.totalCents', 448200);

        $this->assertSame($initialStock - 2, $product->fresh()->stock_quantity);

        // Segunda chamada com mesma Idempotency-Key não duplica pedido nem abate estoque novamente
        $duplicate = $this->withHeaders(['Idempotency-Key' => 'idem-order-001'])
            ->postJson('/api/v1/orders', $orderPayload);

        $duplicate->assertCreated()
            ->assertJsonPath('data.id', $first->json('data.id'));

        $this->assertSame($initialStock - 2, $product->fresh()->stock_quantity);

        // Pedido acima do estoque disponível com nova Idempotency-Key bloqueia sem abatimento parcial
        $this->withHeaders(['Idempotency-Key' => 'idem-order-overstock'])
            ->postJson('/api/v1/orders', [
                'customer_id' => $customer->id,
                'delivery_type' => 'Retirada na loja',
                'payment_method_code' => 'pix',
                'items' => [
                    ['product_id' => $product->id, 'quantity' => 99],
                ],
            ])->assertUnprocessable();

        $this->assertSame($initialStock - 2, $product->fresh()->stock_quantity);

        // Cancelamento administrativo estorna estoque
        $owner = User::query()->where('email', 'admin@meularmoveis.com.br')->firstOrFail();
        $token = $owner->createToken('cancel-test')->plainTextToken;
        $orderId = $first->json('data.id');

        $this->withToken($token)
            ->postJson("/api/v1/orders/{$orderId}/cancel", ['reason' => 'Desistência do cliente'])
            ->assertOk()
            ->assertJsonPath('data.orderStatus', 'Cancelado');

        $this->assertSame($initialStock, $product->fresh()->stock_quantity);
        $this->assertSame('Cancelado', Order::query()->findOrFail($orderId)->order_status);
    }
}
