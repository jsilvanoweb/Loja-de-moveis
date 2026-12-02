<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'name',
        'display_name',
        'email',
        'phone',
        'password',
        'department_id',
        'job_title',
        'status',
        'last_access_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_access_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_roles')->withTimestamps();
    }

    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(UserGroup::class, 'user_group_members')->withTimestamps();
    }

    public function isOwner(): bool
    {
        return $this->roles()->where('is_system_owner', true)->exists();
    }

    public function effectivePermissionKeys(): array
    {
        if ($this->status !== 'active') {
            return [];
        }

        if ($this->isOwner()) {
            return Permission::query()->pluck('key')->all();
        }

        $rolePerms = $this->roles()
            ->with('permissions:id,key')
            ->get()
            ->flatMap(fn (Role $r) => $r->permissions->pluck('key'))
            ->all();

        $groupPerms = $this->groups()
            ->where('active', true)
            ->get()
            ->flatMap(fn (UserGroup $g) => $g->extra_permissions ?? [])
            ->all();

        return array_values(array_unique([...$rolePerms, ...$groupPerms]));
    }

    public function hasPermission(string $permissionKey): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        if ($this->isOwner()) {
            return true;
        }

        if (in_array($permissionKey, $this->effectivePermissionKeys(), true)) {
            return true;
        }

        // Acesso básico ao módulo se possuir .view ou permissão granular do módulo
        if (str_ends_with($permissionKey, '.view')) {
            $prefix = str_replace('.view', '.', $permissionKey);
            foreach ($this->effectivePermissionKeys() as $key) {
                if (str_starts_with($key, $prefix)) {
                    return true;
                }
            }
        }

        return false;
    }
}
