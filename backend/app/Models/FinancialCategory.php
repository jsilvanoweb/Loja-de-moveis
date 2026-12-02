<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinancialCategory extends Model
{
    protected $fillable = ['name', 'kind', 'dre_group', 'active'];

    protected function casts(): array
    {
        return ['active' => 'boolean'];
    }
}
