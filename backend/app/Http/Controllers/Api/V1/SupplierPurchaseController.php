<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccountPayable;
use App\Models\PurchaseOrder;
use App\Models\Supplier;
use App\Services\AuditService;
use App\Services\InventoryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SupplierPurchaseController extends Controller
{
    public function __construct(private readonly InventoryService $inventoryService) {}

    public function suppliers(): JsonResponse
    {
        return ApiResponse::success(Supplier::query()->orderBy('legal_name')->get(), 'Fornecedores listados.');
    }

    public function storeSupplier(Request $request): JsonResponse
    {
        $data = $request->validate([
            'legal_name' => ['required', 'string', 'max:255'],
            'trade_name' => ['nullable', 'string', 'max:255'],
            'cnpj' => ['required', 'string', 'max:24', 'unique:suppliers,cnpj'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email'],
            'average_lead_days' => ['nullable', 'integer', 'min:0'],
            'payment_terms' => ['nullable', 'string', 'max:255'],
        ]);
        $supplier = Supplier::create($data);
        AuditService::record($request->user(), 'fornecedores', 'SUPPLIER_CREATED', 'Supplier', $supplier->id);
        return ApiResponse::success($supplier, 'Fornecedor cadastrado.', 201);
    }

    public function purchaseOrders(): JsonResponse
    {
        return ApiResponse::success(
            PurchaseOrder::query()->with(['supplier', 'items.product'])->latest()->get(),
            'Ordens de compra listadas.'
        );
    }

    public function receivePurchaseOrder(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $updated = DB::transaction(function () use ($purchaseOrder, $request) {
            $po = PurchaseOrder::query()->lockForUpdate()->with('items')->findOrFail($purchaseOrder->id);
            if ($po->stock_received) {
                return $po;
            }

            foreach ($po->items as $item) {
                $this->inventoryService->adjustStock(
                    productId: $item->product_id,
                    quantityDelta: $item->quantity,
                    type: 'entry',
                    reason: "Recebimento compra #{$po->po_number}",
                    actor: $request->user(),
                    unitCostCents: $item->unit_cost_cents,
                    referenceType: 'purchase_order',
                    referenceId: (string) $po->id
                );
            }

            if (! $po->payable_generated && $po->total_cents > 0) {
                AccountPayable::create([
                    'idempotency_key' => "po-payable-{$po->id}",
                    'supplier_id' => $po->supplier_id,
                    'purchase_order_id' => $po->id,
                    'description' => "Compra #{$po->po_number}",
                    'original_amount_cents' => $po->total_cents,
                    'paid_amount_cents' => 0,
                    'pending_amount_cents' => $po->total_cents,
                    'issue_date' => now()->toDateString(),
                    'due_date' => now()->addDays(30)->toDateString(),
                    'status' => 'Pendente',
                ]);
                $po->payable_generated = true;
            }

            $po->stock_received = true;
            $po->status = 'received';
            $po->received_at = now();
            $po->save();

            return $po->fresh(['supplier', 'items.product']);
        });

        return ApiResponse::success($updated, 'Compra recebida sem duplicidade de estoque ou contas a pagar.');
    }
}
