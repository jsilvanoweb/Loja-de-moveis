<?php

namespace App\Http\Middleware;

use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPermissionMiddleware
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();
        if (! $user) {
            return ApiResponse::error('Autenticação necessária.', 401, null, 'UNAUTHENTICATED');
        }

        if ($user->status !== 'active') {
            return ApiResponse::error('Conta administrativa suspensa ou inativa.', 403, null, 'ACCOUNT_INACTIVE');
        }

        if (! $user->hasPermission($permission)) {
            return ApiResponse::error(
                'Você não possui permissão para executar esta ação.',
                403,
                ['required_permission' => $permission],
                'FORBIDDEN'
            );
        }

        return $next($request);
    }
}
