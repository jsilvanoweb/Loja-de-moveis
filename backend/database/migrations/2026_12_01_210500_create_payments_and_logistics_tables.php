<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('display_name');
            $table->string('description')->nullable();
            $table->boolean('enabled')->default(true);
            $table->integer('display_order')->default(0);
            $table->unsignedBigInteger('min_amount_cents')->default(0);
            $table->unsignedBigInteger('max_amount_cents')->nullable();
            $table->decimal('discount_percent', 5, 2)->default(0);
            $table->decimal('estimated_fee_percent', 5, 2)->default(0);
            $table->boolean('allow_installments')->default(false);
            $table->integer('max_installments')->default(1);
            $table->integer('interest_free_installments')->default(1);
            $table->text('instructions')->nullable();
            $table->timestamps();
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('payment_method_id')->nullable()->constrained('payment_methods')->nullOnDelete();
            $table->string('payment_code', 50)->unique();
            $table->string('idempotency_key', 100)->unique();
            $table->string('method_code', 40);
            $table->string('gateway', 40)->default('manual');
            $table->string('status', 40)->default('Aguardando pagamento')->index();
            $table->unsignedBigInteger('gross_amount_cents');
            $table->unsignedBigInteger('discount_cents')->default(0);
            $table->unsignedBigInteger('fee_amount_cents')->default(0);
            $table->unsignedBigInteger('net_amount_cents')->default(0);
            $table->unsignedBigInteger('paid_amount_cents')->default(0);
            $table->unsignedBigInteger('refunded_amount_cents')->default(0);
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('payment_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained('payments')->cascadeOnDelete();
            $table->string('external_reference')->nullable()->index();
            $table->string('type', 30); // authorization, capture, webhook_confirm, refund, cancellation
            $table->string('status', 40);
            $table->unsignedBigInteger('amount_cents');
            $table->json('payload_summary')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('payment_installments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained('payments')->cascadeOnDelete();
            $table->integer('installment_number');
            $table->integer('total_installments');
            $table->unsignedBigInteger('amount_cents');
            $table->date('due_date');
            $table->string('status', 30)->default('pending');
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::create('refunds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payment_id')->constrained('payments')->restrictOnDelete();
            $table->string('idempotency_key', 100)->unique();
            $table->string('type', 20)->default('total'); // total, partial
            $table->unsignedBigInteger('amount_cents');
            $table->string('reason');
            $table->string('status', 30)->default('completed')->index();
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('payment_webhook_events', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 40)->index();
            $table->string('event_id', 120)->unique();
            $table->string('event_type', 80);
            $table->boolean('signature_valid')->default(false);
            $table->string('processing_status', 30)->default('received')->index();
            $table->json('payload')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('shipping_methods', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->string('description')->nullable();
            $table->unsignedBigInteger('base_price_cents')->default(0);
            $table->integer('min_days')->default(1);
            $table->integer('max_days')->default(7);
            $table->boolean('requires_address')->default(true);
            $table->boolean('enabled')->default(true);
            $table->integer('display_order')->default(0);
            $table->timestamps();
        });

        Schema::create('shipping_zones', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('scope_type', 30)->default('state'); // state, city, zip_range
            $table->string('state', 10)->nullable()->index();
            $table->string('city')->nullable();
            $table->string('zip_start', 20)->nullable();
            $table->string('zip_end', 20)->nullable();
            $table->integer('priority')->default(0);
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('shipping_rates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shipping_zone_id')->constrained('shipping_zones')->cascadeOnDelete();
            $table->foreignId('shipping_method_id')->nullable()->constrained('shipping_methods')->nullOnDelete();
            $table->unsignedBigInteger('fixed_fee_cents')->default(0);
            $table->unsignedBigInteger('per_kg_cents')->default(0);
            $table->unsignedBigInteger('free_shipping_min_cents')->nullable();
            $table->integer('min_days')->default(1);
            $table->integer('max_days')->default(7);
            $table->timestamps();
        });

        Schema::create('shipments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->restrictOnDelete();
            $table->foreignId('shipping_method_id')->nullable()->constrained('shipping_methods')->nullOnDelete();
            $table->string('delivery_code', 50)->unique();
            $table->string('tracking_code', 80)->nullable()->index();
            $table->string('carrier_name')->nullable();
            $table->string('status', 50)->default('Aguardando preparação')->index();
            $table->unsignedBigInteger('freight_charged_cents')->default(0);
            $table->unsignedBigInteger('carrier_cost_cents')->default(0);
            $table->date('scheduled_date')->nullable();
            $table->date('estimated_date')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('shipment_tracking_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('shipment_id')->constrained('shipments')->cascadeOnDelete();
            $table->string('status', 50);
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('actor_name')->nullable();
            $table->timestamp('occurred_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shipment_tracking_events');
        Schema::dropIfExists('shipments');
        Schema::dropIfExists('shipping_rates');
        Schema::dropIfExists('shipping_zones');
        Schema::dropIfExists('shipping_methods');
        Schema::dropIfExists('payment_webhook_events');
        Schema::dropIfExists('refunds');
        Schema::dropIfExists('payment_installments');
        Schema::dropIfExists('payment_transactions');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('payment_methods');
    }
};
