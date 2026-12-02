<?php

namespace App\Jobs;

use App\Services\PaymentService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ProcessPaymentWebhookJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(
        public readonly string $provider,
        public readonly string $eventId,
        public readonly string $eventType,
        public readonly array $payload,
        public readonly bool $signatureValid
    ) {}

    public function handle(PaymentService $paymentService): void
    {
        $paymentService->handleWebhookIdempotently(
            $this->provider,
            $this->eventId,
            $this->eventType,
            $this->payload,
            $this->signatureValid
        );
    }
}
