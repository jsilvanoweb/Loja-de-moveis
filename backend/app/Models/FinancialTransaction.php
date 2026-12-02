<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinancialTransaction extends Model
{
    protected $fillable = [
        'idempotency_key',
        'financial_account_id',
        'financial_category_id',
        'cost_center_id',
        'order_id',
        'payment_id',
        'direction',
        'origin_type',
        'description',
        'gross_amount_cents',
        'fee_amount_cents',
        'net_amount_cents',
        'competence_date',
        'settlement_date',
        'status',
        'reconciliation_status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'competence_date' => 'date',
            'settlement_date' => 'date',
        ];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(FinancialAccount::class, 'financial_account_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(FinancialCategory::class, 'financial_category_id');
    }

    public function costCenter(): BelongsTo
    {
        return $this->belongsTo(CostCenter::class);
    }
}
