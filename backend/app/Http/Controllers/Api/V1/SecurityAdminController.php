<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Models\UserGroup;
use App\Services\AuditService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class SecurityAdminController extends Controller
{
    public function users(): JsonResponse
    {
        $users = User::query()->with(['roles:id,slug,name,badge_color,is_system_owner', 'department:id,name', 'groups:id,name'])->orderBy('id')->get();
        return ApiResponse::success($users, 'Usuários administrativos listados.');
    }

    public function storeUser(Request $request): JsonResponse
    {
        Gate::authorize('create', User::class);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'display_name' => ['nullable', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8'],
            'department_id' => ['nullable', 'integer', 'exists:departments,id'],
            'job_title' => ['nullable', 'string', 'max:120'],
            'role_id' => ['required', 'integer', 'exists:roles,id'],
            'status' => ['nullable', 'in:active,inactive,blocked'],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'display_name' => $data['display_name'] ?? $data['name'],
            'email' => strtolower(trim($data['email'])),
            'phone' => $data['phone'] ?? null,
            'password' => $data['password'],
            'department_id' => $data['department_id'] ?? null,
            'job_title' => $data['job_title'] ?? null,
            'status' => $data['status'] ?? 'active',
        ]);

        $user->roles()->sync([$data['role_id']]);
        AuditService::record($request->user(), 'usuarios', 'USER_CREATED', 'User', $user->id);

        return ApiResponse::success($user->load(['roles', 'department']), 'Usuário cadastrado com senha protegida por hash.', 201);
    }

    public function updateUserStatus(Request $request, User $user): JsonResponse
    {
        Gate::authorize('update', $user);

        $data = $request->validate(['status' => ['required', 'in:active,inactive,blocked']]);

        // Impede bloquear/desativar o último proprietário ativo
        if ($user->isOwner() && $data['status'] !== 'active') {
            $activeOwners = User::query()
                ->where('status', 'active')
                ->whereHas('roles', fn ($q) => $q->where('is_system_owner', true))
                ->count();
            if ($activeOwners <= 1) {
                return ApiResponse::error(
                    'Não é permitido desativar ou bloquear o último Proprietário ativo.',
                    409,
                    null,
                    'LAST_OWNER_PROTECTED'
                );
            }
        }

        $prev = $user->status;
        $user->update(['status' => $data['status']]);
        if ($data['status'] !== 'active') {
            $user->tokens()->delete();
        }

        AuditService::record($request->user(), 'usuarios', 'USER_STATUS_CHANGED', 'User', $user->id, $prev, $data['status']);
        return ApiResponse::success($user, 'Status do usuário atualizado.');
    }

    public function roles(): JsonResponse
    {
        return ApiResponse::success([
            'roles' => Role::query()->with('permissions:id,key,module,label')->get(),
            'permissions' => Permission::query()->orderBy('module')->get(),
            'departments' => Department::query()->get(),
            'groups' => UserGroup::query()->with('members:id,name,display_name')->get(),
        ], 'Matriz de perfis, permissões e equipes carregada.');
    }

    public function syncRolePermissions(Request $request, Role $role): JsonResponse
    {
        if ($role->is_system_owner) {
            return ApiResponse::error('O perfil Proprietário mantém acesso integral protegido.', 409, null, 'OWNER_ROLE_PROTECTED');
        }

        $data = $request->validate([
            'permission_keys' => ['required', 'array'],
            'permission_keys.*' => ['string', 'exists:permissions,key'],
        ]);

        $ids = Permission::query()->whereIn('key', $data['permission_keys'])->pluck('id')->all();
        $role->permissions()->sync($ids);

        AuditService::record($request->user(), 'usuarios', 'ROLE_PERMISSIONS_UPDATED', 'Role', $role->id, null, $data['permission_keys']);

        return ApiResponse::success($role->fresh('permissions'), 'Permissões do perfil atualizadas no servidor.');
    }

    public function storeRole(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:255'],
            'badge_color' => ['nullable', 'string', 'max:20'],
            'permission_keys' => ['nullable', 'array'],
        ]);

        $role = Role::create([
            'slug' => Str::slug($data['name']) . '-' . Str::lower(Str::random(3)),
            'name' => strtoupper($data['name']),
            'description' => $data['description'] ?? '',
            'badge_color' => $data['badge_color'] ?? '#0f766e',
            'is_system_owner' => false,
            'is_editable' => true,
        ]);

        if (! empty($data['permission_keys'])) {
            $ids = Permission::query()->whereIn('key', $data['permission_keys'])->pluck('id')->all();
            $role->permissions()->sync($ids);
        }

        return ApiResponse::success($role->load('permissions'), 'Perfil criado.', 201);
    }

    public function auditLogs(): JsonResponse
    {
        return ApiResponse::success(
            AuditLog::query()->orderByDesc('id')->paginate(50),
            'Trilha de auditoria imutável.'
        );
    }
}
