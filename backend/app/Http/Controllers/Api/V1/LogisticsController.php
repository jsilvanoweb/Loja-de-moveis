<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Shipment;
use App\Models\ShipmentTrackingEvent;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Services\PricingAndCouponService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LogisticsController extends Controller
{
    public function __construct(private readonly PricingAndCouponService $pricingService) {}

    public function methods(): JsonResponse
    {
        return ApiResponse::success(ShippingMethod::query()->orderBy('display_order')->get(), 'Métodos de entrega.');
    }

    public function zones(): JsonResponse
    {
        return ApiResponse::success(ShippingZone::query()->with('rates')->orderByDesc('priority')->get(), 'Regiões atendidas.');
    }

    public function quote(Request $request): JsonResponse
    {
        $data = $request->validate([
            'zip_code' => ['required', 'string', 'max:20'],
            'weight_kg' => ['nullable', 'numeric', 'min:0.1'],
            'subtotal_cents' => ['nullable', 'integer', 'min:0'],
        ]);

        $methods = ShippingMethod::query()->where('enabled', true)->orderBy('display_order')->get();
        $options = $methods->map(function (ShippingMethod $m) use ($data) {
            $price = $this->pricingService->calculateShippingCents(
                $m->code,
                $data['zip_code'],
                (float) ($data['weight_kg'] ?? 10.0),
                (int) ($data['subtotal_cents'] ?? 0)
            );
            return [
                'code' => $m->code,
                'name' => $m->name,
                'priceCents' => $price,
                'minDays' => $m->min_days,
                'maxDays' => $m->max_days,
            ];
        });

        return ApiResponse::success($options, 'Cotação calculada pelo servidor.');
    }

    public function shipments(): JsonResponse
    {
        return ApiResponse::success(
            Shipment::query()->with(['order:id,order_number,customer_name_snapshot', 'trackingEvents'])->latest()->paginate(30),
            'Entregas listadas.'
        );
    }

    public function updateShipmentStatus(Request $request, Shipment $shipment): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'max:50'],
            'tracking_code' => ['nullable', 'string', 'max:80'],
            'carrier_name' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $shipment->update([
            'status' => $data['status'],
            'tracking_code' => $data['tracking_code'] ?? $shipment->tracking_code,
            'carrier_name' => $data['carrier_name'] ?? $shipment->carrier_name,
            'delivered_at' => $data['status'] === 'Entregue' ? now() : $shipment->delivered_at,
        ]);

        ShipmentTrackingEvent::create([
            'shipment_id' => $shipment->id,
            'status' => $data['status'],
            'title' => $data['status'],
            'description' => $data['description'] ?? 'Atualização registrada no painel.',
            'actor_name' => $request->user()?->display_name ?: $request->user()?->name,
            'occurred_at' => now(),
        ]);

        return ApiResponse::success($shipment->fresh('trackingEvents'), 'Entrega atualizada.');
    }
}
