<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('customer_name');
            $table->string('normalized_phone', 30)->index();
            $table->string('status', 40)->default('Nova')->index();
            $table->string('priority', 20)->default('Normal');
            $table->string('team_name')->default('Atendimento Geral');
            $table->string('department_name')->default('Atendimento');
            $table->foreignId('assigned_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->integer('unread_count')->default(0);
            $table->boolean('is_important')->default(false);
            $table->boolean('is_restricted')->default(false);
            $table->json('tags')->nullable();
            $table->json('internal_notes')->nullable();
            $table->timestamp('last_message_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('conversation_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('conversations')->cascadeOnDelete();
            $table->string('sender_type', 20); // customer, agent, system
            $table->foreignId('sender_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('sender_name');
            $table->text('body');
            $table->string('external_wamid', 120)->nullable()->unique();
            $table->string('delivery_status', 30)->default('queued')->index();
            $table->string('attachment_path')->nullable();
            $table->timestamp('sent_at')->useCurrent();
            $table->timestamps();
        });

        Schema::create('conversation_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained('conversations')->cascadeOnDelete();
            $table->foreignId('from_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('to_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('team_name');
            $table->string('reason')->nullable();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('message_templates', function (Blueprint $table) {
            $table->id();
            $table->string('internal_name')->unique();
            $table->string('category', 60)->index();
            $table->string('language', 15)->default('pt_BR');
            $table->text('content');
            $table->json('variables')->nullable();
            $table->string('meta_status', 40)->default('draft');
            $table->timestamps();
        });

        Schema::create('communication_consents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('normalized_phone', 30)->index();
            $table->boolean('transactional_opt_in')->default(true);
            $table->boolean('promotional_opt_in')->default(false);
            $table->string('purpose')->nullable();
            $table->string('origin', 80)->nullable();
            $table->timestamp('consent_at')->nullable();
            $table->timestamp('unsubscribed_at')->nullable();
            $table->timestamps();
            $table->unique(['customer_id', 'normalized_phone']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('communication_consents');
        Schema::dropIfExists('message_templates');
        Schema::dropIfExists('conversation_assignments');
        Schema::dropIfExists('conversation_messages');
        Schema::dropIfExists('conversations');
    }
};
