<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerPreference extends Model
{
    protected $fillable = [
        'customer_id',
        'preferred_channel',
        'marketing_opt_in',
        'anonymization_requested_at',
    ];

    protected function casts(): array
    {
        return [
            'marketing_opt_in' => 'boolean',
            'anonymization_requested_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
