<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AccountPayable extends Model
{
    protected $table = 'accounts_payable';

    protected $fillable = [
        'idempotency_key',
        'supplier_id',
        'purchase_order_id',
        'financial_category_id',
        'cost_center_id',
        'financial_account_id',
        'description',
        'original_amount_cents',
        'paid_amount_cents',
        'pending_amount_cents',
        'issue_date',
        'due_date',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'issue_date' => 'date',
            'due_date' => 'date',
        ];
    }

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }
}
