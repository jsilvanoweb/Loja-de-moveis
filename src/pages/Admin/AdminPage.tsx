import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Image,
  Package,
  FolderTree,
  Boxes,
  Users,
  ShoppingBag,
  CreditCard,
  Truck,
  DollarSign,
  ArrowLeft,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

const PLANNED_MODULES = [
  { name: 'Home e Banners', description: 'Gestão de slides, selos de desconto e campanhas.', icon: Image },
  { name: 'Produtos', description: 'Cadastro de móveis, preços, fotos e especificações.', icon: Package },
  { name: 'Categorias', description: 'Organização de ambientes e menus da loja.', icon: FolderTree },
  { name: 'Estoque', description: 'Controle de disponibilidade por SKU.', icon: Boxes },
  { name: 'Clientes', description: 'Histórico, endereços e relacionamento.', icon: Users },
  { name: 'Pedidos', description: 'Acompanhamento de status e faturamento.', icon: ShoppingBag },
  { name: 'Pagamentos', description: 'Pix, cartões, boletos e conciliação.', icon: CreditCard },
  { name: 'Entregas', description: 'Transportadoras, prazos e rastreamento.', icon: Truck },
  { name: 'Financeiro', description: 'Fluxo de caixa, receitas e relatórios.', icon: DollarSign },
];

const PREVIEW_REVENUE = [
  { mes: 'Jul', vendas: 42 },
  { mes: 'Ago', vendas: 54 },
  { mes: 'Set', vendas: 61 },
  { mes: 'Out', vendas: 75 },
  { mes: 'Nov', vendas: 92 },
];

export function AdminPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-100 text-brand-900 text-xs font-bold mb-2">
            <LayoutDashboard size={14} />
            <span>Rota Reservada • Etapa Futura</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-900">
            Painel Administrativo MeuLar Móveis
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Arquitetura preparada para gerenciar toda a loja pública via API Laravel + MySQL 8.4.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-900 text-white text-sm font-semibold hover:bg-brand-800 w-fit"
        >
          <ArrowLeft size={16} />
          <span>Voltar para a Loja</span>
        </Link>
      </div>

      {/* Módulos Planejados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PLANNED_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <div
              key={mod.name}
              className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-900 flex items-center justify-center shrink-0">
                <Icon size={20} />
              </div>
              <div>
                <h2 className="font-bold text-stone-900 text-sm">{mod.name}</h2>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">{mod.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Estrutura visual preparada com Recharts */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="text-base font-extrabold text-stone-900">
            Prévia de Indicadores (Recharts Integrado)
          </h2>
          <p className="text-xs text-stone-500">
            Estrutura pronta para receber séries reais de pedidos e faturamento da API Laravel.
          </p>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={PREVIEW_REVENUE}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="mes" stroke="#78716c" fontSize={12} />
              <YAxis stroke="#78716c" fontSize={12} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="vendas"
                stroke="#103b24"
                fill="#e9f2ec"
                strokeWidth={2.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
