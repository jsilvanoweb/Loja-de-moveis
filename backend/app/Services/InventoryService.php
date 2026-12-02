<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\StockBalance;
use App\Models\StockMovement;
use App\Models\StockReservation;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    public function adjustStock(
        int $productId,
        int $quantityDelta,
        string $type,
        string $reason,
        ?User $actor = null,
        ?int $variantId = null,
        ?int $unitCostCents = null,
        ?string $referenceType = null,
        ?string $referenceId = null,
        bool $allowNegative = false
    ): StockMovement {
        return DB::transaction(function () use (
            $productId,
            $quantityDelta,
            $type,
            $reason,
            $actor,
            $variantId,
            $unitCostCents,
            $referenceType,
            $referenceId,
            $allowNegative
        ) {
            $product = Product::query()->lockForUpdate()->findOrFail($productId);
            $variant = $variantId
                ? ProductVariant::query()->where('product_id', $product->id)->lockForUpdate()->findOrFail($variantId)
                : null;

            $previousStock = $variant ? $variant->stock : $product->stock_quantity;
            $newStock = $previousStock + $quantityDelta;

            if (! $allowNegative && $newStock < 0 && ! $product->made_to_order) {
                throw ValidationException::withMessages([
                    'stock' => ["Estoque insuficiente para {$product->name}. Disponível: {$previousStock}."],
                ]);
            }

            if ($variant) {
                $variant->stock = max(0, $newStock);
                $variant->save();
                $product->stock_quantity = (int) $product->variants()->sum('stock');
            } else {
                $product->stock_quantity = max(0, $newStock);
            }

            // Custo médio ponderado em entradas com custo informado
            if ($quantityDelta > 0 && $unitCostCents !== null && $unitCostCents > 0) {
                $oldTotalValue = max(0, $previousStock) * $product->cost_price_cents;
                $incomingValue = $quantityDelta * $unitCostCents;
                $totalUnits = max(1, max(0, $previousStock) + $quantityDelta);
                $product->cost_price_cents = (int) round(($oldTotalValue + $incomingValue) / $totalUnits);
            }

            if ($product->stock_quantity <= 0 && $product->status === 'active' && ! $product->made_to_order) {
                $product->status = 'out_of_stock';
            } elseif ($product->stock_quantity > 0 && $product->status === 'out_of_stock') {
                $product->status = 'active';
            }

            $product->save();

            $warehouse = Warehouse::query()->firstOrCreate(
                ['code' => 'CD-PRINCIPAL'],
                ['name' => 'Centro de Distribuição Principal', 'is_default' => true, 'active' => true]
            );

            $balance = StockBalance::query()->firstOrCreate(
                [
                    'warehouse_id' => $warehouse->id,
                    'product_id' => $product->id,
                    'product_variant_id' => $variant?->id,
                ],
                [
                    'available_quantity' => 0,
                    'reserved_quantity' => 0,
                    'average_cost_cents' => $product->cost_price_cents,
                ]
            );
            $balance->available_quantity = $variant ? $variant->stock : $product->stock_quantity;
            $balance->average_cost_cents = $product->cost_price_cents;
            $balance->save();

            return StockMovement::create([
                'warehouse_id' => $warehouse->id,
                'product_id' => $product->id,
                'product_variant_id' => $variant?->id,
                'type' => $type,
                'quantity_delta' => $quantityDelta,
                'previous_stock' => $previousStock,
                'new_stock' => $newStock,
                'unit_cost_cents' => $unitCostCents ?? $product->cost_price_cents,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'reason' => $reason,
                'actor_id' => $actor?->id,
                'actor_name' => $actor ? ($actor->display_name ?: $actor->name) : 'Sistema',
                'created_at' => now(),
            ]);
        });
    }

    public function reserveStock(int $productId, int $quantity, string $referenceCode, ?int $variantId = null, int $minutes = 30): StockReservation
    {
        return DB::transaction(function () use ($productId, $quantity, $referenceCode, $variantId, $minutes) {
            $product = Product::query()->lockForUpdate()->findOrFail($productId);
            $available = $variantId
                ? (ProductVariant::query()->findOrFail($variantId)->stock)
                : $product->stock_quantity;

            if ($available < $quantity && ! $product->made_to_order) {
                throw ValidationException::withMessages([
                    'stock' => ["Saldo insuficiente para reservar {$product->name}."],
                ]);
            }

            return StockReservation::create([
                'product_id' => $product->id,
                'product_variant_id' => $variantId,
                'reference_code' => $referenceCode,
                'quantity' => $quantity,
                'status' => 'active',
                'expires_at' => now()->addMinutes($minutes),
            ]);
        });
    }

    public function releaseReservations(string $referenceCode): int
    {
        return StockReservation::query()
            ->where('reference_code', $referenceCode)
            ->where('status', 'active')
            ->update(['status' => 'released']);
    }
}
