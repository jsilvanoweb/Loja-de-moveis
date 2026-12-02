<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Services\AuditService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Product::query()->with(['category', 'variants', 'images']);

        if ($search = trim((string) $request->query('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('short_description', 'like', "%{$search}%");
            });
        }

        if ($catSlug = $request->query('category')) {
            if ($catSlug !== 'todas') {
                $query->whereHas('category', fn ($q) => $q->where('slug', $catSlug));
            }
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        } elseif (! $request->user()) {
            $query->whereIn('status', ['active', 'out_of_stock']);
        }

        if ($request->boolean('featured')) {
            $query->where('featured', true);
        }

        if ($request->boolean('offers')) {
            $query->where('is_promotion', true);
        }

        $sort = $request->query('sort', 'newest');
        match ($sort) {
            'price_asc' => $query->orderBy('sale_price_cents'),
            'price_desc' => $query->orderByDesc('sale_price_cents'),
            'featured' => $query->orderByDesc('featured')->orderByDesc('id'),
            default => $query->orderByDesc('id'),
        };

        $perPage = min(100, max(1, (int) $request->query('per_page', 24)));
        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            ProductResource::collection($paginator->items()),
            'Produtos listados.',
            200,
            [
                'total' => $paginator->total(),
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
            ]
        );
    }

    public function show(string $idOrSlug, Request $request): JsonResponse
    {
        $product = Product::query()
            ->with(['category', 'variants', 'images', 'attributes'])
            ->where(is_numeric($idOrSlug) ? 'id' : 'slug', $idOrSlug)
            ->firstOrFail();

        return ApiResponse::success(new ProductResource($product), 'Produto carregado.');
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['slug'] = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($data['name']) . '-' . Str::lower(Str::random(4));

        $product = Product::create($data);
        AuditService::record($request->user(), 'produtos', 'PRODUCT_CREATED', 'Product', $product->id, null, $product->sku);

        return ApiResponse::success(
            new ProductResource($product->load(['category', 'variants', 'images'])),
            'Produto cadastrado com sucesso.',
            201
        );
    }

    public function update(StoreProductRequest $request, Product $product): JsonResponse
    {
        $prevPrice = $product->sale_price_cents;
        $product->update($request->validated());

        AuditService::record(
            $request->user(),
            'produtos',
            'PRODUCT_UPDATED',
            'Product',
            $product->id,
            ['sale_price_cents' => $prevPrice],
            ['sale_price_cents' => $product->sale_price_cents]
        );

        return ApiResponse::success(
            new ProductResource($product->fresh(['category', 'variants', 'images'])),
            'Produto atualizado.'
        );
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $product->delete();
        AuditService::record($request->user(), 'produtos', 'PRODUCT_DELETED', 'Product', $product->id);
        return ApiResponse::success(null, 'Produto removido.');
    }

    public function uploadImage(Request $request, Product $product): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'alt_text' => ['nullable', 'string', 'max:180'],
        ]);

        $path = $request->file('image')->store("products/{$product->id}", 'public');
        $img = $product->images()->create([
            'path' => "/storage/{$path}",
            'alt_text' => $request->input('alt_text', $product->name),
            'sort_order' => $product->images()->count() + 1,
            'is_primary' => $product->images()->count() === 0,
        ]);

        if (! $product->image_path) {
            $product->update(['image_path' => $img->path]);
        }

        return ApiResponse::success($img, 'Imagem validada e armazenada.', 201);
    }
}
