<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentMethod extends Model
{
    protected $fillable = [
        'code',
        'display_name',
        'description',
        'enabled',
        'display_order',
        'min_amount_cents',
        'max_amount_cents',
        'discount_percent',
        'estimated_fee_percent',
        'allow_installments',
        'max_installments',
        'interest_free_installments',
        'instructions',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'allow_installments' => 'boolean',
            'discount_percent' => 'decimal:2',
            'estimated_fee_percent' => 'decimal:2',
        ];
    }
}
