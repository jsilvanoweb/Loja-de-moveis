<?php

use App\Http\Middleware\CheckPermissionMiddleware;
use App\Http\Middleware\SecurityHeadersMiddleware;
use App\Support\ApiResponse;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->statefulApi();
        $middleware->append(SecurityHeadersMiddleware::class);
        $middleware->alias([
            'permission' => CheckPermissionMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->render(function (ValidationException $e, Request $request) {
            if ($request->is('api/*')) {
                return ApiResponse::error(
                    'Os dados informados são inválidos.',
                    422,
                    $e->errors(),
                    'VALIDATION_ERROR'
                );
            }
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/*')) {
                return ApiResponse::error(
                    'Sessão expirada ou usuário não autenticado.',
                    401,
                    null,
                    'UNAUTHENTICATED'
                );
            }
        });

        $exceptions->render(function (AuthorizationException $e, Request $request) {
            if ($request->is('api/*')) {
                return ApiResponse::error(
                    'Acesso negado para esta operação.',
                    403,
                    null,
                    'FORBIDDEN'
                );
            }
        });

        $exceptions->render(function (ModelNotFoundException $e, Request $request) {
            if ($request->is('api/*')) {
                return ApiResponse::error(
                    'Registro solicitado não encontrado.',
                    404,
                    null,
                    'NOT_FOUND'
                );
            }
        });

        $exceptions->render(function (ThrottleRequestsException $e, Request $request) {
            if ($request->is('api/*')) {
                return ApiResponse::error(
                    'Muitas requisições em sequência. Aguarde alguns instantes.',
                    429,
                    null,
                    'TOO_MANY_REQUESTS'
                );
            }
        });

        $exceptions->render(function (Throwable $e, Request $request) {
            if ($request->is('api/*')) {
                $status = $e instanceof HttpExceptionInterface ? $e->getStatusCode() : 500;
                $message = $status >= 500
                    ? 'Erro interno no servidor ao processar a requisição.'
                    : ($e->getMessage() ?: 'Não foi possível concluir a requisição.');

                return ApiResponse::error(
                    $message,
                    $status,
                    null,
                    $status >= 500 ? 'INTERNAL_ERROR' : 'HTTP_ERROR'
                );
            }
        });
    })->create();
