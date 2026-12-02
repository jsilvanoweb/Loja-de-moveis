<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'category_id',
        'brand_id',
        'name',
        'slug',
        'sku',
        'subcategory',
        'brand_name',
        'short_description',
        'description',
        'cost_price_cents',
        'sale_price_cents',
        'promo_price_cents',
        'stock_quantity',
        'min_stock',
        'status',
        'featured',
        'is_launch',
        'is_promotion',
        'made_to_order',
        'image_path',
        'material',
        'color',
        'height_cm',
        'width_cm',
        'depth_cm',
        'weight_kg',
        'warranty',
        'assembly_info',
        'rating',
        'review_count',
        'seo_meta',
    ];

    protected function casts(): array
    {
        return [
            'featured' => 'boolean',
            'is_launch' => 'boolean',
            'is_promotion' => 'boolean',
            'made_to_order' => 'boolean',
            'seo_meta' => 'array',
            'height_cm' => 'decimal:2',
            'width_cm' => 'decimal:2',
            'depth_cm' => 'decimal:2',
            'weight_kg' => 'decimal:3',
            'rating' => 'decimal:2',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderBy('sort_order');
    }

    public function attributes(): HasMany
    {
        return $this->hasMany(ProductAttribute::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }

    public function effectivePriceCents(): int
    {
        if ($this->is_promotion && $this->promo_price_cents !== null && $this->promo_price_cents > 0) {
            return (int) $this->promo_price_cents;
        }
        return (int) $this->sale_price_cents;
    }
}
