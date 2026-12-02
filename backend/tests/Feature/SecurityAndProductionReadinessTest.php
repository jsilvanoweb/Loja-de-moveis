<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\DemoCatalogSeeder;
use Database\Seeders\ProductionBootstrapSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SecurityAndProductionReadinessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductionBootstrapSeeder::class);
        $this->seed(DemoCatalogSeeder::class);
    }

    public function test_all_protected_admin_routes_reject_unauthenticated_requests(): void
    {
        $protectedGets = [
            '/api/v1/inventory',
            '/api/v1/customers',
            '/api/v1/orders',
            '/api/v1/payments',
            '/api/v1/finance/dashboard',
            '/api/v1/reports/executive',
            '/api/v1/users',
            '/api/v1/settings',
            '/api/v1/whatsapp/conversations',
        ];

        foreach ($protectedGets as $route) {
            $this->getJson($route)->assertUnauthorized();
        }

        $this->postJson('/api/v1/products', ['name' => 'Unauthorized'])->assertUnauthorized();
    }

    public function test_public_catalog_hides_cost_price_and_blocks_sqli_in_search(): void
    {
        $publicList = $this->getJson('/api/v1/products')->assertOk();
        $firstCost = $publicList->json('data.0.costPrice');
        $this->assertSame(0, $firstCost);

        // Tentativa clássica de SQL Injection em busca deve retornar vazio de forma segura sem erro SQL
        $sqli = $this->getJson("/api/v1/products?search=" . urlencode("' OR 1=1 --"))
            ->assertOk();

        $this->assertCount(0, $sqli->json('data'));
    }

    public function test_malicious_php_upload_is_rejected_by_product_image_endpoint(): void
    {
        Storage::fake('public');

        $owner = User::query()->where('email', 'admin@meularmoveis.com.br')->firstOrFail();
        $token = $owner->createToken('sec-upload')->plainTextToken;
        $product = Product::query()->firstOrFail();

        $malicious = UploadedFile::fake()->createWithContent('shell.php', '<?php system($_GET["c"]); ?>');

        $this->withToken($token)
            ->postJson("/api/v1/products/{$product->id}/images", [
                'image' => $malicious,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['image']);
    }

    public function test_appearance_draft_isolation_and_xss_script_sanitization(): void
    {
        $owner = User::query()->where('email', 'admin@meularmoveis.com.br')->firstOrFail();
        $token = $owner->createToken('sec-appearance')->plainTextToken;

        // Salva rascunho contendo tentativa de script malicioso
        $draftRes = $this->withToken($token)
            ->putJson('/api/v1/appearance', [
                'mode' => 'draft',
                'theme_key' => 'furniture',
                'payload' => [
                    'heroTitle' => 'Promoção de Inverno<script>alert(1)</script>',
                    'ctaHref' => 'javascript:alert(2)',
                ],
            ])
            ->assertOk();

        $savedTitle = $draftRes->json('data.payload.heroTitle');
        $savedHref = $draftRes->json('data.payload.ctaHref');

        $this->assertStringNotContainsString('<script>', $savedTitle);
        $this->assertStringNotContainsString('javascript:', $savedHref);

        // Store bootstrap público não pode exibir dados de rascunho não publicados
        $bootstrap = $this->getJson('/api/v1/store/bootstrap')->assertOk();
        $publicHeroTitle = $bootstrap->json('data.appearance.heroTitle');
        $this->assertNotSame($savedTitle, $publicHeroTitle);
    }

    public function test_demo_catalog_seeder_refuses_to_run_in_production_environment(): void
    {
        User::query()->delete();
        Product::query()->delete();

        $originalEnv = app()->environment();
        app()['env'] = 'production';

        try {
            $seeder = new DemoCatalogSeeder();
            $seeder->run();

            $this->assertSame(0, User::query()->count());
            $this->assertSame(0, Product::query()->count());
        } finally {
            app()['env'] = $originalEnv;
        }
    }
}
