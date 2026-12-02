<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CostCenter extends Model
{
    protected $fillable = ['code', 'name', 'description', 'monthly_budget_cents', 'active'];

    protected function casts(): array
    {
        return ['active' => 'boolean'];
    }
}
