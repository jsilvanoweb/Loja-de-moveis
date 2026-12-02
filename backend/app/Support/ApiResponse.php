<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

class ApiResponse
{
    public static function success(
        mixed $data = null,
        string $message = 'Operação realizada com sucesso.',
        int $status = 200,
        array $meta = []
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
            'meta' => $meta ?: (object) [],
        ], $status);
    }

    public static function error(
        string $message = 'Não foi possível processar a solicitação.',
        int $status = 400,
        mixed $errors = null,
        string $code = 'REQUEST_ERROR'
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors' => $errors ?? (object) [],
            'code' => $code,
        ], $status);
    }
}
