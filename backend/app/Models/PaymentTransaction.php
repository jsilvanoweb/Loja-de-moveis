<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentTransaction extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'payment_id',
        'external_reference',
        'type',
        'status',
        'amount_cents',
        'payload_summary',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'payload_summary' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }
}
