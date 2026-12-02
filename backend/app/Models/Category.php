<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Category extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'image_path',
        'icon_name',
        'display_order',
        'active',
        'featured_on_home',
        'subcategories',
    ];

    protected function casts(): array
    {
        return [
            'active' => 'boolean',
            'featured_on_home' => 'boolean',
            'subcategories' => 'array',
        ];
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }
}
