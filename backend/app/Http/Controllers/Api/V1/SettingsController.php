<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CompanyProfile;
use App\Models\StoreIntegration;
use App\Models\StoreSetting;
use App\Services\AuditService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function index(): JsonResponse
    {
        $sections = StoreSetting::query()->get()->pluck('payload', 'section');
        $company = CompanyProfile::query()->first();
        $integrations = StoreIntegration::query()->get();

        return ApiResponse::success([
            'sections' => $sections,
            'company' => $company,
            'integrations' => $integrations,
        ], 'Configurações da plataforma carregadas.');
    }

    public function updateSection(Request $request, string $section): JsonResponse
    {
        $data = $request->validate([
            'payload' => ['required', 'array'],
        ]);

        $setting = StoreSetting::query()->updateOrCreate(
            ['section' => $section],
            [
                'payload' => $data['payload'],
                'updated_by' => $request->user()?->id,
            ]
        );

        if ($section === 'company') {
            CompanyProfile::query()->updateOrCreate(['id' => 1], [
                'legal_name' => $data['payload']['legalName'] ?? 'Empresa Configurada',
                'trade_name' => $data['payload']['tradeName'] ?? 'Loja',
                'commercial_name' => $data['payload']['commercialName'] ?? null,
                'cnpj' => $data['payload']['cnpj'] ?? null,
                'phone' => $data['payload']['phone'] ?? null,
                'whatsapp' => $data['payload']['whatsapp'] ?? null,
                'commercial_email' => $data['payload']['commercialEmail'] ?? null,
                'financial_email' => $data['payload']['financialEmail'] ?? null,
                'city' => $data['payload']['city'] ?? null,
                'state' => $data['payload']['state'] ?? null,
                'zip_code' => $data['payload']['zipCode'] ?? null,
            ]);
        }

        AuditService::record($request->user(), 'configuracoes', 'SETTING_SECTION_UPDATED', 'StoreSetting', $section);

        return ApiResponse::success($setting, "Configuração '{$section}' salva.");
    }

    public function updateIntegration(Request $request, string $code): JsonResponse
    {
        $data = $request->validate([
            'public_config' => ['nullable', 'array'],
            'credentials' => ['nullable', 'array'],
        ]);

        $integration = StoreIntegration::query()->where('code', $code)->firstOrFail();
        $update = [
            'public_config' => $data['public_config'] ?? $integration->public_config,
            'status' => 'configured',
        ];
        if (! empty($data['credentials'])) {
            $update['encrypted_credentials'] = json_encode($data['credentials']);
        }
        $integration->update($update);

        AuditService::record($request->user(), 'configuracoes', 'INTEGRATION_UPDATED', 'StoreIntegration', $code);
        return ApiResponse::success($integration->fresh(), 'Integração atualizada (segredos criptografados no servidor).');
    }
}
