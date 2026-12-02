<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Models\Category;
use App\Models\HomepageSetting;
use App\Models\Page;
use App\Models\StoreSetting;
use App\Services\AuditService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CategoryAndHomeController extends Controller
{
    public function categories(Request $request): JsonResponse
    {
        $query = Category::query()->withCount('products')->orderBy('display_order');
        if (! $request->user()) {
            $query->where('active', true);
        }
        return ApiResponse::success($query->get(), 'Categorias listadas.');
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'icon_name' => ['nullable', 'string', 'max:60'],
            'display_order' => ['nullable', 'integer'],
            'active' => ['nullable', 'boolean'],
            'featured_on_home' => ['nullable', 'boolean'],
            'subcategories' => ['nullable', 'array'],
        ]);
        $data['slug'] = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($data['name']);
        $category = Category::create($data);
        AuditService::record($request->user(), 'categorias', 'CATEGORY_CREATED', 'Category', $category->id);
        return ApiResponse::success($category, 'Categoria criada.', 201);
    }

    public function updateCategory(Request $request, Category $category): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'image_path' => ['nullable', 'string', 'max:500'],
            'display_order' => ['nullable', 'integer'],
            'active' => ['nullable', 'boolean'],
            'featured_on_home' => ['nullable', 'boolean'],
            'subcategories' => ['nullable', 'array'],
        ]);
        $category->update($data);
        AuditService::record($request->user(), 'categorias', 'CATEGORY_UPDATED', 'Category', $category->id);
        return ApiResponse::success($category, 'Categoria atualizada.');
    }

    public function storeBootstrap(): JsonResponse
    {
        $appearance = HomepageSetting::query()->where('mode', 'published')->first();
        $banners = Banner::query()->where('active', true)->orderBy('display_order')->get();
        $settings = StoreSetting::query()->whereIn('section', ['business', 'storeOperation', 'localization', 'currencyAndTax'])->get()->pluck('payload', 'section');
        $pages = Page::query()->where('published', true)->get(['id', 'title', 'slug', 'eyebrow', 'summary']);

        return ApiResponse::success([
            'appearance' => $appearance?->payload,
            'banners' => $banners,
            'settings' => $settings,
            'pages' => $pages,
        ], 'Dados públicos da loja carregados.');
    }

    public function updateAppearance(Request $request): JsonResponse
    {
        $data = $request->validate([
            'mode' => ['required', 'in:draft,published'],
            'theme_key' => ['nullable', 'string', 'max:40'],
            'payload' => ['required', 'array'],
        ]);

        $sanitizedPayload = $this->sanitizeAppearancePayload($data['payload']);

        $record = HomepageSetting::query()->updateOrCreate(
            ['mode' => $data['mode']],
            [
                'theme_key' => $data['theme_key'] ?? 'furniture',
                'payload' => $sanitizedPayload,
                'updated_by' => $request->user()?->id,
            ]
        );

        AuditService::record($request->user(), 'aparencia', 'APPEARANCE_SAVED', 'HomepageSetting', $record->id, null, $data['mode']);
        return ApiResponse::success($record, 'Aparência salva.');
    }

    private function sanitizeAppearancePayload(array $value): array
    {
        $clean = [];
        foreach ($value as $k => $item) {
            if (is_array($item)) {
                $clean[$k] = $this->sanitizeAppearancePayload($item);
            } elseif (is_string($item)) {
                $stripped = preg_replace('/<script\b[^>]*>(.*?)<\/script>/is', '', $item) ?? $item;
                $stripped = preg_replace('/javascript\s*:/i', '', $stripped) ?? $stripped;
                $stripped = preg_replace('/\son\w+\s*=/i', ' ', $stripped) ?? $stripped;
                $clean[$k] = trim($stripped);
            } else {
                $clean[$k] = $item;
            }
        }
        return $clean;
    }
}
