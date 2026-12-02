<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AccountReceivable extends Model
{
    protected $table = 'accounts_receivable';

    protected $fillable = [
        'idempotency_key',
        'customer_id',
        'order_id',
        'payment_id',
        'financial_category_id',
        'financial_account_id',
        'description',
        'original_amount_cents',
        'received_amount_cents',
        'pending_amount_cents',
        'fee_cents',
        'competence_date',
        'due_date',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'competence_date' => 'date',
            'due_date' => 'date',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
