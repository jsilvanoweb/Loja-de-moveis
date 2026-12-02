<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BankReconciliation extends Model
{
    protected $fillable = [
        'financial_account_id',
        'financial_transaction_id',
        'statement_date',
        'statement_description',
        'amount_cents',
        'status',
        'divergence_reason',
    ];

    protected function casts(): array
    {
        return ['statement_date' => 'date'];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(FinancialAccount::class, 'financial_account_id');
    }
}
