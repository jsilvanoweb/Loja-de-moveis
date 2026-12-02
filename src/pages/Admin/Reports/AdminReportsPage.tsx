import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Building2,
  CreditCard,
  DollarSign,
  FolderTree,
  LayoutDashboard,
  Package,
  Percent,
  ShoppingBag,
  Sliders,
  TicketPercent,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { resolveBiDateRange } from '../../../services/metricsService';
import type { BiDateRange, BiSectionTab } from '../../../types/bi';
import { ExecutiveDashboard } from '../../../components/admin/bi/ExecutiveDashboard';
import { SalesReports } from '../../../components/admin/bi/SalesReports';
import { RevenueReports } from '../../../components/admin/bi/RevenueReports';
import { ProductCategoryAnalytics } from '../../../components/admin/bi/ProductCategoryAnalytics';
import { CustomerOrderAnalytics } from '../../../components/admin/bi/CustomerOrderAnalytics';
import { PaymentInventoryAnalytics } from '../../../components/admin/bi/PaymentInventoryAnalytics';
import { SupplierDeliveryAnalytics } from '../../../components/admin/bi/SupplierDeliveryAnalytics';
import { PromotionFinancialAnalytics } from '../../../components/admin/bi/PromotionFinancialAnalytics';
import { ProfitabilityReports } from '../../../components/admin/bi/ProfitabilityReports';
import { PeriodComparison } from '../../../components/admin/bi/PeriodComparison';
import { CustomReportBuilder } from '../../../components/admin/bi/CustomReportBuilder';

const BI_TABS: {
  id: BiSectionTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'sales', label: 'Relatório de vendas', icon: TrendingUp },
  { id: 'revenue', label: 'Relatório de faturamento', icon: DollarSign },
  { id: 'products', label: 'Análise de produtos', icon: Package },
  { id: 'categories', label: 'Análise de categorias', icon: FolderTree },
  { id: 'customers', label: 'Análise de clientes', icon: Users },
  { id: 'orders', label: 'Análise de pedidos', icon: ShoppingBag },
  { id: 'payments', label: 'Análise de pagamentos', icon: CreditCard },
  { id: 'inventory', label: 'Análise de estoque', icon: Boxes },
  { id: 'suppliers', label: 'Análise de fornecedores', icon: Building2 },
  { id: 'deliveries', label: 'Análise de entregas', icon: Truck },
  { id: 'promotions', label: 'Análise de promoções', icon: TicketPercent },
  { id: 'financial', label: 'Análise financeira', icon: BarChart3 },
  { id: 'profitability', label: 'Rentabilidade', icon: Percent },
  { id: 'comparison', label: 'Comparativos', icon: ArrowLeftRight },
  { id: 'custom', label: 'Relatórios personalizados', icon: Sliders },
];

export function AdminReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('aba') as BiSectionTab | null;
  const activeTab: BiSectionTab =
    urlTab && BI_TABS.some((t) => t.id === urlTab) ? urlTab : 'overview';

  const [range, setRange] = useState<BiDateRange>(() =>
    resolveBiDateRange('30d')
  );

  function handleSelectTab(tab: BiSectionTab) {
    setSearchParams({ aba: tab });
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho e 16 Submenus */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-900 text-[11px] font-bold mb-1.5">
            <span>Central de Inteligência Empresarial • Base Reprodutível</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900">
            Relatórios Gerenciais & Business Intelligence (BI)
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Painel executivo, análises operacionais e relatórios customizados integrados a todos os módulos da loja.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-stone-100">
          {BI_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-brand-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Área Ativa */}
      {activeTab === 'overview' && (
        <ExecutiveDashboard
          range={range}
          onChangeRange={setRange}
          onNavigateTab={handleSelectTab}
        />
      )}

      {activeTab === 'sales' && (
        <SalesReports range={range} onChangeRange={setRange} />
      )}

      {activeTab === 'revenue' && (
        <RevenueReports range={range} onChangeRange={setRange} />
      )}

      {(activeTab === 'products' || activeTab === 'categories') && (
        <ProductCategoryAnalytics
          mode={activeTab}
          range={range}
          onChangeRange={setRange}
        />
      )}

      {(activeTab === 'customers' || activeTab === 'orders') && (
        <CustomerOrderAnalytics
          mode={activeTab}
          range={range}
          onChangeRange={setRange}
        />
      )}

      {(activeTab === 'payments' || activeTab === 'inventory') && (
        <PaymentInventoryAnalytics
          mode={activeTab}
          range={range}
          onChangeRange={setRange}
        />
      )}

      {(activeTab === 'suppliers' || activeTab === 'deliveries') && (
        <SupplierDeliveryAnalytics
          mode={activeTab}
          range={range}
          onChangeRange={setRange}
        />
      )}

      {(activeTab === 'promotions' || activeTab === 'financial') && (
        <PromotionFinancialAnalytics
          mode={activeTab}
          range={range}
          onChangeRange={setRange}
        />
      )}

      {activeTab === 'profitability' && (
        <ProfitabilityReports range={range} onChangeRange={setRange} />
      )}

      {activeTab === 'comparison' && <PeriodComparison />}

      {activeTab === 'custom' && (
        <CustomReportBuilder range={range} onChangeRange={setRange} />
      )}
    </div>
  );
}
