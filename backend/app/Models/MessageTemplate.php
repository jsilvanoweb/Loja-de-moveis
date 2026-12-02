<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MessageTemplate extends Model
{
    protected $fillable = [
        'internal_name',
        'category',
        'language',
        'content',
        'variables',
        'meta_status',
    ];

    protected function casts(): array
    {
        return ['variables' => 'array'];
    }
}
