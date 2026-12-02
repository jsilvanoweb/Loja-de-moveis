<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Page extends Model
{
    protected $fillable = [
        'title',
        'slug',
        'eyebrow',
        'summary',
        'blocks',
        'published',
    ];

    protected function casts(): array
    {
        return [
            'blocks' => 'array',
            'published' => 'boolean',
        ];
    }
}
