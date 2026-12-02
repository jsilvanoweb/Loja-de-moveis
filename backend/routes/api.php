<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CategoryAndHomeController;
use App\Http\Controllers\Api\V1\CustomerController;
use App\Http\Controllers\Api\V1\FinanceController;
use App\Http\Controllers\Api\V1\InventoryController;
use App\Http\Controllers\Api\V1\LogisticsController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\ReportsController;
use App\Http\Controllers\Api\V1\SecurityAdminController;
use App\Http\Controllers\Api\V1\SettingsController;
use App\Http\Controllers\Api\V1\SupplierPurchaseController;
use App\Http\Controllers\Api\V1\WhatsAppController;
use App\Support\ApiResponse;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', fn () => ApiResponse::success([
        'status' => 'ok',
        'timezone' => config('app.timezone'),
        'version' => '1.0.0',
    ], 'API v1 operacional.'));

    // Autenticação
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:login');
        Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:login');

        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/sessions', [AuthController::class, 'sessions']);
            Route::delete('/sessions/{tokenId}', [AuthController::class, 'revokeSession']);
        });
    });

    // Rotas públicas da loja / catálogo / frete / cupons / checkout / webhooks
    Route::get('/store/bootstrap', [CategoryAndHomeController::class, 'storeBootstrap']);
    Route::get('/categories', [CategoryAndHomeController::class, 'categories']);
    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/{idOrSlug}', [ProductController::class, 'show']);
    Route::get('/payments/methods', [PaymentController::class, 'methods']);
    Route::get('/logistics/methods', [LogisticsController::class, 'methods']);
    Route::post('/logistics/quote', [LogisticsController::class, 'quote']);
    Route::post('/coupons/validate', [OrderController::class, 'validateCoupon']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::post('/customers', [CustomerController::class, 'store']);

    // Webhooks externos com validação de assinatura
    Route::post('/webhooks/payments/{provider}', [PaymentController::class, 'webhook']);
    Route::get('/webhooks/meta-whatsapp', [WhatsAppController::class, 'verifyMetaWebhook']);
    Route::post('/webhooks/meta-whatsapp', [WhatsAppController::class, 'receiveMetaWebhook']);

    // Rotas Administrativas Protegidas via Laravel Sanctum + RBAC
    Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () {
        // Produtos
        Route::post('/products', [ProductController::class, 'store'])->middleware('permission:produtos.create');
        Route::put('/products/{product}', [ProductController::class, 'update'])->middleware('permission:produtos.edit');
        Route::delete('/products/{product}', [ProductController::class, 'destroy'])->middleware('permission:produtos.delete');
        Route::post('/products/{product}/images', [ProductController::class, 'uploadImage'])->middleware('permission:produtos.edit');

        // Categorias e Aparência
        Route::post('/categories', [CategoryAndHomeController::class, 'storeCategory'])->middleware('permission:categorias.create');
        Route::put('/categories/{category}', [CategoryAndHomeController::class, 'updateCategory'])->middleware('permission:categorias.edit');
        Route::put('/appearance', [CategoryAndHomeController::class, 'updateAppearance'])->middleware('permission:aparencia.configure');

        // Estoque
        Route::get('/inventory', [InventoryController::class, 'index'])->middleware('permission:estoque.view');
        Route::get('/inventory/movements', [InventoryController::class, 'movements'])->middleware('permission:estoque.view');
        Route::post('/inventory/movements', [InventoryController::class, 'storeMovement'])->middleware('permission:estoque.edit');

        // Fornecedores e Compras
        Route::get('/suppliers', [SupplierPurchaseController::class, 'suppliers'])->middleware('permission:fornecedores.view');
        Route::post('/suppliers', [SupplierPurchaseController::class, 'storeSupplier'])->middleware('permission:fornecedores.create');
        Route::get('/purchase-orders', [SupplierPurchaseController::class, 'purchaseOrders'])->middleware('permission:fornecedores.view');
        Route::post('/purchase-orders/{purchaseOrder}/receive', [SupplierPurchaseController::class, 'receivePurchaseOrder'])->middleware('permission:estoque.entry');

        // Clientes
        Route::get('/customers', [CustomerController::class, 'index'])->middleware('permission:clientes.view');
        Route::get('/customers/{customer}', [CustomerController::class, 'show'])->middleware('permission:clientes.view');
        Route::put('/customers/{customer}', [CustomerController::class, 'update'])->middleware('permission:clientes.edit');

        // Pedidos
        Route::get('/orders', [OrderController::class, 'index'])->middleware('permission:pedidos.view');
        Route::get('/orders/{order}', [OrderController::class, 'show'])->middleware('permission:pedidos.view');
        Route::post('/orders/{order}/approve', [OrderController::class, 'approve'])->middleware('permission:pedidos.approve');
        Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel'])->middleware('permission:pedidos.cancel');

        // Pagamentos
        Route::get('/payments', [PaymentController::class, 'index'])->middleware('permission:pagamentos.view');
        Route::post('/payments/{payment}/confirm', [PaymentController::class, 'confirm'])->middleware('permission:pagamentos.approve');
        Route::post('/payments/{payment}/refund', [PaymentController::class, 'refund'])->middleware('permission:pagamentos.approve');

        // Logística
        Route::get('/logistics/zones', [LogisticsController::class, 'zones'])->middleware('permission:entregas.view');
        Route::get('/logistics/shipments', [LogisticsController::class, 'shipments'])->middleware('permission:entregas.view');
        Route::put('/logistics/shipments/{shipment}/status', [LogisticsController::class, 'updateShipmentStatus'])->middleware('permission:entregas.edit');

        // Financeiro
        Route::prefix('finance')->middleware('can:finance.view')->group(function () {
            Route::get('/dashboard', [FinanceController::class, 'dashboard']);
            Route::get('/transactions', [FinanceController::class, 'transactions']);
            Route::get('/cash-flow', [FinanceController::class, 'cashFlow']);
            Route::post('/incomes', [FinanceController::class, 'storeIncome'])->middleware('can:finance.manage');
            Route::post('/expenses', [FinanceController::class, 'storeExpense'])->middleware('can:finance.manage');
            Route::post('/transfers', [FinanceController::class, 'transfer'])->middleware('can:finance.manage');
            Route::post('/cash-registers/{cashRegister}/close', [FinanceController::class, 'closeCashRegister'])->middleware('permission:financeiro.cash_close');
        });

        // Relatórios & BI
        Route::get('/reports/executive', [ReportsController::class, 'executive'])->middleware('permission:relatorios.view');
        Route::post('/reports/goals', [ReportsController::class, 'saveGoal'])->middleware('permission:relatorios.configure');

        // Usuários, Permissões e Auditoria
        Route::get('/users', [SecurityAdminController::class, 'users'])->middleware('permission:usuarios.view');
        Route::post('/users', [SecurityAdminController::class, 'storeUser'])->middleware('permission:usuarios.create');
        Route::patch('/users/{user}/status', [SecurityAdminController::class, 'updateUserStatus'])->middleware('permission:usuarios.edit');
        Route::get('/roles', [SecurityAdminController::class, 'roles'])->middleware('permission:usuarios.view');
        Route::post('/roles', [SecurityAdminController::class, 'storeRole'])->middleware('permission:usuarios.roles');
        Route::put('/roles/{role}/permissions', [SecurityAdminController::class, 'syncRolePermissions'])->middleware('permission:usuarios.permissions');
        Route::get('/audit-logs', [SecurityAdminController::class, 'auditLogs'])->middleware('permission:usuarios.view');

        // Configurações Gerais
        Route::get('/settings', [SettingsController::class, 'index'])->middleware('permission:configuracoes.view');
        Route::put('/settings/{section}', [SettingsController::class, 'updateSection'])->middleware('permission:configuracoes.configure');
        Route::put('/integrations/{code}', [SettingsController::class, 'updateIntegration'])->middleware('permission:configuracoes.configure');

        // WhatsApp Business & Atendimento
        Route::prefix('whatsapp')->group(function () {
            Route::get('/conversations', [WhatsAppController::class, 'conversations'])->middleware('permission:whatsapp.view_conversations');
            Route::get('/conversations/{conversation}/messages', [WhatsAppController::class, 'messages'])->middleware('permission:whatsapp.view_conversations');
            Route::post('/messages', [WhatsAppController::class, 'sendMessage'])->middleware('permission:whatsapp.reply');
            Route::patch('/conversations/{conversation}/assign', [WhatsAppController::class, 'assign'])->middleware('permission:whatsapp.assign');
            Route::get('/templates', [WhatsAppController::class, 'templates'])->middleware('permission:whatsapp.view_conversations');
            Route::put('/consents', [WhatsAppController::class, 'updateConsent'])->middleware('permission:whatsapp.reply');
        });
    });
});
