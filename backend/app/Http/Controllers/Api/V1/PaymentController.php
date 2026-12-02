<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessPaymentWebhookJob;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Services\PaymentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(private readonly PaymentService $paymentService) {}

    public function methods(): JsonResponse
    {
        return ApiResponse::success(
            PaymentMethod::query()->orderBy('display_order')->get(),
            'Modalidades de pagamento.'
        );
    }

    public function index(): JsonResponse
    {
        return ApiResponse::success(
            Payment::query()->with(['order:id,order_number,customer_name_snapshot', 'refunds'])->latest()->paginate(30),
            'Pagamentos listados.'
        );
    }

    public function confirm(Request $request, Payment $payment): JsonResponse
    {
        $data = $request->validate([
            'fee_amount_cents' => ['nullable', 'integer', 'min:0'],
            'external_reference' => ['nullable', 'string', 'max:120'],
        ]);

        $confirmed = $this->paymentService->confirmPayment(
            $payment,
            (int) ($data['fee_amount_cents'] ?? 0),
            $data['external_reference'] ?? null,
            $request->user()
        );

        return ApiResponse::success($confirmed, 'Pagamento confirmado e conciliado no financeiro.');
    }

    public function refund(Request $request, Payment $payment): JsonResponse
    {
        $data = $request->validate([
            'amount_cents' => ['required', 'integer', 'min:1'],
            'reason' => ['required', 'string', 'max:255'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ]);

        $refund = $this->paymentService->refundPayment(
            $payment,
            (int) $data['amount_cents'],
            $data['reason'],
            $data['idempotency_key'] ?? ($request->header('Idempotency-Key') ?: "refund-{$payment->id}-".time()),
            $request->user()
        );

        return ApiResponse::success($refund, 'Estorno processado com idempotência.', 201);
    }

    public function webhook(Request $request, string $provider): JsonResponse
    {
        $secret = (string) config('services.payment_webhooks.secret', '');
        $signature = (string) $request->header('X-Webhook-Signature', '');
        $expected = $secret !== '' ? hash_hmac('sha256', $request->getContent(), $secret) : '';
        $validSignature = $secret !== '' && $signature !== '' && hash_equals($expected, $signature);

        if (! $validSignature) {
            return ApiResponse::error('Assinatura de webhook inválida.', 401, null, 'INVALID_WEBHOOK_SIGNATURE');
        }

        $eventId = (string) ($request->input('event_id') ?: 'evt-'.md5($request->getContent()));
        $eventType = (string) $request->input('event_type', 'unknown');

        ProcessPaymentWebhookJob::dispatch($provider, $eventId, $eventType, $request->all(), true);

        return ApiResponse::success(['event_id' => $eventId], 'Webhook validado e enfileirado.');
    }
}
