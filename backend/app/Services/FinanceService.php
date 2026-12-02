<?php

namespace App\Services;

use App\Models\FinancialAccount;
use App\Models\FinancialTransaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class FinanceService
{
    public function recordTransaction(array $input, ?User $actor = null): FinancialTransaction
    {
        $idempotencyKey = $input['idempotency_key'] ?? (string) Str::uuid();
        $existing = FinancialTransaction::query()->where('idempotency_key', $idempotencyKey)->first();
        if ($existing) {
            return $existing;
        }

        return DB::transaction(function () use ($input, $idempotencyKey, $actor) {
            $account = FinancialAccount::query()->lockForUpdate()->findOrFail($input['financial_account_id']);
            $grossCents = max(0, (int) $input['gross_amount_cents']);
            $feeCents = max(0, (int) ($input['fee_amount_cents'] ?? 0));
            $netCents = max(0, $grossCents - $feeCents);
            $direction = $input['direction']; // credit | debit
            $status = $input['status'] ?? 'settled';

            if ($status === 'settled') {
                if ($direction === 'credit') {
                    $account->current_balance_cents += $netCents;
                } else {
                    $account->current_balance_cents -= $grossCents;
                }
                $account->save();
            }

            $tx = FinancialTransaction::create([
                'idempotency_key' => $idempotencyKey,
                'financial_account_id' => $account->id,
                'financial_category_id' => $input['financial_category_id'] ?? null,
                'cost_center_id' => $input['cost_center_id'] ?? null,
                'order_id' => $input['order_id'] ?? null,
                'payment_id' => $input['payment_id'] ?? null,
                'direction' => $direction,
                'origin_type' => $input['origin_type'] ?? 'manual',
                'description' => $input['description'],
                'gross_amount_cents' => $grossCents,
                'fee_amount_cents' => $feeCents,
                'net_amount_cents' => $netCents,
                'competence_date' => $input['competence_date'] ?? now()->toDateString(),
                'settlement_date' => $status === 'settled' ? ($input['settlement_date'] ?? now()->toDateString()) : null,
                'status' => $status,
                'reconciliation_status' => 'pending',
                'created_by' => $actor?->id,
            ]);

            AuditService::record($actor, 'financeiro', 'FIN_TX_CREATED', 'FinancialTransaction', $tx->id, null, $tx->description);

            return $tx;
        });
    }

    public function transferBetweenAccounts(int $fromId, int $toId, int $amountCents, string $description, string $idempotencyKey, ?User $actor = null): array
    {
        if ($fromId === $toId) {
            throw ValidationException::withMessages(['to_account_id' => ['As contas de origem e destino devem ser diferentes.']]);
        }

        return DB::transaction(function () use ($fromId, $toId, $amountCents, $description, $idempotencyKey, $actor) {
            $debit = $this->recordTransaction([
                'idempotency_key' => "{$idempotencyKey}-out",
                'financial_account_id' => $fromId,
                'direction' => 'debit',
                'origin_type' => 'transfer',
                'description' => "Transferência saída: {$description}",
                'gross_amount_cents' => $amountCents,
                'status' => 'settled',
            ], $actor);

            $credit = $this->recordTransaction([
                'idempotency_key' => "{$idempotencyKey}-in",
                'financial_account_id' => $toId,
                'direction' => 'credit',
                'origin_type' => 'transfer',
                'description' => "Transferência entrada: {$description}",
                'gross_amount_cents' => $amountCents,
                'status' => 'settled',
            ], $actor);

            return ['out' => $debit, 'in' => $credit];
        });
    }
}
