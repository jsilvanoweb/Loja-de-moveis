<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ShippingMethod extends Model
{
    protected $fillable = [
        'code',
        'name',
        'description',
        'base_price_cents',
        'min_days',
        'max_days',
        'requires_address',
        'enabled',
        'display_order',
    ];

    protected function casts(): array
    {
        return [
            'requires_address' => 'boolean',
            'enabled' => 'boolean',
        ];
    }
}
