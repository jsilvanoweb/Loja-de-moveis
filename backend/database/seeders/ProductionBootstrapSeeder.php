<?php

namespace Database\Seeders;

use App\Models\CompanyProfile;
use App\Models\CostCenter;
use App\Models\Department;
use App\Models\FinancialAccount;
use App\Models\FinancialCategory;
use App\Models\PaymentMethod;
use App\Models\Permission;
use App\Models\Role;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\StoreIntegration;
use App\Models\StoreSetting;
use App\Models\Warehouse;
use Illuminate\Database\Seeder;

class ProductionBootstrapSeeder extends Seeder
{
    public function run(): void
    {
        $modules = [
            'dashboard', 'produtos', 'categorias', 'estoque', 'fornecedores',
            'clientes', 'pedidos', 'pagamentos', 'entregas', 'aparencia',
            'promocoes', 'financeiro', 'relatorios', 'usuarios', 'configuracoes', 'whatsapp',
        ];
        $actions = ['view', 'create', 'edit', 'delete', 'approve', 'export', 'print', 'configure'];

        $allPermissionIds = [];
        foreach ($modules as $mod) {
            foreach ($actions as $act) {
                $perm = Permission::query()->firstOrCreate(
                    ['key' => "{$mod}.{$act}"],
                    [
                        'module' => $mod,
                        'label' => ucfirst($act) . ' ' . ucfirst($mod),
                        'action_group' => $act,
                        'is_sensitive' => in_array($act, ['delete', 'approve', 'configure'], true),
                    ]
                );
                $allPermissionIds[$perm->key] = $perm->id;
            }
        }

        $specialPerms = [
            ['produtos.change_price', 'produtos', 'Alterar preços', 'edit', true],
            ['estoque.entry', 'estoque', 'Registrar entradas', 'create', false],
            ['estoque.exit', 'estoque', 'Registrar saídas', 'edit', false],
            ['estoque.adjust', 'estoque', 'Realizar ajustes', 'approve', true],
            ['pedidos.cancel', 'pedidos', 'Cancelar pedidos', 'delete', true],
            ['pedidos.approve', 'pedidos', 'Aprovar pedidos', 'approve', true],
            ['financeiro.revenue', 'financeiro', 'Faturamento', 'view', true],
            ['financeiro.cashflow', 'financeiro', 'Fluxo de caixa', 'view', true],
            ['financeiro.payable', 'financeiro', 'Contas a pagar', 'edit', true],
            ['financeiro.receivable', 'financeiro', 'Contas a receber', 'edit', true],
            ['financeiro.costs', 'financeiro', 'Custos CMV', 'view', true],
            ['financeiro.margins', 'financeiro', 'Margens de lucro', 'view', true],
            ['financeiro.cash_close', 'financeiro', 'Fechar caixa físico', 'approve', true],
            ['usuarios.roles', 'usuarios', 'Gerenciar perfis', 'configure', true],
            ['usuarios.permissions', 'usuarios', 'Alterar permissões', 'approve', true],
            ['whatsapp.view_conversations', 'whatsapp', 'Visualizar conversas', 'view', false],
            ['whatsapp.reply', 'whatsapp', 'Responder mensagens', 'edit', false],
            ['whatsapp.assign', 'whatsapp', 'Atribuir atendimentos', 'approve', false],
            ['whatsapp.close', 'whatsapp', 'Encerrar conversas', 'edit', false],
            ['whatsapp.manage_templates', 'whatsapp', 'Criar modelos', 'create', false],
            ['whatsapp.manage_campaigns', 'whatsapp', 'Gerenciar campanhas', 'create', true],
            ['whatsapp.configure_automations', 'whatsapp', 'Configurar automações', 'configure', true],
        ];

        foreach ($specialPerms as [$key, $mod, $label, $grp, $sens]) {
            $perm = Permission::query()->firstOrCreate(
                ['key' => $key],
                [
                    'module' => $mod,
                    'label' => $label,
                    'action_group' => $grp,
                    'is_sensitive' => $sens,
                ]
            );
            $allPermissionIds[$perm->key] = $perm->id;
        }

        $ownerRole = Role::query()->firstOrCreate(
            ['slug' => 'proprietario'],
            [
                'name' => 'PROPRIETÁRIO',
                'description' => 'Acesso completo e proteção contra remoção acidental.',
                'badge_color' => '#103b24',
                'is_system_owner' => true,
                'is_editable' => true,
            ]
        );
        $ownerRole->permissions()->sync(array_values($allPermissionIds));

        $sellerRole = Role::query()->firstOrCreate(
            ['slug' => 'vendedor'],
            [
                'name' => 'VENDEDOR',
                'description' => 'Vendas, clientes, catálogo e atendimento — sem acesso a financeiro/custos.',
                'badge_color' => '#d97706',
                'is_system_owner' => false,
                'is_editable' => true,
            ]
        );
        $sellerRole->permissions()->sync(array_values(array_filter([
            $allPermissionIds['dashboard.view'] ?? null,
            $allPermissionIds['produtos.view'] ?? null,
            $allPermissionIds['categorias.view'] ?? null,
            $allPermissionIds['clientes.view'] ?? null,
            $allPermissionIds['clientes.create'] ?? null,
            $allPermissionIds['pedidos.view'] ?? null,
            $allPermissionIds['pedidos.create'] ?? null,
            $allPermissionIds['whatsapp.view_conversations'] ?? null,
            $allPermissionIds['whatsapp.reply'] ?? null,
        ])));

        $finRole = Role::query()->firstOrCreate(
            ['slug' => 'financeiro'],
            [
                'name' => 'FINANCEIRO',
                'description' => 'Operações financeiras, contas e conciliação.',
                'badge_color' => '#059669',
                'is_system_owner' => false,
                'is_editable' => true,
            ]
        );
        $finRole->permissions()->sync(array_values(array_filter([
            $allPermissionIds['dashboard.view'] ?? null,
            $allPermissionIds['financeiro.view'] ?? null,
            $allPermissionIds['financeiro.create'] ?? null,
            $allPermissionIds['financeiro.revenue'] ?? null,
            $allPermissionIds['financeiro.cashflow'] ?? null,
            $allPermissionIds['financeiro.payable'] ?? null,
            $allPermissionIds['financeiro.receivable'] ?? null,
            $allPermissionIds['financeiro.cash_close'] ?? null,
            $allPermissionIds['pagamentos.view'] ?? null,
            $allPermissionIds['pagamentos.approve'] ?? null,
            $allPermissionIds['relatorios.view'] ?? null,
        ])));

        Department::query()->firstOrCreate(['name' => 'Administração'], ['active' => true]);
        Department::query()->firstOrCreate(['name' => 'Comercial / Vendas'], ['active' => true]);
        Department::query()->firstOrCreate(['name' => 'Financeiro'], ['active' => true]);

        Warehouse::query()->firstOrCreate(
            ['code' => 'CD-PRINCIPAL'],
            ['name' => 'Centro de Distribuição Principal', 'is_default' => true, 'active' => true]
        );

        PaymentMethod::query()->firstOrCreate(['code' => 'pix'], [
            'display_name' => 'Pix',
            'description' => 'Pagamento instantâneo com desconto à vista.',
            'enabled' => true,
            'display_order' => 1,
            'discount_percent' => 5.00,
            'estimated_fee_percent' => 0.99,
            'instructions' => 'Pague pelo aplicativo do seu banco usando o código gerado.',
        ]);
        PaymentMethod::query()->firstOrCreate(['code' => 'credit_card'], [
            'display_name' => 'Cartão de Crédito',
            'description' => 'Parcelamento configurável.',
            'enabled' => true,
            'display_order' => 2,
            'allow_installments' => true,
            'max_installments' => 12,
            'interest_free_installments' => 6,
            'estimated_fee_percent' => 3.49,
        ]);
        PaymentMethod::query()->firstOrCreate(['code' => 'boleto'], [
            'display_name' => 'Boleto Bancário',
            'description' => 'Compensação em até 2 dias úteis.',
            'enabled' => true,
            'display_order' => 3,
            'discount_percent' => 3.00,
            'estimated_fee_percent' => 1.50,
        ]);

        ShippingMethod::query()->firstOrCreate(['code' => 'own_delivery'], [
            'name' => 'Entrega Própria',
            'base_price_cents' => 6900,
            'min_days' => 2,
            'max_days' => 5,
            'enabled' => true,
            'display_order' => 1,
        ]);
        ShippingMethod::query()->firstOrCreate(['code' => 'store_pickup'], [
            'name' => 'Retirada na Loja',
            'base_price_cents' => 0,
            'min_days' => 1,
            'max_days' => 1,
            'requires_address' => false,
            'enabled' => true,
            'display_order' => 2,
        ]);

        ShippingZone::query()->firstOrCreate(['name' => 'Brasil — Padrão'], [
            'scope_type' => 'state',
            'priority' => 1,
            'active' => true,
        ]);

        FinancialAccount::query()->firstOrCreate(['name' => 'Conta Bancária Principal'], [
            'type' => 'checking',
            'institution' => 'Banco Configurável',
            'initial_balance_cents' => 0,
            'current_balance_cents' => 0,
            'is_default_for_orders' => true,
            'status' => 'active',
        ]);

        FinancialCategory::query()->firstOrCreate(['name' => 'Vendas da Loja'], ['kind' => 'income', 'dre_group' => 'gross_revenue']);
        FinancialCategory::query()->firstOrCreate(['name' => 'Compra de Mercadorias'], ['kind' => 'expense', 'dre_group' => 'cogs']);
        CostCenter::query()->firstOrCreate(['code' => 'CC-GERAL'], ['name' => 'Operação Geral', 'monthly_budget_cents' => 1000000]);

        CompanyProfile::query()->firstOrCreate(['id' => 1], [
            'legal_name' => 'Empresa Configurável Ltda',
            'trade_name' => 'Minha Loja',
            'commercial_name' => 'Minha Loja',
            'country' => 'Brasil',
            'business_segment' => 'Varejo Geral',
        ]);

        StoreSetting::query()->firstOrCreate(['section' => 'localization'], [
            'payload' => ['defaultLanguage' => 'pt-BR', 'timezone' => 'America/Sao_Paulo'],
        ]);

        StoreIntegration::query()->firstOrCreate(['code' => 'meta_whatsapp'], [
            'category' => 'whatsapp_business',
            'name' => 'Meta WhatsApp Business Cloud API',
            'status' => 'not_connected',
        ]);
    }
}
