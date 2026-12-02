<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\InventoryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InventoryController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    public function index(Request $request): JsonResponse
    {
        $items = Product::query()
            ->with('category:id,name')
            ->select(['id', 'category_id', 'name', 'sku', 'stock_quantity', 'min_stock', 'cost_price_cents', 'sale_price_cents', 'status'])
            ->orderBy('stock_quantity')
            ->get()
            ->map(function (Product $p) {
                $level = $p->stock_quantity <= 0 ? 'out_of_stock' : ($p->stock_quantity <= $p->min_stock ? 'low' : 'normal');
                return [
                    'productId' => (string) $p->id,
                    'name' => $p->name,
                    'sku' => $p->sku,
                    'categoryName' => $p->category?->name ?? '',
                    'stockQuantity' => $p->stock_quantity,
                    'minStock' => $p->min_stock,
                    'averageCostCents' => $p->cost_price_cents,
                    'stockLevel' => $level,
                    'status' => $p->status,
                ];
            });

        return ApiResponse::success($items, 'Posição de estoque carregada.');
    }

    public function movements(Request $request): JsonResponse
    {
        $query = StockMovement::query()->with('product:id,name,sku');
        if ($productId = $request->query('product_id')) {
            $query->where('product_id', $productId);
        }
        $paginator = $query->orderByDesc('id')->paginate(50);

        return ApiResponse::success($paginator->items(), 'Histórico de movimentações.', 200, [
            'total' => $paginator->total(),
        ]);
    }

    public function storeMovement(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'product_variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'type' => ['required', 'in:entry,exit,adjustment,transfer,return'],
            'quantity' => ['required', 'integer', 'min:1'],
            'unit_cost_cents' => ['nullable', 'integer', 'min:0'],
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $delta = in_array($data['type'], ['exit'], true) ? -(int) $data['quantity'] : (int) $data['quantity'];

        $movement = $this->inventoryService->adjustStock(
            productId: (int) $data['product_id'],
            quantityDelta: $delta,
            type: $data['type'],
            reason: $data['reason'],
            actor: $request->user(),
            variantId: $data['product_variant_id'] ?? null,
            unitCostCents: $data['unit_cost_cents'] ?? null
        );

        return ApiResponse::success($movement, 'Movimentação de estoque registrada.', 201);
    }
}
