<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('financial_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type', 40); // cash_physical, checking, digital_wallet, payment_gateway
            $table->string('institution')->nullable();
            $table->bigInteger('initial_balance_cents')->default(0);
            $table->bigInteger('current_balance_cents')->default(0);
            $table->boolean('is_default_for_orders')->default(false);
            $table->string('status', 20)->default('active');
            $table->timestamps();
        });

        Schema::create('financial_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('kind', 20)->index(); // income, expense
            $table->string('dre_group', 50)->default('other_operational');
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('cost_centers', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name');
            $table->string('description')->nullable();
            $table->unsignedBigInteger('monthly_budget_cents')->default(0);
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('financial_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('idempotency_key', 100)->unique();
            $table->foreignId('financial_account_id')->constrained('financial_accounts')->restrictOnDelete();
            $table->foreignId('financial_category_id')->nullable()->constrained('financial_categories')->nullOnDelete();
            $table->foreignId('cost_center_id')->nullable()->constrained('cost_centers')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->foreignId('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->string('direction', 20)->index(); // credit, debit, transfer
            $table->string('origin_type', 40)->default('manual'); // order, payment, manual, payable, receivable, transfer
            $table->string('description');
            $table->unsignedBigInteger('gross_amount_cents');
            $table->unsignedBigInteger('fee_amount_cents')->default(0);
            $table->unsignedBigInteger('net_amount_cents');
            $table->date('competence_date')->index();
            $table->date('settlement_date')->nullable()->index();
            $table->string('status', 30)->default('settled')->index(); // pending, settled, reversed
            $table->string('reconciliation_status', 30)->default('pending'); // pending, reconciled, divergent
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('accounts_payable', function (Blueprint $table) {
            $table->id();
            $table->string('idempotency_key', 100)->unique();
            $table->foreignId('supplier_id')->nullable()->constrained('suppliers')->nullOnDelete();
            $table->foreignId('purchase_order_id')->nullable()->constrained('purchase_orders')->nullOnDelete();
            $table->foreignId('financial_category_id')->nullable()->constrained('financial_categories')->nullOnDelete();
            $table->foreignId('cost_center_id')->nullable()->constrained('cost_centers')->nullOnDelete();
            $table->foreignId('financial_account_id')->nullable()->constrained('financial_accounts')->nullOnDelete();
            $table->string('description');
            $table->unsignedBigInteger('original_amount_cents');
            $table->unsignedBigInteger('paid_amount_cents')->default(0);
            $table->unsignedBigInteger('pending_amount_cents');
            $table->date('issue_date');
            $table->date('due_date')->index();
            $table->string('status', 30)->default('Pendente')->index();
            $table->timestamps();
        });

        Schema::create('accounts_receivable', function (Blueprint $table) {
            $table->id();
            $table->string('idempotency_key', 100)->unique();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->foreignId('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->foreignId('financial_category_id')->nullable()->constrained('financial_categories')->nullOnDelete();
            $table->foreignId('financial_account_id')->nullable()->constrained('financial_accounts')->nullOnDelete();
            $table->string('description');
            $table->unsignedBigInteger('original_amount_cents');
            $table->unsignedBigInteger('received_amount_cents')->default(0);
            $table->unsignedBigInteger('pending_amount_cents');
            $table->unsignedBigInteger('fee_cents')->default(0);
            $table->date('competence_date');
            $table->date('due_date')->index();
            $table->string('status', 30)->default('Previsto')->index();
            $table->timestamps();
        });

        Schema::create('financial_installments', function (Blueprint $table) {
            $table->id();
            $table->string('parent_type', 30)->index(); // payable, receivable
            $table->unsignedBigInteger('parent_id')->index();
            $table->integer('installment_number');
            $table->integer('total_installments');
            $table->unsignedBigInteger('amount_cents');
            $table->date('due_date');
            $table->string('status', 30)->default('pending');
            $table->timestamp('settled_at')->nullable();
            $table->timestamps();
        });

        Schema::create('cash_registers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('financial_account_id')->constrained('financial_accounts')->restrictOnDelete();
            $table->foreignId('opened_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 20)->default('open')->index(); // open, closed
            $table->bigInteger('initial_balance_cents')->default(0);
            $table->bigInteger('expected_balance_cents')->default(0);
            $table->bigInteger('counted_balance_cents')->nullable();
            $table->timestamp('opened_at')->useCurrent();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('cash_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cash_register_id')->constrained('cash_registers')->cascadeOnDelete();
            $table->string('type', 30); // opening, sale_cash, expense_out, sangria, suprimento
            $table->string('direction', 10); // in, out
            $table->unsignedBigInteger('amount_cents');
            $table->string('description');
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('cash_closings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cash_register_id')->unique()->constrained('cash_registers')->cascadeOnDelete();
            $table->bigInteger('expected_balance_cents');
            $table->bigInteger('counted_balance_cents');
            $table->bigInteger('difference_cents');
            $table->foreignId('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('bank_reconciliations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('financial_account_id')->constrained('financial_accounts')->cascadeOnDelete();
            $table->foreignId('financial_transaction_id')->nullable()->constrained('financial_transactions')->nullOnDelete();
            $table->date('statement_date');
            $table->string('statement_description');
            $table->bigInteger('amount_cents');
            $table->string('status', 30)->default('pending')->index(); // pending, reconciled, divergent
            $table->string('divergence_reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bank_reconciliations');
        Schema::dropIfExists('cash_closings');
        Schema::dropIfExists('cash_movements');
        Schema::dropIfExists('cash_registers');
        Schema::dropIfExists('financial_installments');
        Schema::dropIfExists('accounts_receivable');
        Schema::dropIfExists('accounts_payable');
        Schema::dropIfExists('financial_transactions');
        Schema::dropIfExists('cost_centers');
        Schema::dropIfExists('financial_categories');
        Schema::dropIfExists('financial_accounts');
    }
};
