<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AccountPayable;
use App\Models\AccountReceivable;
use App\Models\CashClosing;
use App\Models\CashMovement;
use App\Models\CashRegister;
use App\Models\FinancialAccount;
use App\Models\FinancialCategory;
use App\Models\FinancialTransaction;
use App\Models\Order;
use App\Services\FinanceService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FinanceController extends Controller
{
    public function __construct(private readonly FinanceService $financeService) {}

    public function dashboard(Request $request): JsonResponse
    {
        $availableBalanceCents = (int) FinancialAccount::query()->where('status', 'active')->sum('current_balance_cents');

        // Diferencia faturamento, receita reconhecida (não cancelado), recebimento efetivo, despesas e CMV
        $grossBillingCents = (int) Order::query()->where('order_status', '!=', 'Cancelado')->sum('total_cents');
        $cogsCents = (int) Order::query()->where('order_status', '!=', 'Cancelado')->sum('estimated_cost_cents');

        $settledReceiptsCents = (int) FinancialTransaction::query()
            ->where('direction', 'credit')
            ->where('origin_type', '!=', 'transfer')
            ->where('status', 'settled')
            ->sum('net_amount_cents');

        $settledExpensesCents = (int) FinancialTransaction::query()
            ->where('direction', 'debit')
            ->where('origin_type', '!=', 'transfer')
            ->where('status', 'settled')
            ->sum('gross_amount_cents');

        $receivablePendingCents = (int) AccountReceivable::query()->sum('pending_amount_cents');
        $payablePendingCents = (int) AccountPayable::query()->sum('pending_amount_cents');
        $operatingResultCents = $grossBillingCents - $cogsCents - $settledExpensesCents;

        return ApiResponse::success([
            'availableBalanceCents' => $availableBalanceCents,
            'grossBillingCents' => $grossBillingCents,
            'settledReceiptsCents' => $settledReceiptsCents,
            'settledExpensesCents' => $settledExpensesCents,
            'cogsCents' => $cogsCents,
            'accountsReceivableCents' => $receivablePendingCents,
            'accountsPayableCents' => $payablePendingCents,
            'operatingResultCents' => $operatingResultCents,
            'accounts' => FinancialAccount::query()->get(),
            'categories' => FinancialCategory::query()->get(),
        ], 'Indicadores financeiros calculados no servidor.');
    }

    public function transactions(Request $request): JsonResponse
    {
        $query = FinancialTransaction::query()->with(['account:id,name', 'category:id,name,kind', 'costCenter:id,name']);
        if ($dir = $request->query('direction')) {
            $query->where('direction', $dir);
        }
        $paginator = $query->orderByDesc('id')->paginate(40);
        return ApiResponse::success($paginator->items(), 'Movimentações financeiras.', 200, [
            'total' => $paginator->total(),
        ]);
    }

    public function storeIncome(Request $request): JsonResponse
    {
        $data = $request->validate([
            'financial_account_id' => ['required', 'integer', 'exists:financial_accounts,id'],
            'financial_category_id' => ['nullable', 'integer', 'exists:financial_categories,id'],
            'cost_center_id' => ['nullable', 'integer', 'exists:cost_centers,id'],
            'description' => ['required', 'string', 'max:255'],
            'gross_amount_cents' => ['required', 'integer', 'min:1'],
            'fee_amount_cents' => ['nullable', 'integer', 'min:0'],
            'competence_date' => ['nullable', 'date'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ]);
        $data['direction'] = 'credit';
        $data['origin_type'] = 'manual_income';

        $tx = $this->financeService->recordTransaction($data, $request->user());
        return ApiResponse::success($tx, 'Receita registrada.', 201);
    }

    public function storeExpense(Request $request): JsonResponse
    {
        $data = $request->validate([
            'financial_account_id' => ['required', 'integer', 'exists:financial_accounts,id'],
            'financial_category_id' => ['nullable', 'integer', 'exists:financial_categories,id'],
            'cost_center_id' => ['nullable', 'integer', 'exists:cost_centers,id'],
            'description' => ['required', 'string', 'max:255'],
            'gross_amount_cents' => ['required', 'integer', 'min:1'],
            'competence_date' => ['nullable', 'date'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ]);
        $data['direction'] = 'debit';
        $data['origin_type'] = 'manual_expense';

        $tx = $this->financeService->recordTransaction($data, $request->user());
        return ApiResponse::success($tx, 'Despesa registrada.', 201);
    }

    public function cashFlow(): JsonResponse
    {
        $rows = FinancialTransaction::query()
            ->where('origin_type', '!=', 'transfer')
            ->selectRaw("competence_date as date, SUM(CASE WHEN direction = 'credit' THEN net_amount_cents ELSE 0 END) as incomes_cents, SUM(CASE WHEN direction = 'debit' THEN gross_amount_cents ELSE 0 END) as expenses_cents")
            ->groupBy('competence_date')
            ->orderBy('competence_date')
            ->get();

        return ApiResponse::success($rows, 'Fluxo de caixa consolidado.');
    }

    public function transfer(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from_account_id' => ['required', 'integer', 'exists:financial_accounts,id'],
            'to_account_id' => ['required', 'integer', 'exists:financial_accounts,id'],
            'amount_cents' => ['required', 'integer', 'min:1'],
            'description' => ['required', 'string', 'max:255'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ]);

        $res = $this->financeService->transferBetweenAccounts(
            (int) $data['from_account_id'],
            (int) $data['to_account_id'],
            (int) $data['amount_cents'],
            $data['description'],
            $data['idempotency_key'] ?? ('trf-'.time()),
            $request->user()
        );

        return ApiResponse::success($res, 'Transferência entre contas realizada.', 201);
    }

    public function closeCashRegister(Request $request, CashRegister $cashRegister): JsonResponse
    {
        $data = $request->validate([
            'counted_balance_cents' => ['required', 'integer'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $closing = DB::transaction(function () use ($cashRegister, $data, $request) {
            $reg = CashRegister::query()->lockForUpdate()->findOrFail($cashRegister->id);
            $diff = (int) $data['counted_balance_cents'] - $reg->expected_balance_cents;

            $reg->update([
                'status' => 'closed',
                'closed_by' => $request->user()?->id,
                'counted_balance_cents' => (int) $data['counted_balance_cents'],
                'closed_at' => now(),
            ]);

            return CashClosing::create([
                'cash_register_id' => $reg->id,
                'expected_balance_cents' => $reg->expected_balance_cents,
                'counted_balance_cents' => (int) $data['counted_balance_cents'],
                'difference_cents' => $diff,
                'closed_by' => $request->user()?->id,
                'notes' => $data['notes'] ?? null,
            ]);
        });

        return ApiResponse::success($closing, 'Caixa fechado com auditoria.');
    }
}
