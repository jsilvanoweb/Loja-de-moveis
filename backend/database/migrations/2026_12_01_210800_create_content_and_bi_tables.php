<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('banners', function (Blueprint $table) {
            $table->id();
            $table->string('position', 40)->index();
            $table->string('title');
            $table->string('subtitle')->nullable();
            $table->string('eyebrow')->nullable();
            $table->string('cta_text')->nullable();
            $table->string('cta_link')->nullable();
            $table->string('image_path');
            $table->integer('display_order')->default(0);
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('homepage_sections', function (Blueprint $table) {
            $table->id();
            $table->string('key', 60)->unique();
            $table->string('type', 40);
            $table->string('title');
            $table->string('subtitle')->nullable();
            $table->integer('display_order')->default(0);
            $table->boolean('visible')->default(true);
            $table->json('config_payload')->nullable();
            $table->timestamps();
        });

        Schema::create('homepage_settings', function (Blueprint $table) {
            $table->id();
            $table->string('mode', 20)->unique(); // draft, published
            $table->string('theme_key', 40)->default('furniture');
            $table->json('payload');
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('pages', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('eyebrow')->nullable();
            $table->text('summary')->nullable();
            $table->json('blocks');
            $table->boolean('published')->default(true);
            $table->timestamps();
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('author_name');
            $table->integer('rating');
            $table->text('comment')->nullable();
            $table->string('status', 30)->default('approved')->index();
            $table->timestamps();
        });

        Schema::create('store_menus', function (Blueprint $table) {
            $table->id();
            $table->string('location', 40)->index(); // header, footer
            $table->string('label');
            $table->string('href');
            $table->integer('display_order')->default(0);
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('business_goals', function (Blueprint $table) {
            $table->id();
            $table->string('month_key', 7)->unique(); // YYYY-MM
            $table->unsignedBigInteger('revenue_goal_cents')->default(0);
            $table->unsignedBigInteger('profit_goal_cents')->default(0);
            $table->unsignedBigInteger('expense_limit_cents')->default(0);
            $table->json('module_goals')->nullable();
            $table->timestamps();
        });

        Schema::create('saved_reports', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('module', 60);
            $table->json('filters_payload');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('report_configurations', function (Blueprint $table) {
            $table->id();
            $table->string('key', 60)->unique();
            $table->json('config');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('report_configurations');
        Schema::dropIfExists('saved_reports');
        Schema::dropIfExists('business_goals');
        Schema::dropIfExists('store_menus');
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('pages');
        Schema::dropIfExists('homepage_settings');
        Schema::dropIfExists('homepage_sections');
        Schema::dropIfExists('banners');
    }
};
