<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('description')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('display_name')->nullable()->after('name');
            $table->string('phone', 30)->nullable()->after('email');
            $table->foreignId('department_id')->nullable()->after('phone')->constrained('departments')->nullOnDelete();
            $table->string('job_title')->nullable()->after('department_id');
            $table->string('status', 24)->default('active')->index()->after('job_title');
            $table->timestamp('last_access_at')->nullable()->after('status');
            $table->softDeletes();
        });

        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name');
            $table->string('description')->nullable();
            $table->string('badge_color', 20)->default('#103b24');
            $table->boolean('is_system_owner')->default(false);
            $table->boolean('is_editable')->default(true);
            $table->timestamps();
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('module', 60)->index();
            $table->string('label');
            $table->string('description')->nullable();
            $table->string('action_group', 40)->index();
            $table->boolean('is_sensitive')->default(false);
            $table->timestamps();
        });

        Schema::create('role_permissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('permissions')->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['role_id', 'permission_id']);
        });

        Schema::create('user_roles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'role_id']);
        });

        Schema::create('user_groups', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('description')->nullable();
            $table->foreignId('default_role_id')->nullable()->constrained('roles')->nullOnDelete();
            $table->json('extra_permissions')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('user_group_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_group_id')->constrained('user_groups')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['user_group_id', 'user_id']);
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name');
            $table->string('module', 60)->index();
            $table->string('action', 80)->index();
            $table->string('entity_type', 80)->nullable();
            $table->string('entity_id', 80)->nullable();
            $table->text('previous_value')->nullable();
            $table->text('new_value')->nullable();
            $table->string('reason')->nullable();
            $table->boolean('immutable')->default(true);
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('store_settings', function (Blueprint $table) {
            $table->id();
            $table->string('section', 80)->unique();
            $table->json('payload');
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('company_profiles', function (Blueprint $table) {
            $table->id();
            $table->string('legal_name');
            $table->string('trade_name');
            $table->string('commercial_name')->nullable();
            $table->string('cnpj', 24)->nullable()->index();
            $table->string('state_registration', 40)->nullable();
            $table->string('municipal_registration', 40)->nullable();
            $table->string('phone', 30)->nullable();
            $table->string('whatsapp', 30)->nullable();
            $table->string('commercial_email')->nullable();
            $table->string('financial_email')->nullable();
            $table->string('street')->nullable();
            $table->string('number', 20)->nullable();
            $table->string('complement')->nullable();
            $table->string('neighborhood')->nullable();
            $table->string('city')->nullable();
            $table->string('state', 10)->nullable();
            $table->string('zip_code', 20)->nullable();
            $table->string('country', 60)->default('Brasil');
            $table->string('logo_path')->nullable();
            $table->string('business_segment', 80)->default('Varejo Geral');
            $table->timestamps();
        });

        Schema::create('store_preferences', function (Blueprint $table) {
            $table->id();
            $table->string('key', 100)->unique();
            $table->string('group', 60)->index();
            $table->json('value');
            $table->timestamps();
        });

        Schema::create('store_integrations', function (Blueprint $table) {
            $table->id();
            $table->string('code', 60)->unique();
            $table->string('category', 60)->index();
            $table->string('name');
            $table->string('status', 40)->default('not_connected');
            $table->json('public_config')->nullable();
            $table->text('encrypted_credentials')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_integrations');
        Schema::dropIfExists('store_preferences');
        Schema::dropIfExists('company_profiles');
        Schema::dropIfExists('store_settings');
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('user_group_members');
        Schema::dropIfExists('user_groups');
        Schema::dropIfExists('user_roles');
        Schema::dropIfExists('role_permissions');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('roles');

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('department_id');
            $table->dropSoftDeletes();
            $table->dropColumn(['display_name', 'phone', 'job_title', 'status', 'last_access_at']);
        });

        Schema::dropIfExists('departments');
    }
};
