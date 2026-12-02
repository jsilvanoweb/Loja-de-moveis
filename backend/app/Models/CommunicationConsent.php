<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommunicationConsent extends Model
{
    protected $fillable = [
        'customer_id',
        'normalized_phone',
        'transactional_opt_in',
        'promotional_opt_in',
        'purpose',
        'origin',
        'consent_at',
        'unsubscribed_at',
    ];

    protected function casts(): array
    {
        return [
            'transactional_opt_in' => 'boolean',
            'promotional_opt_in' => 'boolean',
            'consent_at' => 'datetime',
            'unsubscribed_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
