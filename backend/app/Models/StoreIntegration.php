<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreIntegration extends Model
{
    protected $fillable = [
        'code',
        'category',
        'name',
        'status',
        'public_config',
        'encrypted_credentials',
    ];

    protected $hidden = ['encrypted_credentials'];

    protected function casts(): array
    {
        return [
            'public_config' => 'array',
            'encrypted_credentials' => 'encrypted',
        ];
    }
}
