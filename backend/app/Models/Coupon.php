<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Coupon extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'internal_name',
        'code',
        'description',
        'discount_kind',
        'discount_value',
        'min_order_cents',
        'max_discount_cents',
        'total_usage_limit',
        'usage_count',
        'per_customer_limit',
        'product_ids',
        'category_slugs',
        'allow_accumulation',
        'status',
        'starts_at',
        'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'product_ids' => 'array',
            'category_slugs' => 'array',
            'allow_accumulation' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    public function isCurrentlyValid(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }
        $now = now();
        if ($this->starts_at && $now->lt($this->starts_at)) {
            return false;
        }
        if ($this->ends_at && $now->gt($this->ends_at)) {
            return false;
        }
        if ($this->total_usage_limit !== null && $this->usage_count >= $this->total_usage_limit) {
            return false;
        }
        return true;
    }
}
