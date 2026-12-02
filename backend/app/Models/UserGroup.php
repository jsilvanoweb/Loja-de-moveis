<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class UserGroup extends Model
{
    protected $fillable = [
        'name',
        'description',
        'default_role_id',
        'extra_permissions',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'extra_permissions' => 'array',
            'active' => 'boolean',
        ];
    }

    public function defaultRole(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'default_role_id');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_group_members')->withTimestamps();
    }
}
