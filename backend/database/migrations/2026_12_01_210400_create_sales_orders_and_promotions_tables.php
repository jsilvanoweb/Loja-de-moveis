<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('session_token', 100)->nullable()->index();
            $table->string('coupon_code', 60)->nullable();
            $table->string('status', 30)->default('open')->index(); // open, converted, abandoned
            $table->timestamp('last_activity_at')->useCurrent();
            $table->timestamps();
        });

        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cart_id')->constrained('carts')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->integer('quantity');
            $table->unsignedBigInteger('unit_price_cents');
            $table->timestamps();
        });

        Schema::create('wishlists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->cascadeOnDelete();
            $table->string('session_token', 100)->nullable()->index();
            $table->timestamps();
        });

        Schema::create('wishlist_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('wishlist_id')->constrained('wishlists')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['wishlist_id', 'product_id']);
        });

        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('internal_name');
            $table->string('code', 60)->unique();
            $table->string('description')->nullable();
            $table->string('discount_kind', 30); // percentage, fixed, free_shipping, first_purchase
            $table->unsignedBigInteger('discount_value')->default(0); // percent or cents
            $table->unsignedBigInteger('min_order_cents')->default(0);
            $table->unsignedBigInteger('max_discount_cents')->nullable();
            $table->integer('total_usage_limit')->nullable();
            $table->integer('usage_count')->default(0);
            $table->integer('per_customer_limit')->nullable();
            $table->json('product_ids')->nullable();
            $table->json('category_slugs')->nullable();
            $table->boolean('allow_accumulation')->default(false);
            $table->string('status', 30)->default('active')->index();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('promotions', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type', 40)->default('campaign'); // campaign, flash_sale, progressive
            $table->string('badge_label', 60)->nullable();
            $table->integer('discount_percent')->default(0);
            $table->json('rules_payload')->nullable();
            $table->string('status', 30)->default('active')->index();
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 40)->unique();
            $table->string('idempotency_key', 100)->unique();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->string('customer_name_snapshot');
            $table->string('customer_email_snapshot');
            $table->string('customer_phone_snapshot', 30)->nullable();
            $table->string('customer_document_snapshot', 30)->nullable();
            $table->string('delivery_type', 40)->default('own_delivery');
            $table->json('delivery_address_snapshot')->nullable();
            $table->string('coupon_code', 60)->nullable();
            $table->unsignedBigInteger('subtotal_cents');
            $table->unsignedBigInteger('discount_cents')->default(0);
            $table->unsignedBigInteger('shipping_fee_cents')->default(0);
            $table->unsignedBigInteger('surcharges_cents')->default(0);
            $table->unsignedBigInteger('total_cents');
            $table->unsignedBigInteger('estimated_cost_cents')->default(0);
            $table->string('payment_method', 40);
            $table->string('payment_status', 40)->default('Pendente')->index();
            $table->string('order_status', 40)->default('Aguardando pagamento')->index();
            $table->string('sales_origin', 40)->default('Loja Online');
            $table->boolean('stock_deducted')->default(false);
            $table->text('internal_notes')->nullable();
            $table->string('cancellation_reason')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignId('product_variant_id')->nullable()->constrained('product_variants')->nullOnDelete();
            $table->string('product_name_snapshot');
            $table->string('product_sku_snapshot', 80);
            $table->string('variation_label')->nullable();
            $table->integer('quantity');
            $table->unsignedBigInteger('unit_price_cents');
            $table->unsignedBigInteger('unit_cost_cents')->default(0);
            $table->unsignedBigInteger('subtotal_cents');
            $table->timestamps();
        });

        Schema::create('order_status_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('order_status', 40);
            $table->string('payment_status', 40)->nullable();
            $table->string('title');
            $table->text('description')->nullable();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_status_history');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('promotions');
        Schema::dropIfExists('coupons');
        Schema::dropIfExists('wishlist_items');
        Schema::dropIfExists('wishlists');
        Schema::dropIfExists('cart_items');
        Schema::dropIfExists('carts');
    }
};
