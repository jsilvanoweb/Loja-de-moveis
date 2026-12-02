<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Services\AuditService;
use App\Services\OrderService;
use App\Services\PricingAndCouponService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService,
        private readonly PricingAndCouponService $pricingService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Order::query()->with(['items', 'statusHistory']);

        if ($status = $request->query('order_status')) {
            $query->where('order_status', $status);
        }
        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name_snapshot', 'like', "%{$search}%")
                    ->orWhere('customer_email_snapshot', 'like', "%{$search}%");
            });
        }

        $paginator = $query->orderByDesc('id')->paginate(min(100, (int) $request->query('per_page', 24)));

        return ApiResponse::success(OrderResource::collection($paginator->items()), 'Pedidos listados.', 200, [
            'total' => $paginator->total(),
            'currentPage' => $paginator->currentPage(),
            'lastPage' => $paginator->lastPage(),
        ]);
    }

    public function show(Order $order): JsonResponse
    {
        return ApiResponse::success(
            new OrderResource($order->load(['items', 'statusHistory', 'payments', 'shipment'])),
            'Pedido carregado.'
        );
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $payload = $request->validated();
        if (empty($payload['idempotency_key']) && $request->header('Idempotency-Key')) {
            $payload['idempotency_key'] = $request->header('Idempotency-Key');
        }

        $order = $this->orderService->createOrder($payload, $request->user());

        return ApiResponse::success(new OrderResource($order), 'Pedido criado e validado no servidor.', 201);
    }

    public function approve(Request $request, Order $order): JsonResponse
    {
        $prev = $order->order_status;
        $order->update(['order_status' => 'Em preparação']);

        OrderStatusHistory::create([
            'order_id' => $order->id,
            'order_status' => 'Em preparação',
            'payment_status' => $order->payment_status,
            'title' => 'Pedido aprovado administrativamente',
            'description' => $request->input('notes', 'Liberado para preparação e envio.'),
            'actor_id' => $request->user()?->id,
            'actor_name' => $request->user()?->display_name ?: $request->user()?->name,
            'created_at' => now(),
        ]);

        AuditService::record($request->user(), 'pedidos', 'ORDER_APPROVED', 'Order', $order->id, $prev, 'Em preparação');

        return ApiResponse::success(new OrderResource($order->fresh(['items', 'statusHistory'])), 'Pedido aprovado.');
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);
        $cancelled = $this->orderService->cancelOrder($order, $data['reason'], $request->user());
        return ApiResponse::success(new OrderResource($cancelled), 'Pedido cancelado e estoque estornado.');
    }

    public function validateCoupon(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:60'],
            'subtotal_cents' => ['required', 'integer', 'min:0'],
            'shipping_cents' => ['nullable', 'integer', 'min:0'],
        ]);

        $coupon = Coupon::query()->where('code', strtoupper(trim($data['code'])))->first();
        $eval = $this->pricingService->evaluateCoupon($coupon, (int) $data['subtotal_cents'], (int) ($data['shipping_cents'] ?? 0));

        if (! $eval['valid']) {
            return ApiResponse::error($eval['reason'] ?? 'Cupom inválido.', 422, null, 'COUPON_INVALID');
        }

        return ApiResponse::success([
            'coupon' => $coupon,
            'evaluation' => $eval,
        ], 'Cupom validado no servidor.');
    }
}
