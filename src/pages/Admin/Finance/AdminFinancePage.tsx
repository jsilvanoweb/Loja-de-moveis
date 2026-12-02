import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDownCircle,
  ArrowRightLeft,
  ArrowUpCircle,
  BarChart3,
  BookOpen,
  Calculator,
  CheckSquare,
  DollarSign,
  FileSpreadsheet,
  FolderTree,
  Landmark,
  Layers,
  LayoutDashboard,
  Lock,
  Percent,
  Settings,
} from 'lucide-react';
import { resolveDateRangeFromPreset } from '../../../services/financeService';
import type {
  FinanceDateRange,
  FinanceSectionTab,
} from '../../../types/finance';
import { FinanceDashboard } from '../../../components/admin/finance/FinanceDashboard';
import { CashFlowPage } from '../../../components/admin/finance/CashFlowPage';
import { IncomeExpenseManagement } from '../../../components/admin/finance/IncomeExpenseManagement';
import { AccountsPayable } from '../../../components/admin/finance/AccountsPayable';
import { AccountsReceivable } from '../../../components/admin/finance/AccountsReceivable';
import { FinancialAccountsTransfers } from '../../../components/admin/finance/FinancialAccountsTransfers';
import { CashRegisterClosing } from '../../../components/admin/finance/CashRegisterClosing';
import { FinancialReconciliation } from '../../../components/admin/finance/FinancialReconciliation';
import { CategoriesCostCenters } from '../../../components/admin/finance/CategoriesCostCenters';
import { IncomeStatement } from '../../../components/admin/finance/IncomeStatement';
import { ProfitabilityAnalysis } from '../../../components/admin/finance/ProfitabilityAnalysis';
import { FinanceReportsPlanningCalendar } from '../../../components/admin/finance/FinanceReportsPlanningCalendar';
import { FinanceSettingsAudit } from '../../../components/admin/finance/FinanceSettingsAudit';

const FINANCE_TABS: {
  id: FinanceSectionTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'cashflow', label: 'Fluxo de caixa', icon: BarChart3 },
  { id: 'incomes', label: 'Receitas', icon: ArrowUpCircle },
  { id: 'expenses', label: 'Despesas', icon: ArrowDownCircle },
  { id: 'payable', label: 'Contas a pagar', icon: FileSpreadsheet },
  { id: 'receivable', label: 'Contas a receber', icon: DollarSign },
  { id: 'accounts', label: 'Contas financeiras', icon: Landmark },
  { id: 'cash-register', label: 'Controle de caixa', icon: Lock },
  { id: 'reconciliation', label: 'Conciliação financeira', icon: CheckSquare },
  { id: 'transfers', label: 'Transferências', icon: ArrowRightLeft },
  { id: 'cost-centers', label: 'Centros de custo', icon: Layers },
  { id: 'categories', label: 'Categorias financeiras', icon: FolderTree },
  { id: 'dre', label: 'Demonstrativo de resultados', icon: BookOpen },
  { id: 'profitability', label: 'Rentabilidade', icon: Percent },
  { id: 'reports', label: 'Relatórios financeiros', icon: Calculator },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

export function AdminFinancePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('aba') as FinanceSectionTab | null;
  const activeTab: FinanceSectionTab =
    urlTab && FINANCE_TABS.some((t) => t.id === urlTab) ? urlTab : 'overview';

  const [range, setRange] = useState<FinanceDateRange>(() =>
    resolveDateRangeFromPreset('30d')
  );

  function handleSelectTab(tab: FinanceSectionTab) {
    setSearchParams({ aba: tab });
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho e 16 submenus */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-900 text-[11px] font-bold mb-1.5">
              <span>Módulo Financeiro Demonstrativo • Valores em Centavos</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-stone-900">
              Gestão Financeira & Fluxo de Caixa
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Controle gerencial integrado a Pedidos, Pagamentos, Estoque, Fornecedores, Logística e Promoções.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-stone-100">
          {FINANCE_TABS.map((tab) => {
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

      {/* Área ativa */}
      {activeTab === 'overview' && (
        <FinanceDashboard
          range={range}
          onChangeRange={setRange}
          onNavigateTab={handleSelectTab}
        />
      )}

      {activeTab === 'cashflow' && (
        <CashFlowPage range={range} onChangeRange={setRange} />
      )}

      {activeTab === 'incomes' && <IncomeExpenseManagement kind="income" />}

      {activeTab === 'expenses' && <IncomeExpenseManagement kind="expense" />}

      {activeTab === 'payable' && <AccountsPayable />}

      {activeTab === 'receivable' && <AccountsReceivable />}

      {activeTab === 'accounts' && <FinancialAccountsTransfers mode="accounts" />}

      {activeTab === 'transfers' && <FinancialAccountsTransfers mode="transfers" />}

      {activeTab === 'cash-register' && <CashRegisterClosing />}

      {activeTab === 'reconciliation' && <FinancialReconciliation />}

      {activeTab === 'categories' && <CategoriesCostCenters mode="categories" />}

      {activeTab === 'cost-centers' && <CategoriesCostCenters mode="cost-centers" />}

      {activeTab === 'dre' && (
        <IncomeStatement range={range} onChangeRange={setRange} />
      )}

      {activeTab === 'profitability' && (
        <ProfitabilityAnalysis range={range} onChangeRange={setRange} />
      )}

      {activeTab === 'reports' && (
        <FinanceReportsPlanningCalendar range={range} onChangeRange={setRange} />
      )}

      {activeTab === 'settings' && <FinanceSettingsAudit />}
    </div>
  );
}
