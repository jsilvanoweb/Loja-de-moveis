<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Conversation;
use App\Models\ConversationMessage;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\Department;
use App\Models\MessageTemplate;
use App\Models\Product;
use App\Models\Role;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoCatalogSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            return;
        }

        $adminDep = Department::query()->first();
        $ownerRole = Role::query()->where('slug', 'proprietario')->first();
        $sellerRole = Role::query()->where('slug', 'vendedor')->first();

        $owner = User::query()->firstOrCreate(
            ['email' => 'admin@meularmoveis.com.br'],
            [
                'name' => 'Ana Paula Silva (Demo)',
                'display_name' => 'Ana Paula',
                'password' => 'Demo@2026!',
                'department_id' => $adminDep?->id,
                'job_title' => 'Proprietário / Diretor Geral',
                'status' => 'active',
            ]
        );
        if ($ownerRole) {
            $owner->roles()->syncWithoutDetaching([$ownerRole->id]);
        }

        $seller = User::query()->firstOrCreate(
            ['email' => 'vendedor.demo@meularmoveis.com.br'],
            [
                'name' => 'Lucas Martins (Demo)',
                'display_name' => 'Lucas M.',
                'password' => 'Demo@2026!',
                'department_id' => $adminDep?->id,
                'job_title' => 'Consultor de Vendas',
                'status' => 'active',
            ]
        );
        if ($sellerRole) {
            $seller->roles()->syncWithoutDetaching([$sellerRole->id]);
        }

        $catSofas = Category::query()->firstOrCreate(
            ['slug' => 'sofas'],
            [
                'name' => 'Sofás',
                'description' => 'Sofás retráteis, de canto e living.',
                'active' => true,
                'featured_on_home' => true,
                'subcategories' => ['Retrátil', 'Living', 'Canto'],
            ]
        );

        $catMesas = Category::query()->firstOrCreate(
            ['slug' => 'mesas-de-jantar'],
            [
                'name' => 'Mesas de Jantar',
                'description' => 'Conjuntos em madeira maciça e design contemporâneo.',
                'active' => true,
                'featured_on_home' => true,
                'subcategories' => ['4 Lugares', '6 Lugares', '8 Lugares'],
            ]
        );

        Product::query()->firstOrCreate(
            ['sku' => 'ML-SOFA-001'],
            [
                'category_id' => $catSofas->id,
                'name' => 'Sofá Living Linen 3 Lugares',
                'slug' => 'sofa-living-linen-3-lugares',
                'subcategory' => 'Living',
                'brand_name' => 'Atelier Design',
                'short_description' => 'Estofado em linho natural com estrutura em eucalipto tratado.',
                'description' => 'Sofá confortável com percintas elásticas e espuma D33.',
                'cost_price_cents' => 145000,
                'sale_price_cents' => 289000,
                'promo_price_cents' => 249000,
                'stock_quantity' => 12,
                'min_stock' => 3,
                'status' => 'active',
                'featured' => true,
                'is_promotion' => true,
                'weight_kg' => 48.500,
            ]
        );

        Product::query()->firstOrCreate(
            ['sku' => 'ML-MESA-002'],
            [
                'category_id' => $catMesas->id,
                'name' => 'Mesa de Jantar Carvalho 6 Lugares',
                'slug' => 'mesa-jantar-carvalho-6-lugares',
                'subcategory' => '6 Lugares',
                'brand_name' => 'Madeira Nobre',
                'short_description' => 'Tampo laminado em carvalho europeu com base chanfrada.',
                'description' => 'Ideal para salas de jantar amplas.',
                'cost_price_cents' => 110000,
                'sale_price_cents' => 219000,
                'stock_quantity' => 8,
                'min_stock' => 2,
                'status' => 'active',
                'featured' => true,
                'weight_kg' => 36.000,
            ]
        );

        Supplier::query()->firstOrCreate(
            ['cnpj' => '11.222.333/0001-44'],
            [
                'legal_name' => 'Indústria de Estofados Sul Ltda (Demo)',
                'trade_name' => 'Estofados Sul',
                'status' => 'active',
                'contact_name' => 'Marcos Oliveira',
                'phone' => '(11) 4000-1000',
                'average_lead_days' => 7,
            ]
        );

        $customer = Customer::query()->firstOrCreate(
            ['email' => 'mariana.ferreira@exemplo.com'],
            [
                'code' => 'CLI-1001',
                'person_type' => 'PF',
                'name' => 'Mariana Costa Ferreira',
                'phone' => '(11) 98877-6655',
                'whatsapp' => '5511988776655',
                'status' => 'active',
                'tags' => ['VIP'],
            ]
        );

        Coupon::query()->firstOrCreate(
            ['code' => 'BEMVINDO10'],
            [
                'internal_name' => 'Boas-vindas 10% (Demo)',
                'discount_kind' => 'percentage',
                'discount_value' => 10,
                'min_order_cents' => 50000,
                'status' => 'active',
            ]
        );

        MessageTemplate::query()->firstOrCreate(
            ['internal_name' => 'pedido_confirmacao_v1'],
            [
                'category' => 'Pedidos',
                'language' => 'pt_BR',
                'content' => 'Olá {{1}}, recebemos seu pedido #{{2}} no valor de {{3}}.',
                'variables' => ['{{nome_cliente}}', '{{numero_pedido}}', '{{valor_pedido}}'],
                'meta_status' => 'pending_submission',
            ]
        );

        $conv = Conversation::query()->firstOrCreate(
            ['normalized_phone' => '5511988776655'],
            [
                'customer_id' => $customer->id,
                'customer_name' => $customer->name,
                'status' => 'Em atendimento',
                'priority' => 'Alta',
                'team_name' => 'Vendas e Orçamentos',
                'department_name' => 'Comercial',
                'assigned_user_id' => $seller->id,
                'last_message_at' => now(),
            ]
        );

        if ($conv->messages()->count() === 0) {
            ConversationMessage::create([
                'conversation_id' => $conv->id,
                'sender_type' => 'customer',
                'sender_name' => $customer->name,
                'body' => 'Olá! Gostaria de confirmar o prazo de entrega do Sofá Living Linen.',
                'delivery_status' => 'received',
                'sent_at' => now(),
            ]);
        }
    }
}
