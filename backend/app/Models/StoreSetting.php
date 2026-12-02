<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreSetting extends Model
{
    protected $fillable = ['section', 'payload', 'updated_by'];

    protected function casts(): array
    {
        return ['payload' => 'array'];
    }
}
