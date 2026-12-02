<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\BusinessGoal;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Shipment;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportsController extends Controller
{
    public function executive(Request $request): JsonResponse
    {
        $start = $request->query('start_date');
        $end = $request->query('end_date');

        $ordersQuery = Order::query()->where('order_status', '!=', 'Cancelado');
        if ($start) {
            $ordersQuery->whereDate('created_at', '>=', $start);
        }
        if ($end) {
            $ordersQuery->whereDate('created_at', '<=', $end);
        }

        $ordersCount = (clone $ordersQuery)->count();
        $grossRevenueCents = (int) (clone $ordersQuery)->sum('total_cents');
        $avgTicketCents = $ordersCount > 0 ? (int) round($grossRevenueCents / $ordersCount) : 0;
        $cogsCents = (int) (clone $ordersQuery)->sum('estimated_cost_cents');
        $grossProfitCents = $grossRevenueCents - $cogsCents;

        $topProducts = OrderItem::query()
            ->selectRaw('product_id, product_name_snapshot, SUM(quantity) as units_sold, SUM(subtotal_cents) as revenue_cents')
            ->groupBy('product_id', 'product_name_snapshot')
            ->orderByDesc('revenue_cents')
            ->limit(10)
            ->get();

        $paymentsByMethod = Payment::query()
            ->selectRaw('method_code, COUNT(*) as count, SUM(paid_amount_cents) as paid_cents')
            ->groupBy('method_code')
            ->get();

        return ApiResponse::success([
            'summary' => [
                'ordersCount' => $ordersCount,
                'grossRevenueCents' => $grossRevenueCents,
                'avgTicketCents' => $avgTicketCents,
                'cogsCents' => $cogsCents,
                'grossProfitCents' => $grossProfitCents,
                'customersCount' => Customer::query()->count(),
                'productsActiveCount' => Product::query()->where('status', 'active')->count(),
                'shipmentsDeliveredCount' => Shipment::query()->where('status', 'Entregue')->count(),
            ],
            'topProducts' => $topProducts,
            'paymentsByMethod' => $paymentsByMethod,
            'goals' => BusinessGoal::query()->orderByDesc('month_key')->limit(6)->get(),
        ], 'Relatório executivo agregado no servidor.');
    }

    public function saveGoal(Request $request): JsonResponse
    {
        $data = $request->validate([
            'month_key' => ['required', 'string', 'size:7'],
            'revenue_goal_cents' => ['required', 'integer', 'min:0'],
            'profit_goal_cents' => ['required', 'integer', 'min:0'],
            'expense_limit_cents' => ['required', 'integer', 'min:0'],
        ]);

        $goal = BusinessGoal::query()->updateOrCreate(['month_key' => $data['month_key']], $data);
        return ApiResponse::success($goal, 'Meta comercial salva.');
    }
}
