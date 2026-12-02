<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FinancialAccount extends Model
{
    protected $fillable = [
        'name',
        'type',
        'institution',
        'initial_balance_cents',
        'current_balance_cents',
        'is_default_for_orders',
        'status',
    ];

    protected function casts(): array
    {
        return ['is_default_for_orders' => 'boolean'];
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(FinancialTransaction::class);
    }
}
