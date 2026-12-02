<?php

namespace App\Services;

use App\Models\AccountReceivable;
use App\Models\FinancialAccount;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\PaymentTransaction;
use App\Models\PaymentWebhookEvent;
use App\Models\Refund;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PaymentService
{
    public function __construct(private readonly FinanceService $financeService) {}

    public function confirmPayment(Payment $payment, int $feeCents = 0, ?string $externalRef = null, ?User $actor = null): Payment
    {
        return DB::transaction(function () use ($payment, $feeCents, $externalRef, $actor) {
            $locked = Payment::query()->lockForUpdate()->with('order')->findOrFail($payment->id);
            if ($locked->status === 'Aprovado') {
                return $locked;
            }

            $netCents = max(0, $locked->gross_amount_cents - $feeCents);
            $locked->status = 'Aprovado';
            $locked->fee_amount_cents = $feeCents;
            $locked->net_amount_cents = $netCents;
            $locked->paid_amount_cents = $locked->gross_amount_cents;
            $locked->paid_at = now();
            $locked->save();

            PaymentTransaction::create([
                'payment_id' => $locked->id,
                'external_reference' => $externalRef,
                'type' => 'capture',
                'status' => 'Aprovado',
                'amount_cents' => $locked->gross_amount_cents,
                'created_at' => now(),
            ]);

            if ($locked->order) {
                $locked->order->update([
                    'payment_status' => 'Aprovado',
                    'order_status' => $locked->order->order_status === 'Aguardando pagamento'
                        ? 'Pagamento aprovado'
                        : $locked->order->order_status,
                ]);

                OrderStatusHistory::create([
                    'order_id' => $locked->order->id,
                    'order_status' => $locked->order->order_status,
                    'payment_status' => 'Aprovado',
                    'title' => 'Pagamento aprovado no servidor',
                    'description' => "Transação {$locked->payment_code} confirmada.",
                    'actor_id' => $actor?->id,
                    'actor_name' => $actor ? ($actor->display_name ?: $actor->name) : 'Gateway Webhook',
                    'created_at' => now(),
                ]);
            }

            $receivable = AccountReceivable::query()->where('payment_id', $locked->id)->first();
            if ($receivable) {
                $receivable->update([
                    'received_amount_cents' => $locked->gross_amount_cents,
                    'pending_amount_cents' => 0,
                    'fee_cents' => $feeCents,
                    'status' => 'Recebido',
                ]);
            }

            $account = FinancialAccount::query()->where('is_default_for_orders', true)->first()
                ?? FinancialAccount::query()->first();
            if ($account) {
                $this->financeService->recordTransaction([
                    'idempotency_key' => "pay-confirm-{$locked->id}",
                    'financial_account_id' => $account->id,
                    'order_id' => $locked->order_id,
                    'payment_id' => $locked->id,
                    'direction' => 'credit',
                    'origin_type' => 'payment',
                    'description' => "Recebimento {$locked->payment_code}",
                    'gross_amount_cents' => $locked->gross_amount_cents,
                    'fee_amount_cents' => $feeCents,
                    'status' => 'settled',
                ], $actor);
            }

            return $locked->fresh(['order', 'transactions', 'refunds']);
        });
    }

    public function refundPayment(Payment $payment, int $amountCents, string $reason, string $idempotencyKey, ?User $actor = null): Refund
    {
        $existing = Refund::query()->where('idempotency_key', $idempotencyKey)->first();
        if ($existing) {
            return $existing;
        }

        return DB::transaction(function () use ($payment, $amountCents, $reason, $idempotencyKey, $actor) {
            $locked = Payment::query()->lockForUpdate()->with('order')->findOrFail($payment->id);
            $refundable = $locked->paid_amount_cents - $locked->refunded_amount_cents;

            if ($amountCents <= 0 || $amountCents > $refundable) {
                throw ValidationException::withMessages([
                    'amount_cents' => ["Valor de estorno inválido. Máximo estornável: {$refundable} centavos."],
                ]);
            }

            $isTotal = $amountCents === $locked->paid_amount_cents;
            $refund = Refund::create([
                'payment_id' => $locked->id,
                'idempotency_key' => $idempotencyKey,
                'type' => $isTotal ? 'total' : 'partial',
                'amount_cents' => $amountCents,
                'reason' => $reason,
                'status' => 'completed',
                'requested_by' => $actor?->id,
            ]);

            $locked->refunded_amount_cents += $amountCents;
            $locked->status = $locked->refunded_amount_cents >= $locked->paid_amount_cents
                ? 'Reembolsado'
                : 'Parcialmente reembolsado';
            $locked->save();

            PaymentTransaction::create([
                'payment_id' => $locked->id,
                'external_reference' => 'REF-' . $refund->id,
                'type' => 'refund',
                'status' => $locked->status,
                'amount_cents' => $amountCents,
                'created_at' => now(),
            ]);

            if ($locked->order) {
                $locked->order->update([
                    'payment_status' => $locked->status,
                    'order_status' => $locked->status === 'Reembolsado' ? 'Reembolsado' : $locked->order->order_status,
                ]);
            }

            $account = FinancialAccount::query()->where('is_default_for_orders', true)->first()
                ?? FinancialAccount::query()->first();
            if ($account) {
                $this->financeService->recordTransaction([
                    'idempotency_key' => "pay-refund-{$refund->id}",
                    'financial_account_id' => $account->id,
                    'order_id' => $locked->order_id,
                    'payment_id' => $locked->id,
                    'direction' => 'debit',
                    'origin_type' => 'refund',
                    'description' => "Estorno {$locked->payment_code}: {$reason}",
                    'gross_amount_cents' => $amountCents,
                    'status' => 'settled',
                ], $actor);
            }

            AuditService::record($actor, 'pagamentos', 'PAYMENT_REFUND', 'Payment', $locked->id, null, (string) $amountCents, $reason);

            return $refund;
        });
    }

    public function handleWebhookIdempotently(string $provider, string $eventId, string $eventType, array $payload, bool $signatureValid): PaymentWebhookEvent
    {
        $existing = PaymentWebhookEvent::query()->where('event_id', $eventId)->first();
        if ($existing) {
            return $existing;
        }

        $record = PaymentWebhookEvent::create([
            'provider' => $provider,
            'event_id' => $eventId ?: (string) Str::uuid(),
            'event_type' => $eventType,
            'signature_valid' => $signatureValid,
            'processing_status' => $signatureValid ? 'processed' : 'rejected_invalid_signature',
            'payload' => $payload,
            'processed_at' => $signatureValid ? now() : null,
        ]);

        if ($signatureValid && ! empty($payload['payment_code']) && $eventType === 'payment.approved') {
            $payment = Payment::query()->where('payment_code', $payload['payment_code'])->first();
            if ($payment) {
                $this->confirmPayment($payment, (int) ($payload['fee_amount_cents'] ?? 0), $eventId);
            }
        }

        return $record;
    }
}
