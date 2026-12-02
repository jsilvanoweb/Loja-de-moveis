<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suppliers', function (Blueprint $table) {
            $table->id();
            $table->string('legal_name');
            $table->string('trade_name')->nullable();
            $table->string('cnpj', 24)->unique();
            $table->string('state_registration', 40)->nullable();
            $table->string('segment')->nullable();
            $table->string('status', 20)->default('active')->index();
            $table->string('contact_name')->nullable();
            $table->string('phone', 30)->nullable();
            $table->string('whatsapp', 30)->nullable();
            $table->string('email')->nullable();
            $table->string('website')->nullable();
            $table->string('address')->nullable();
            $table->string('zip_code', 20)->nullable();
            $table->string('city')->nullable();
            $table->string('state', 10)->nullable();
            $table->integer('average_lead_days')->default(7);
            $table->string('payment_terms')->nullable();
            $table->unsignedBigInteger('min_order_cents')->default(0);
            $table->text('commercial_notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('supplier_products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_id')->constrained('suppliers')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('supplier_sku', 80)->nullable();
            $table->unsignedBigInteger('cost_price_cents')->default(0);
            $table->integer('lead_time_days')->default(7);
            $table->timestamps();
            $table->unique(['supplier_id', 'product_id']);
        });

        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->id();
            $table->string('po_number', 40)->unique();
            $table->foreignId('supplier_id')->constrained('suppliers')->restrictOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 30)->default('pending')->index(); // pending, approved, received, cancelled
            $table->unsignedBigInteger('total_cents')->default(0);
            $table->boolean('stock_received')->default(false);
            $table->boolean('payable_generated')->default(false);
            $table->date('expected_date')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('purchase_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_order_id')->constrained('purchase_orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->integer('quantity');
            $table->unsignedBigInteger('unit_cost_cents');
            $table->unsignedBigInteger('subtotal_cents');
            $table->timestamps();
        });

        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('person_type', 4)->default('PF'); // PF | PJ
            $table->string('name');
            $table->string('trade_name')->nullable();
            $table->string('document', 24)->nullable()->index();
            $table->date('birth_date')->nullable();
            $table->string('email')->unique();
            $table->string('phone', 30)->nullable()->index();
            $table->string('whatsapp', 30)->nullable()->index();
            $table->string('status', 20)->default('active')->index();
            $table->json('tags')->nullable();
            $table->text('internal_notes')->nullable();
            $table->integer('orders_count')->default(0);
            $table->unsignedBigInteger('total_spent_cents')->default(0);
            $table->timestamp('last_order_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('customer_addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('label', 60)->default('Principal');
            $table->string('zip_code', 20);
            $table->string('street');
            $table->string('number', 20);
            $table->string('complement')->nullable();
            $table->string('neighborhood');
            $table->string('city');
            $table->string('state', 10);
            $table->string('reference')->nullable();
            $table->boolean('is_primary')->default(false);
            $table->boolean('is_billing')->default(false);
            $table->boolean('is_delivery')->default(true);
            $table->timestamps();
        });

        Schema::create('customer_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->unique()->constrained('customers')->cascadeOnDelete();
            $table->string('preferred_channel', 30)->default('WhatsApp');
            $table->boolean('marketing_opt_in')->default(false);
            $table->timestamp('anonymization_requested_at')->nullable();
            $table->timestamps();
        });

        Schema::create('customer_consents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('purpose', 120);
            $table->boolean('granted')->default(false);
            $table->string('origin', 80)->nullable();
            $table->timestamp('granted_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_consents');
        Schema::dropIfExists('customer_preferences');
        Schema::dropIfExists('customer_addresses');
        Schema::dropIfExists('customers');
        Schema::dropIfExists('purchase_order_items');
        Schema::dropIfExists('purchase_orders');
        Schema::dropIfExists('supplier_products');
        Schema::dropIfExists('suppliers');
    }
};
