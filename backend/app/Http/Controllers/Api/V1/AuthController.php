<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:4'],
            'issue_token' => ['nullable', 'boolean'],
            'device_name' => ['nullable', 'string', 'max:80'],
        ]);

        /** @var User|null $user */
        $user = User::query()->where('email', strtolower(trim($credentials['email'])))->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            AuditService::record(null, 'autenticacao', 'LOGIN_FAILED', 'User', $credentials['email']);
            return ApiResponse::error('Credenciais inválidas.', 401, null, 'INVALID_CREDENTIALS');
        }

        if ($user->status !== 'active') {
            return ApiResponse::error('Usuário bloqueado ou inativo.', 403, null, 'ACCOUNT_INACTIVE');
        }

        $user->update(['last_access_at' => now()]);

        // Suporta autenticação Stateful SPA Cookie (web) e Bearer Sanctum expirável
        $token = null;
        if ($request->boolean('issue_token', true)) {
            $token = $user->createToken(
                $credentials['device_name'] ?? 'admin-panel',
                ['*'],
                now()->addMinutes((int) config('sanctum.expiration', 120))
            )->plainTextToken;
        } elseif ($request->hasSession()) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();
        }

        AuditService::record($user, 'autenticacao', 'LOGIN_SUCCESS', 'User', $user->id);

        return ApiResponse::success([
            'user' => $this->serializeUser($user),
            'token' => $token,
            'expiresInMinutes' => (int) config('sanctum.expiration', 120),
        ], 'Autenticação realizada com sucesso.');
    }

    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        return ApiResponse::success($this->serializeUser($user), 'Sessão autenticada.');
    }

    public function logout(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        if ($user) {
            if ($user->currentAccessToken()) {
                $user->currentAccessToken()->delete();
            }
            if ($request->hasSession()) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }
            AuditService::record($user, 'autenticacao', 'LOGOUT', 'User', $user->id);
        }

        return ApiResponse::success(null, 'Sessão encerrada com segurança.');
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $user = User::query()->where('email', strtolower($data['email']))->first();

        if ($user) {
            $rawToken = Str::random(40);
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                ['token' => Hash::make($rawToken), 'created_at' => now()]
            );
            AuditService::record($user, 'autenticacao', 'PASSWORD_RESET_REQUESTED', 'User', $user->id);
        }

        // Resposta neutra evita enumeração de e-mails existentes
        return ApiResponse::success(
            null,
            'Se o e-mail estiver cadastrado, as instruções de redefinição serão enviadas.'
        );
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $record = DB::table('password_reset_tokens')->where('email', strtolower($data['email']))->first();
        if (! $record || ! Hash::check($data['token'], $record->token)) {
            return ApiResponse::error('Token de redefinição inválido ou expirado.', 422, null, 'INVALID_RESET_TOKEN');
        }

        $user = User::query()->where('email', strtolower($data['email']))->firstOrFail();
        $user->update(['password' => $data['password']]);
        $user->tokens()->delete();
        DB::table('password_reset_tokens')->where('email', $user->email)->delete();

        AuditService::record($user, 'autenticacao', 'PASSWORD_RESET_COMPLETED', 'User', $user->id);

        return ApiResponse::success(null, 'Senha redefinida com sucesso.');
    }

    public function sessions(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $tokens = $user->tokens()->select(['id', 'name', 'last_used_at', 'expires_at', 'created_at'])->get();
        return ApiResponse::success($tokens, 'Sessões ativas listadas.');
    }

    public function revokeSession(Request $request, int $tokenId): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->tokens()->where('id', $tokenId)->delete();
        return ApiResponse::success(null, 'Token de sessão revogado.');
    }

    private function serializeUser(User $user): array
    {
        $user->loadMissing(['roles', 'department', 'groups']);
        return [
            'id' => (string) $user->id,
            'fullName' => $user->name,
            'displayName' => $user->display_name ?: $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'status' => $user->status,
            'jobTitle' => $user->job_title,
            'departmentName' => $user->department?->name,
            'roles' => $user->roles->map(fn ($r) => ['id' => (string) $r->id, 'slug' => $r->slug, 'name' => $r->name, 'isSystemOwner' => $r->is_system_owner])->all(),
            'permissions' => $user->effectivePermissionKeys(),
            'isOwner' => $user->isOwner(),
        ];
    }
}
