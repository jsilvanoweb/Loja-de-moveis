import { useState, type FormEvent } from 'react';
import { FolderTree, Layers, Play, Plus, Repeat } from 'lucide-react';
import {
  useCostCentersQuery,
  useFinanceMutationHelper,
  useFinancialCategoriesQuery,
  useManualTransactionsQuery,
  usePayablesQuery,
  useRecurringRulesQuery,
} from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { useToast } from '../../../contexts/ToastContext';
import type { DreGroupKey, FinancialCategoryKind } from '../../../types/finance';

interface CategoriesCostCentersProps {
  mode: 'categories' | 'cost-centers';
}

export function CategoriesCostCenters({ mode }: CategoriesCostCentersProps) {
  const { showToast } = useToast();
  const mutate = useFinanceMutationHelper();
  const { data: categories = [] } = useFinancialCategoriesQuery();
  const { data: costCenters = [] } = useCostCentersQuery();
  const { data: manualTxs = [] } = useManualTransactionsQuery();
  const { data: payables = [] } = usePayablesQuery();
  const { data: recurringRules = [] } = useRecurringRulesQuery();

  const [catName, setCatName] = useState('');
  const [catKind, setCatKind] = useState<FinancialCategoryKind>('expense');
  const [catDre, setCatDre] = useState<DreGroupKey>('other_operational');

  const [ccCode, setCcCode] = useState('');
  const [ccName, setCcName] = useState('');
  const [ccBudget, setCcBudget] = useState('');

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    await mutate.mutateAsync(() =>
      FinanceService.saveCategory({
        id: `fcat-${Date.now()}`,
        name: catName.trim(),
        kind: catKind,
        dreGroup: catKind === 'income' ? 'gross_revenue' : catDre,
        color: catKind === 'income' ? '#10b981' : '#64748b',
        active: true,
        isSystemDefault: false,
      })
    );
    setCatName('');
    showToast('Categoria financeira salva!', 'success');
  }

  async function handleCreateCostCenter(e: FormEvent) {
    e.preventDefault();
    if (!ccName.trim()) return;
    await mutate.mutateAsync(() =>
      FinanceService.saveCostCenter({
        id: `cc-${Date.now()}`,
        code: ccCode.trim() || `CC-${costCenters.length + 1}`,
        name: ccName.trim(),
        description: 'Centro de custo personalizado',
        monthlyBudgetCents: toCents(Number(ccBudget.replace(',', '.'))),
        active: true,
      })
    );
    setCcCode('');
    setCcName('');
    setCcBudget('');
    showToast('Centro de custo cadastrado!', 'success');
  }

  function getCostCenterTotals(ccId: string) {
    let incomeCents = 0;
    let expenseCents = 0;
    for (const tx of manualTxs) {
      if (tx.status === 'cancelado') continue;
      if (tx.costCenterSplits && tx.costCenterSplits.length > 0) {
        const split = tx.costCenterSplits.find((s) => s.costCenterId === ccId);
        if (split) {
          if (tx.type === 'income') incomeCents += split.amountCents;
          else if (tx.type === 'expense') expenseCents += split.amountCents;
        }
      } else if (tx.costCenterId === ccId) {
        if (tx.type === 'income') incomeCents += tx.netAmountCents;
        else if (tx.type === 'expense') expenseCents += tx.netAmountCents;
      }
    }
    for (const ap of payables) {
      if (ap.status !== 'Cancelada' && ap.costCenterId === ccId) {
        expenseCents += ap.originalAmountCents;
      }
    }
    return { incomeCents, expenseCents, netCents: incomeCents - expenseCents };
  }

  async function handleRunRecurring(ruleId: string) {
    try {
      await mutate.mutateAsync(() =>
        FinanceService.runRecurringRuleSimulation(ruleId, 'Admin Financeiro (Demo)')
      );
      showToast('Lançamento recorrente gerado para o próximo vencimento!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Recorrência já gerada.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      {mode === 'categories' ? (
        <>
          <form
            onSubmit={handleCreateCategory}
            className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <FolderTree size={17} className="text-brand-800" />
              Categorias Financeiras Personalizáveis
            </h3>
            <p className="text-xs text-stone-500">
              Categorias vinculadas a lançamentos nunca são excluídas para preservar o histórico financeiro; utilize Ativar/Desativar quando necessário.
            </p>
            <div className="flex flex-wrap gap-3 text-xs">
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Nome da categoria *"
                className="h-10 px-3 rounded-xl border border-stone-200 flex-1 min-w-[200px]"
                required
              />
              <select
                value={catKind}
                onChange={(e) => setCatKind(e.target.value as FinancialCategoryKind)}
                className="h-10 px-3 rounded-xl border border-stone-200 font-bold"
              >
                <option value="expense">Despesa</option>
                <option value="income">Receita</option>
              </select>
              {catKind === 'expense' && (
                <select
                  value={catDre}
                  onChange={(e) => setCatDre(e.target.value as DreGroupKey)}
                  className="h-10 px-3 rounded-xl border border-stone-200"
                >
                  <option value="cogs">Custo de Mercadorias (CMV)</option>
                  <option value="commercial_expense">Despesa Comercial / Mkt</option>
                  <option value="admin_expense">Despesa Administrativa</option>
                  <option value="logistics_expense">Despesa Logística</option>
                  <option value="taxes">Impostos</option>
                  <option value="other_operational">Outras Operacionais</option>
                </select>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-900 text-white font-bold cursor-pointer"
              >
                <Plus size={14} /> Cadastrar Categoria
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {(['income', 'expense'] as const).map((kind) => (
              <div
                key={kind}
                className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3"
              >
                <h4 className="text-sm font-extrabold text-stone-900">
                  {kind === 'income' ? 'Categorias de Receitas' : 'Categorias de Despesas'}
                </h4>
                <div className="space-y-2">
                  {categories
                    .filter((c) => c.kind === kind)
                    .map((cat) => (
                      <div
                        key={cat.id}
                        className="p-3 rounded-xl border border-stone-200 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            style={{ backgroundColor: cat.color }}
                            className="w-3 h-3 rounded-full"
                          />
                          <span className="font-bold text-stone-900">{cat.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            mutate.mutate(() =>
                              FinanceService.saveCategory({ ...cat, active: !cat.active })
                            )
                          }
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            cat.active
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-stone-100 text-stone-500'
                          }`}
                        >
                          {cat.active ? 'Ativa' : 'Inativa'}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <form
            onSubmit={handleCreateCostCenter}
            className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4"
          >
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Layers size={17} className="text-brand-800" />
              Centros de Custo por Setor
            </h3>
            <div className="flex flex-wrap gap-3 text-xs">
              <input
                type="text"
                value={ccCode}
                onChange={(e) => setCcCode(e.target.value)}
                placeholder="Código (ex: CC-09)"
                className="h-10 px-3 rounded-xl border border-stone-200 w-32"
              />
              <input
                type="text"
                value={ccName}
                onChange={(e) => setCcName(e.target.value)}
                placeholder="Nome do setor *"
                className="h-10 px-3 rounded-xl border border-stone-200 flex-1 min-w-[200px]"
                required
              />
              <input
                type="number"
                step="0.01"
                value={ccBudget}
                onChange={(e) => setCcBudget(e.target.value)}
                placeholder="Orçamento mensal R$"
                className="h-10 px-3 rounded-xl border border-stone-200 w-44"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-900 text-white font-bold cursor-pointer"
              >
                <Plus size={14} /> Novo Centro
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {costCenters.map((cc) => {
              const totals = getCostCenterTotals(cc.id);
              return (
                <article
                  key={cc.id}
                  className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-stone-400">
                      {cc.code}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        mutate.mutate(() =>
                          FinanceService.saveCostCenter({ ...cc, active: !cc.active })
                        )
                      }
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                        cc.active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {cc.active ? 'Ativo' : 'Inativo'}
                    </button>
                  </div>
                  <h4 className="text-sm font-extrabold text-stone-900">{cc.name}</h4>
                  <div className="text-xs space-y-1 pt-2 border-t border-stone-100">
                    <div className="flex justify-between">
                      <span className="text-stone-500">Receitas:</span>
                      <span className="font-bold text-emerald-700">
                        {formatCentsBRL(totals.incomeCents)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Despesas + Rateios:</span>
                      <span className="font-bold text-rose-700">
                        {formatCentsBRL(totals.expenseCents)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500">Orçamento/Mês:</span>
                      <span className="font-semibold text-stone-700">
                        {formatCentsBRL(cc.monthlyBudgetCents)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Recorrências Programadas (Simulação Controlada) */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
              <Repeat size={16} className="text-brand-800" />
              Lançamentos Recorrentes ({recurringRules.length})
            </h4>
            <p className="text-xs text-stone-500">
              Execução controlada com bloqueio contra geração duplicada no mesmo período (preparado para Laravel Scheduler).
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recurringRules.map((rule) => (
            <div
              key={rule.id}
              className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between gap-3 text-xs"
            >
              <div>
                <p className="font-bold text-stone-900">{rule.description}</p>
                <p className="text-stone-500 mt-0.5">
                  {formatCentsBRL(rule.amountCents)} • Próx. vencimento: {rule.nextDueDate} ({rule.frequency})
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRunRecurring(rule.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-900 text-white font-bold shrink-0 cursor-pointer"
              >
                <Play size={12} /> Simular Competência
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
