<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerConsent;
use App\Services\AuditService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Customer::query()->with(['addresses', 'preference']);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('whatsapp', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $paginator = $query->orderByDesc('id')->paginate(min(100, (int) $request->query('per_page', 24)));

        return ApiResponse::success($paginator->items(), 'Clientes listados.', 200, [
            'total' => $paginator->total(),
            'currentPage' => $paginator->currentPage(),
            'lastPage' => $paginator->lastPage(),
        ]);
    }

    public function show(Customer $customer): JsonResponse
    {
        $customer->load(['addresses', 'preference', 'consents', 'orders' => fn ($q) => $q->latest()->limit(15)]);
        return ApiResponse::success($customer, 'Cliente carregado.');
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'person_type' => ['nullable', 'in:PF,PJ'],
            'name' => ['required', 'string', 'max:255'],
            'trade_name' => ['nullable', 'string', 'max:255'],
            'document' => ['nullable', 'string', 'max:24'],
            'email' => ['required', 'email', 'max:255', 'unique:customers,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'whatsapp' => ['nullable', 'string', 'max:30'],
            'marketing_opt_in' => ['nullable', 'boolean'],
            'preferred_channel' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'array'],
        ]);

        $customer = DB::transaction(function () use ($data) {
            $code = 'CLI-' . strtoupper(Str::random(6));
            $customer = Customer::create([
                'code' => $code,
                'person_type' => $data['person_type'] ?? 'PF',
                'name' => $data['name'],
                'trade_name' => $data['trade_name'] ?? null,
                'document' => $data['document'] ?? null,
                'email' => strtolower(trim($data['email'])),
                'phone' => $data['phone'] ?? null,
                'whatsapp' => $data['whatsapp'] ?? ($data['phone'] ?? null),
                'status' => 'active',
            ]);

            $customer->preference()->create([
                'preferred_channel' => $data['preferred_channel'] ?? 'WhatsApp',
                'marketing_opt_in' => (bool) ($data['marketing_opt_in'] ?? false),
            ]);

            CustomerConsent::create([
                'customer_id' => $customer->id,
                'purpose' => 'Atendimento e comunicações de pedidos',
                'granted' => true,
                'origin' => 'Cadastro API',
                'granted_at' => now(),
            ]);

            if (! empty($data['address']['street']) && ! empty($data['address']['zip_code'])) {
                $customer->addresses()->create([
                    'label' => $data['address']['label'] ?? 'Principal',
                    'zip_code' => $data['address']['zip_code'],
                    'street' => $data['address']['street'],
                    'number' => $data['address']['number'] ?? 'S/N',
                    'complement' => $data['address']['complement'] ?? null,
                    'neighborhood' => $data['address']['neighborhood'] ?? '',
                    'city' => $data['address']['city'] ?? '',
                    'state' => $data['address']['state'] ?? '',
                    'is_primary' => true,
                ]);
            }

            return $customer->load(['addresses', 'preference']);
        });

        AuditService::record($request->user(), 'clientes', 'CUSTOMER_CREATED', 'Customer', $customer->id);

        return ApiResponse::success($customer, 'Cliente cadastrado.', 201);
    }

    public function update(Request $request, Customer $customer): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'whatsapp' => ['nullable', 'string', 'max:30'],
            'status' => ['nullable', 'in:active,inactive'],
            'tags' => ['nullable', 'array'],
            'internal_notes' => ['nullable', 'string'],
        ]);

        $customer->update($data);
        AuditService::record($request->user(), 'clientes', 'CUSTOMER_UPDATED', 'Customer', $customer->id);

        return ApiResponse::success($customer->fresh(['addresses', 'preference']), 'Cliente atualizado.');
    }
}
