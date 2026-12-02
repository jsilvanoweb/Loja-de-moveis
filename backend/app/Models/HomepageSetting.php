<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HomepageSetting extends Model
{
    protected $fillable = ['mode', 'theme_key', 'payload', 'updated_by'];

    protected function casts(): array
    {
        return ['payload' => 'array'];
    }
}
