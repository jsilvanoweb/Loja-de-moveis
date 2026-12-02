import { useState } from 'react';
import { AlertTriangle, Calculator, Check, Package } from 'lucide-react';
import { useProfitabilityQuery } from '../../../hooks/useFinance';
import { FinanceService } from '../../../services/financeService';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { productRepository } from '../../../services/productRepository';
import { useToast } from '../../../contexts/ToastContext';
import type { FinanceDateRange } from '../../../types/finance';
import { FinancePeriodBar } from './FinancePeriodBar';

interface ProfitabilityAnalysisProps {
  range: FinanceDateRange;
  onChangeRange: (next: FinanceDateRange) => void;
}

export function ProfitabilityAnalysis({
  range,
  onChangeRange,
}: ProfitabilityAnalysisProps) {
  const { showToast } = useToast();
  const { data: rows = [] } = useProfitabilityQuery(range);
  const valuation = FinanceService.getInventoryValuationSummary();
  const catalogProducts = productRepository.getAll();

  // Simulador de Precificação (estimativas gerenciais)
  const [selectedProdId, setSelectedProdId] = useState(catalogProducts[0]?.id ?? '');
  const [costReais, setCostReais] = useState('1290');
  const [extraCostReais, setExtraCostReais] = useState('35');
  const [packagingReais, setPackagingReais] = useState('25');
  const [paymentFeePct, setPaymentFeePct] = useState('3.99');
  const [commissionPct, setCommissionPct] = useState('2.5');
  const [taxPct, setTaxPct] = useState('6.0');
  const [subsidizedFreightReais, setSubsidizedFreightReais] = useState('0');
  const [plannedDiscountPct, setPlannedDiscountPct] = useState('5');
  const [desiredMarginPct, setDesiredMarginPct] = useState('25');

  const unitCostCents = toCents(Number(costReais.replace(',', '.')));
  const extraCents = toCents(Number(extraCostReais.replace(',', '.')));
  const packCents = toCents(Number(packagingReais.replace(',', '.')));
  const freightCents = toCents(Number(subsidizedFreightReais.replace(',', '.')));
  const fixedCostCents = unitCostCents + extraCents + packCents + freightCents;

  const variablePct =
    (Number(paymentFeePct) || 0) +
    (Number(commissionPct) || 0) +
    (Number(taxPct) || 0);
  const discountRate = (Number(plannedDiscountPct) || 0) / 100;
  const targetMarginRate = (Number(desiredMarginPct) || 0) / 100;

  const netDivisorMin = Math.max(0.05, 1 - variablePct / 100);
  const minNetPriceCents = Math.round(fixedCostCents / netDivisorMin);

  const netDivisorTarget = Math.max(0.05, 1 - variablePct / 100 - targetMarginRate);
  const suggestedNetPriceCents = Math.round(fixedCostCents / netDivisorTarget);
  const suggestedGrossPriceCents =
    discountRate < 0.95
      ? Math.round(suggestedNetPriceCents / (1 - discountRate))
      : suggestedNetPriceCents;

  const simulatedVarCostCents = Math.round((suggestedNetPriceCents * variablePct) / 100);
  const simulatedUnitProfitCents =
    suggestedNetPriceCents - fixedCostCents - simulatedVarCostCents;
  const simulatedMarginPct =
    suggestedNetPriceCents > 0
      ? ((simulatedUnitProfitCents / suggestedNetPriceCents) * 100).toFixed(1)
      : '0.0';
  const simulatedMarkupPct =
    unitCostCents > 0
      ? (((suggestedNetPriceCents - unitCostCents) / unitCostCents) * 100).toFixed(1)
      : '0.0';

  function handleLoadProductCost(prodId: string) {
    setSelectedProdId(prodId);
    const prod = catalogProducts.find((p) => p.id === prodId);
    if (prod) {
      setCostReais(String(prod.costPrice));
    }
  }

  function handleApplySuggestedPrice() {
    const prod = catalogProducts.find((p) => p.id === selectedProdId);
    if (!prod) return;
    productRepository.update(prod.id, {
      ...prod,
      salePrice: Number((suggestedGrossPriceCents / 100).toFixed(2)),
    });
    showToast(
      `Preço de venda de "${prod.name}" atualizado mediante confirmação para ${formatCentsBRL(suggestedGrossPriceCents)}.`,
      'success'
    );
  }

  return (
    <div className="space-y-6">
      <FinancePeriodBar range={range} onChange={onChangeRange} />

      {/* Valoração do Estoque */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Custo Total em Estoque',
            value: formatCentsBRL(valuation.totalCostCents),
            note: `${valuation.productsCount} SKUs ativos`,
          },
          {
            label: 'Potencial de Venda do Estoque',
            value: formatCentsBRL(valuation.totalRetailCents),
            note: 'A preço vigente no catálogo',
          },
          {
            label: 'Lucro Bruto Potencial',
            value: formatCentsBRL(valuation.potentialGrossProfitCents),
            note: 'Antes de taxas e descontos',
          },
          {
            label: 'Entradas de Compra (Histórico)',
            value: formatCentsBRL(valuation.totalEntriesCostCents),
            note: 'Movimentações de estoque',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs"
          >
            <div className="flex items-center justify-between text-xs font-bold text-stone-500">
              <span>{card.label}</span>
              <Package size={15} className="text-brand-800" />
            </div>
            <p className="text-lg font-extrabold text-stone-900 mt-1">{card.value}</p>
            <p className="text-[11px] text-stone-400 mt-0.5">{card.note}</p>
          </div>
        ))}
      </div>

      {/* Tabela de Rentabilidade por Produto (Margem vs Markup) */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-stone-900">
              Rentabilidade por Produto — Margem Bruta vs. Markup
            </h3>
            <p className="text-xs text-stone-500">
              Margem = (Lucro Bruto ÷ Receita Líquida) × 100 • Markup = ((Preço - Custo) ÷ Custo) × 100
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-bold">
              <tr>
                <th className="px-4 py-3">Produto</th>
                <th className="px-4 py-3">Qtd</th>
                <th className="px-4 py-3">Receita Líq.</th>
                <th className="px-4 py-3">CMV Hist.</th>
                <th className="px-4 py-3">Taxas + Logística</th>
                <th className="px-4 py-3">Lucro Bruto</th>
                <th className="px-4 py-3">Margem %</th>
                <th className="px-4 py-3">Markup %</th>
                <th className="px-4 py-3">Alerta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((r) => (
                <tr key={r.productId}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">{r.name}</p>
                    <p className="text-[10px] font-mono text-stone-400">
                      {r.sku} • {r.categoryName}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-bold">{r.unitsSold}</td>
                  <td className="px-4 py-3">{formatCentsBRL(r.revenueCents)}</td>
                  <td className="px-4 py-3 text-stone-600">{formatCentsBRL(r.cogsCents)}</td>
                  <td className="px-4 py-3 text-rose-600">
                    -{formatCentsBRL(r.feesCents + r.shippingAllocatedCents)}
                  </td>
                  <td className="px-4 py-3 font-extrabold text-emerald-700">
                    {formatCentsBRL(r.grossProfitCents)}
                  </td>
                  <td className="px-4 py-3 font-extrabold text-brand-900">
                    {r.grossMarginPercent.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 font-bold text-stone-700">
                    {r.markupPercent.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3">
                    {r.belowCost ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-bold">
                        <AlertTriangle size={11} /> Abaixo do custo
                      </span>
                    ) : r.lowMargin ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                        <AlertTriangle size={11} /> Margem baixa
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        Saudável
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Simulador de Precificação */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Calculator size={17} className="text-brand-800" />
              Simulador Gerencial de Precificação
            </h3>
            <p className="text-xs text-stone-500">
              Estimativa gerencial completa: nenhum preço do catálogo é alterado automaticamente sem sua confirmação explícita.
            </p>
          </div>
          <select
            value={selectedProdId}
            onChange={(e) => handleLoadProductCost(e.target.value)}
            className="h-9 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
          >
            {catalogProducts.map((p) => (
              <option key={p.id} value={p.id}>
                Carregar custo: {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Custo Aquisição (R$)</label>
            <input
              type="number"
              step="0.01"
              value={costReais}
              onChange={(e) => setCostReais(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Custos Adicionais (R$)</label>
            <input
              type="number"
              step="0.01"
              value={extraCostReais}
              onChange={(e) => setExtraCostReais(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Embalagem (R$)</label>
            <input
              type="number"
              step="0.01"
              value={packagingReais}
              onChange={(e) => setPackagingReais(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Frete Subsidiado (R$)</label>
            <input
              type="number"
              step="0.01"
              value={subsidizedFreightReais}
              onChange={(e) => setSubsidizedFreightReais(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Taxa Pagamento (%)</label>
            <input
              type="number"
              step="0.01"
              value={paymentFeePct}
              onChange={(e) => setPaymentFeePct(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Comissão (%)</label>
            <input
              type="number"
              step="0.01"
              value={commissionPct}
              onChange={(e) => setCommissionPct(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Impostos Est. (%)</label>
            <input
              type="number"
              step="0.01"
              value={taxPct}
              onChange={(e) => setTaxPct(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Desconto Previsto (%)</label>
            <input
              type="number"
              step="0.1"
              value={plannedDiscountPct}
              onChange={(e) => setPlannedDiscountPct(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Margem Desejada (%)</label>
            <input
              type="number"
              step="0.1"
              value={desiredMarginPct}
              onChange={(e) => setDesiredMarginPct(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 bg-stone-50 p-4 rounded-2xl border border-stone-200 text-xs">
          <div>
            <p className="text-stone-500 font-bold">Custo Total Base</p>
            <p className="text-base font-extrabold text-stone-900 mt-0.5">
              {formatCentsBRL(fixedCostCents)}
            </p>
          </div>
          <div>
            <p className="text-stone-500 font-bold">Preço Mínimo (Zero)</p>
            <p className="text-base font-extrabold text-amber-700 mt-0.5">
              {formatCentsBRL(minNetPriceCents)}
            </p>
          </div>
          <div>
            <p className="text-stone-500 font-bold">Sugerido (c/ Desconto)</p>
            <p className="text-base font-extrabold text-brand-900 mt-0.5">
              {formatCentsBRL(suggestedGrossPriceCents)}
            </p>
          </div>
          <div>
            <p className="text-stone-500 font-bold">Margem Estimada</p>
            <p className="text-base font-extrabold text-emerald-700 mt-0.5">
              {simulatedMarginPct}%
            </p>
          </div>
          <div>
            <p className="text-stone-500 font-bold">Markup Estimado</p>
            <p className="text-base font-extrabold text-stone-900 mt-0.5">
              {simulatedMarkupPct}%
            </p>
          </div>
          <div>
            <p className="text-stone-500 font-bold">Lucro / Unidade</p>
            <p className="text-base font-extrabold text-emerald-700 mt-0.5">
              {formatCentsBRL(simulatedUnitProfitCents)}
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleApplySuggestedPrice}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Check size={14} /> Aplicar Preço Sugerido ao Produto Selecionado
          </button>
        </div>
      </div>
    </div>
  );
}
