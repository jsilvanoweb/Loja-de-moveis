<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\User;
use Database\Seeders\DemoCatalogSeeder;
use Database\Seeders\ProductionBootstrapSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthAndRbacTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductionBootstrapSeeder::class);
        $this->seed(DemoCatalogSeeder::class);
    }

    public function test_owner_can_login_fetch_me_and_logout_revoking_token(): void
    {
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@meularmoveis.com.br',
            'password' => 'Demo@2026!',
            'issue_token' => true,
        ]);

        $login->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.isOwner', true);

        $token = $login->json('data.token');
        $this->assertNotEmpty($token);

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'admin@meularmoveis.com.br');

        $this->withToken($token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        // Reseta autenticação em memória entre chamadas no mesmo processo de teste
        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized();
    }

    public function test_invalid_credentials_and_blocked_user_are_rejected_and_audited(): void
    {
        $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@meularmoveis.com.br',
            'password' => 'SenhaErrada123',
        ])->assertUnauthorized();

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'LOGIN_FAILED',
            'entity_id' => 'admin@meularmoveis.com.br',
        ]);

        $seller = User::query()->where('email', 'vendedor.demo@meularmoveis.com.br')->firstOrFail();
        $seller->update(['status' => 'blocked']);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'vendedor.demo@meularmoveis.com.br',
            'password' => 'Demo@2026!',
        ])->assertForbidden()
            ->assertJsonPath('code', 'ACCOUNT_INACTIVE');
    }

    public function test_forgot_password_returns_neutral_response_for_any_email(): void
    {
        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'admin@meularmoveis.com.br',
        ])->assertOk()->assertJsonPath('success', true);

        $this->assertDatabaseHas('password_reset_tokens', [
            'email' => 'admin@meularmoveis.com.br',
        ]);

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'naoexiste@meularmoveis.com.br',
        ])->assertOk()->assertJsonPath('success', true);
    }

    public function test_rbac_blocks_seller_from_finance_but_allows_orders_and_protects_last_owner(): void
    {
        $sellerLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'vendedor.demo@meularmoveis.com.br',
            'password' => 'Demo@2026!',
            'issue_token' => true,
        ])->assertOk();

        $sellerToken = $sellerLogin->json('data.token');

        $this->withToken($sellerToken)
            ->getJson('/api/v1/finance/dashboard')
            ->assertForbidden();

        $this->withToken($sellerToken)
            ->getJson('/api/v1/orders')
            ->assertOk();

        $this->app['auth']->forgetGuards();

        $owner = User::query()->where('email', 'admin@meularmoveis.com.br')->firstOrFail();
        $ownerToken = $owner->createToken('test-owner')->plainTextToken;

        $this->withToken($ownerToken)
            ->getJson('/api/v1/finance/dashboard')
            ->assertOk();

        $this->withToken($ownerToken)
            ->patchJson("/api/v1/users/{$owner->id}/status", ['status' => 'inactive'])
            ->assertStatus(409)
            ->assertJsonPath('code', 'LAST_OWNER_PROTECTED');

        $this->assertGreaterThan(0, AuditLog::query()->count());
    }
}
