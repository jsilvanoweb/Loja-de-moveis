<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BusinessGoal extends Model
{
    protected $fillable = [
        'month_key',
        'revenue_goal_cents',
        'profit_goal_cents',
        'expense_limit_cents',
        'module_goals',
    ];

    protected function casts(): array
    {
        return ['module_goals' => 'array'];
    }
}
