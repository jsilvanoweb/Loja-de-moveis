<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $canViewCost = $request->user()?->hasPermission('financeiro.costs') ?? false;
        $saleCents = (int) $this->sale_price_cents;
        $promoCents = $this->promo_price_cents ? (int) $this->promo_price_cents : null;
        $hasPromo = $promoCents !== null && $promoCents > 0 && $promoCents < $saleCents;
        $effectiveCents = $hasPromo ? $promoCents : $saleCents;
        $discountPercent = $hasPromo && $saleCents > 0
            ? (int) round((($saleCents - $promoCents) / $saleCents) * 100)
            : 0;
        $seoMeta = is_array($this->seo_meta) ? $this->seo_meta : [];
        $gallery = $this->images->pluck('path')->all();
        if (empty($gallery) && $this->image_path) {
            $gallery = [$this->image_path];
        }

        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'sku' => $this->sku,
            'brand' => $this->brand_name,
            'categoryId' => (string) $this->category_id,
            'categoryName' => $this->category?->name ?? '',
            'categorySlug' => $this->category?->slug ?? '',
            'subcategory' => $this->subcategory ?? '',
            'shortDescription' => $this->short_description ?? '',
            'description' => $this->description ?? '',
            'salePrice' => round($saleCents / 100, 2),
            'promoPrice' => $promoCents ? round($promoCents / 100, 2) : null,
            'price' => round($effectiveCents / 100, 2),
            'originalPrice' => round($saleCents / 100, 2),
            'discountPercent' => $discountPercent,
            'effectivePriceCents' => $effectiveCents,
            'salePriceCents' => $saleCents,
            'costPrice' => $canViewCost ? round($this->cost_price_cents / 100, 2) : 0,
            'inStock' => $this->stock_quantity > 0 || (bool) $this->made_to_order,
            'stockQuantity' => (int) $this->stock_quantity,
            'minStock' => (int) $this->min_stock,
            'status' => $this->status,
            'featured' => (bool) $this->featured,
            'isLaunch' => (bool) $this->is_launch,
            'isPromotion' => (bool) $this->is_promotion,
            'madeToOrder' => (bool) $this->made_to_order,
            'badge' => $this->is_promotion ? 'Oferta' : ($this->is_launch ? 'Lançamento' : null),
            'image' => $this->image_path,
            'gallery' => $gallery,
            'variations' => $this->variants->map(fn ($v) => [
                'id' => (string) $v->id,
                'type' => $v->type,
                'name' => $v->name,
                'sku' => $v->sku,
                'price' => $v->price_cents ? round($v->price_cents / 100, 2) : round($effectiveCents / 100, 2),
                'stock' => (int) $v->stock,
            ])->all(),
            'material' => $this->material ?? '',
            'color' => $this->color ?? '',
            'dimensions' => "{$this->height_cm} × {$this->width_cm} × {$this->depth_cm} cm",
            'heightCm' => (float) $this->height_cm,
            'widthCm' => (float) $this->width_cm,
            'depthCm' => (float) $this->depth_cm,
            'weightKg' => (float) $this->weight_kg,
            'shippingWeightKg' => (float) ($this->weight_kg ?: 15),
            'packageDimensions' => (string) ($seoMeta['packageDimensions'] ?? "{$this->height_cm}x{$this->width_cm}x{$this->depth_cm} cm"),
            'specialDeliveryInfo' => (string) ($seoMeta['specialDeliveryInfo'] ?? 'Entrega com agendamento prévio.'),
            'recommendedEnvironments' => is_array($seoMeta['recommendedEnvironments'] ?? null)
                ? $seoMeta['recommendedEnvironments']
                : [],
            'assemblyInfo' => (string) ($seoMeta['assemblyInfo'] ?? 'Acompanha manual e kit de ferragens.'),
            'warranty' => (string) ($seoMeta['warranty'] ?? '12 meses de garantia contra defeitos de fabricação.'),
            'installments' => (int) ($seoMeta['installments'] ?? 12),
            'rating' => (float) $this->rating,
            'reviewCount' => (int) $this->review_count,
            'seoMeta' => $this->seo_meta,
            'createdAt' => $this->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }
}
