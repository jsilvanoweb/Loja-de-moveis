<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Banner extends Model
{
    protected $fillable = [
        'position',
        'title',
        'subtitle',
        'eyebrow',
        'cta_text',
        'cta_link',
        'image_path',
        'display_order',
        'active',
    ];

    protected function casts(): array
    {
        return ['active' => 'boolean'];
    }
}
