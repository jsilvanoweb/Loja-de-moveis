<?php

namespace Tests\Feature;

use App\Jobs\SendTransactionalWhatsAppJob;
use App\Models\CashRegister;
use App\Models\Conversation;
use App\Models\ConversationMessage;
use App\Models\Customer;
use App\Models\FinancialAccount;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use Database\Seeders\DemoCatalogSeeder;
use Database\Seeders\ProductionBootstrapSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentsLogisticsFinanceWhatsAppTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductionBootstrapSeeder::class);
        $this->seed(DemoCatalogSeeder::class);
    }

    public function test_coupon_and_freight_quote_endpoints_work_accurately(): void
    {
        $this->postJson('/api/v1/coupons/validate', [
            'code' => 'BEMVINDO10',
            'subtotal_cents' => 200000,
            'shipping_cents' => 15000,
        ])->assertOk()
            ->assertJsonPath('data.evaluation.valid', true)
            ->assertJsonPath('data.evaluation.discount_cents', 20000);

        $this->postJson('/api/v1/logistics/quote', [
            'zip_code' => '01310-100',
            'weight_kg' => 30,
            'subtotal_cents' => 200000,
        ])->assertOk()
            ->assertJsonPath('success', true);
    }

    public function test_payment_confirm_partial_refund_and_hmac_webhook_idempotency(): void
    {
        $product = Product::query()->where('sku', 'ML-MESA-002')->firstOrFail();
        $customer = Customer::query()->firstOrFail();
        $owner = User::query()->where('email', 'admin@meularmoveis.com.br')->firstOrFail();
        $token = $owner->createToken('pay-test')->plainTextToken;

        $orderRes = $this->postJson('/api/v1/orders', [
            'customer_id' => $customer->id,
            'delivery_type' => 'Retirada na loja',
            'payment_method_code' => 'pix',
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
        ])->assertCreated();

        $orderId = $orderRes->json('data.id');
        $payment = Payment::query()->where('order_id', $orderId)->firstOrFail();

        // Webhook sem assinatura HMAC válida deve retornar 401
        config(['services.payment_webhooks.secret' => 'super-secret-webhook-test']);
        $this->postJson('/api/v1/webhooks/payments/pagseguro', [
            'event_id' => 'evt-bad-001',
            'event_type' => 'payment.approved',
            'payment_code' => $payment->payment_code,
        ], ['X-Webhook-Signature' => 'assinatura-falsa'])
            ->assertUnauthorized();

        // Webhook com HMAC válido aprova o pagamento com idempotência
        $rawBody = json_encode([
            'event_id' => 'evt-ok-001',
            'event_type' => 'payment.approved',
            'payment_code' => $payment->payment_code,
            'fee_amount_cents' => 1500,
        ], JSON_THROW_ON_ERROR);
        $validSig = hash_hmac('sha256', $rawBody, 'super-secret-webhook-test');

        $this->call('POST', '/api/v1/webhooks/payments/pagseguro', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_WEBHOOK_SIGNATURE' => $validSig,
        ], $rawBody)->assertOk();

        // Reenvio duplicado do mesmo webhook mantém idempotência
        $this->call('POST', '/api/v1/webhooks/payments/pagseguro', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_WEBHOOK_SIGNATURE' => $validSig,
        ], $rawBody)->assertOk();

        $this->assertSame('Aprovado', $payment->fresh()->status);
        $this->assertDatabaseCount('payment_webhook_events', 1);

        // Estorno parcial com idempotência
        $refundRes = $this->withToken($token)
            ->postJson("/api/v1/payments/{$payment->id}/refund", [
                'amount_cents' => 50000,
                'reason' => 'Avaria leve negociada',
                'idempotency_key' => 'ref-key-001',
            ])->assertCreated();

        $this->withToken($token)
            ->postJson("/api/v1/payments/{$payment->id}/refund", [
                'amount_cents' => 50000,
                'reason' => 'Avaria leve negociada',
                'idempotency_key' => 'ref-key-001',
            ])->assertCreated()
            ->assertJsonPath('data.id', $refundRes->json('data.id'));

        $this->assertSame('Parcialmente reembolsado', $payment->fresh()->status);
    }

    public function test_finance_transactions_transfer_and_cash_closing(): void
    {
        $owner = User::query()->where('email', 'admin@meularmoveis.com.br')->firstOrFail();
        $token = $owner->createToken('fin-test')->plainTextToken;

        $accounts = FinancialAccount::query()->orderBy('id')->get();
        $fromAccount = $accounts[0];
        $toAccount = $accounts[1] ?? FinancialAccount::create([
            'name' => 'Conta Reserva',
            'type' => 'bank',
            'current_balance_cents' => 100000,
            'status' => 'active',
        ]);

        $initialFrom = $fromAccount->current_balance_cents;
        $initialTo = $toAccount->current_balance_cents;

        $this->withToken($token)->postJson('/api/v1/finance/incomes', [
            'financial_account_id' => $fromAccount->id,
            'description' => 'Receita avulsa consultoria',
            'gross_amount_cents' => 25000,
            'idempotency_key' => 'inc-uniq-1',
        ])->assertCreated();

        $this->withToken($token)->postJson('/api/v1/finance/expenses', [
            'financial_account_id' => $fromAccount->id,
            'description' => 'Frete terceirizado',
            'gross_amount_cents' => 5000,
            'idempotency_key' => 'exp-uniq-1',
        ])->assertCreated();

        $this->withToken($token)->postJson('/api/v1/finance/transfers', [
            'from_account_id' => $fromAccount->id,
            'to_account_id' => $toAccount->id,
            'amount_cents' => 10000,
            'description' => 'Transferência entre contas',
            'idempotency_key' => 'trf-uniq-1',
        ])->assertCreated();

        $this->assertSame($initialFrom + 25000 - 5000 - 10000, $fromAccount->fresh()->current_balance_cents);
        $this->assertSame($initialTo + 10000, $toAccount->fresh()->current_balance_cents);

        $register = CashRegister::create([
            'financial_account_id' => $fromAccount->id,
            'status' => 'open',
            'initial_balance_cents' => 50000,
            'expected_balance_cents' => 65000,
            'opened_by' => $owner->id,
            'opened_at' => now(),
        ]);

        $this->withToken($token)
            ->postJson("/api/v1/finance/cash-registers/{$register->id}/close", [
                'counted_balance_cents' => 64500,
                'notes' => 'Diferença de R$ 5,00 em troco',
            ])
            ->assertOk()
            ->assertJsonPath('data.difference_cents', -500);
    }

    public function test_whatsapp_restricted_queue_and_lgpd_opt_out_protection(): void
    {
        $owner = User::query()->where('email', 'admin@meularmoveis.com.br')->firstOrFail();
        $seller = User::query()->where('email', 'vendedor.demo@meularmoveis.com.br')->firstOrFail();
        $customer = Customer::query()->firstOrFail();

        $restrictedConv = Conversation::create([
            'customer_id' => $customer->id,
            'customer_name' => $customer->name,
            'normalized_phone' => '5511988887777',
            'status' => 'Em atendimento',
            'is_restricted' => true,
            'assigned_user_id' => $owner->id,
            'last_message_at' => now(),
        ]);

        $sellerToken = $seller->createToken('wa-seller')->plainTextToken;
        $ownerToken = $owner->createToken('wa-owner')->plainTextToken;

        $this->withToken($sellerToken)
            ->getJson("/api/v1/whatsapp/conversations/{$restrictedConv->id}/messages")
            ->assertForbidden()
            ->assertJsonPath('code', 'RESTRICTED_CONVERSATION');

        $this->app['auth']->forgetGuards();

        // Revoga opt-in promocional via LGPD e envia campanha
        $this->withToken($ownerToken)->putJson('/api/v1/whatsapp/consents', [
            'customer_id' => $customer->id,
            'normalized_phone' => '5511988887777',
            'promotional_opt_in' => false,
            'transactional_opt_in' => true,
        ])->assertOk();

        $res = $this->withToken($ownerToken)->postJson('/api/v1/whatsapp/messages', [
            'conversation_id' => $restrictedConv->id,
            'body' => 'Oferta exclusiva de sofá!',
            'is_promotional' => true,
        ])->assertCreated();

        $msgId = $res->json('data.id');
        // Na fila sync de teste, job executa imediatamente e bloqueia por opt-out
        $this->assertSame('blocked_no_lgpd_consent', ConversationMessage::query()->findOrFail($msgId)->delivery_status);
    }
}
