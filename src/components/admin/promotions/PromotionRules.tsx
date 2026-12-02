import { useState } from 'react';
import { Percent, Plus, Power, Save, ShieldCheck } from 'lucide-react';
import { toCents } from '../../../services/installmentCalculator';
import type {
  AccumulationSettings,
  ProgressiveDiscountRule,
} from '../../../types/promotion';

interface PromotionRulesProps {
  settings: AccumulationSettings;
  progressiveRules: ProgressiveDiscountRule[];
  onSaveSettings: (patch: Partial<AccumulationSettings>) => void;
  onSaveProgressiveRule: (
    rule: Omit<ProgressiveDiscountRule, 'id'> & { id?: string }
  ) => void;
}

export function PromotionRules({
  settings,
  progressiveRules,
  onSaveSettings,
  onSaveProgressiveRule,
}: PromotionRulesProps) {
  const [draft, setDraft] = useState<AccumulationSettings>(settings);
  const [newRuleOpen, setNewRuleOpen] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [ruleMode, setRuleMode] = useState<'quantity' | 'order_value'>(
    'order_value'
  );
  const [tier1Threshold, setTier1Threshold] = useState('1000');
  const [tier1Pct, setTier1Pct] = useState('5');
  const [tier2Threshold, setTier2Threshold] = useState('2000');
  const [tier2Pct, setTier2Pct] = useState('10');

  const handleAddProgressive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) return;
    const t1 =
      ruleMode === 'order_value'
        ? toCents(Number(tier1Threshold) || 1000)
        : Math.max(1, Number(tier1Threshold) || 2);
    const t2 =
      ruleMode === 'order_value'
        ? toCents(Number(tier2Threshold) || 2000)
        : Math.max(1, Number(tier2Threshold) || 3);

    onSaveProgressiveRule({
      name: ruleName.trim(),
      mode: ruleMode,
      tiers: [
        {
          id: `t-${Date.now()}-1`,
          minThreshold: t1,
          discountPercent: Number(tier1Pct) || 5,
          label:
            ruleMode === 'order_value'
              ? `Acima R$ ${tier1Threshold}: ${tier1Pct}% OFF`
              : `${tier1Threshold}+ un.: ${tier1Pct}% OFF`,
        },
        {
          id: `t-${Date.now()}-2`,
          minThreshold: t2,
          discountPercent: Number(tier2Pct) || 10,
          label:
            ruleMode === 'order_value'
              ? `Acima R$ ${tier2Threshold}: ${tier2Pct}% OFF`
              : `${tier2Threshold}+ un.: ${tier2Pct}% OFF`,
        },
      ],
      allowMultipleTiers: false,
      allowAccumulation: true,
      productIds: [],
      categorySlugs: [],
      startDateTime: '2026-01-01T00:00',
      endDateTime: '2027-12-31T23:59',
      active: true,
    });
    setRuleName('');
    setNewRuleOpen(false);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 text-xs">
      {/* Regras de Acumulação */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-brand-900" />
          <div>
            <h3 className="text-sm font-extrabold text-brand-950">
              Regras de Acumulação & Fuso Horário
            </h3>
            <p className="text-stone-500">
              Controle quais descontos podem ser combinados no carrinho e
              checkout.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="flex items-center gap-2 font-semibold text-brand-950">
            <input
              type="checkbox"
              checked={draft.allowPromoPriceWithCoupon}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  allowPromoPriceWithCoupon: e.target.checked,
                })
              }
            />
            Permitir usar cupom de desconto sobre produtos já em promoção
          </label>
          <label className="flex items-center gap-2 font-semibold text-brand-950">
            <input
              type="checkbox"
              checked={draft.allowCouponWithPixDiscount}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  allowCouponWithPixDiscount: e.target.checked,
                })
              }
            />
            Permitir acumular cupom com desconto à vista no Pix
          </label>
          <label className="flex items-center gap-2 font-semibold text-brand-950">
            <input
              type="checkbox"
              checked={draft.allowProgressiveWithCoupon}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  allowProgressiveWithCoupon: e.target.checked,
                })
              }
            />
            Permitir acumular desconto progressivo com cupom de desconto
          </label>
          <label className="flex items-center gap-2 font-semibold text-brand-950">
            <input
              type="checkbox"
              checked={draft.allowFreeShippingWithCoupon}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  allowFreeShippingWithCoupon: e.target.checked,
                })
              }
            />
            Permitir campanha de frete grátis junto com cupom promocional
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={() => onSaveSettings(draft)}
            className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            Salvar regras de acumulação
          </button>
        </div>
      </div>

      {/* Descontos Progressivos */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <Percent className="w-4 h-4 text-amber-700" />
              Descontos Progressivos
            </h3>
            <p className="text-stone-500">
              Faixas por quantidade ou valor (barra automática no carrinho).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewRuleOpen((v) => !v)}
            className="h-9 px-3 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Faixa
          </button>
        </div>

        {newRuleOpen && (
          <form
            onSubmit={handleAddProgressive}
            className="p-3.5 rounded-xl bg-cream-50 border border-stone-200 space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Nome da regra *"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-stone-200 bg-white"
              />
              <select
                value={ruleMode}
                onChange={(e) =>
                  setRuleMode(e.target.value as 'quantity' | 'order_value')
                }
                className="h-9 px-2 rounded-lg border border-stone-200 bg-white"
              >
                <option value="order_value">Por valor da compra (R$)</option>
                <option value="quantity">Por quantidade de itens</option>
              </select>
              <input
                placeholder="Faixa 1 mínimo"
                value={tier1Threshold}
                onChange={(e) => setTier1Threshold(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-stone-200 bg-white"
              />
              <input
                placeholder="Faixa 1 % OFF"
                value={tier1Pct}
                onChange={(e) => setTier1Pct(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-stone-200 bg-white"
              />
              <input
                placeholder="Faixa 2 mínimo"
                value={tier2Threshold}
                onChange={(e) => setTier2Threshold(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-stone-200 bg-white"
              />
              <input
                placeholder="Faixa 2 % OFF"
                value={tier2Pct}
                onChange={(e) => setTier2Pct(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-stone-200 bg-white"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-brand-900 text-white font-bold"
            >
              Criar desconto progressivo
            </button>
          </form>
        )}

        <div className="divide-y divide-stone-100">
          {progressiveRules.map((pr) => (
            <div
              key={pr.id}
              className="py-3 flex items-center justify-between gap-2"
            >
              <div>
                <p className="font-bold text-brand-950">{pr.name}</p>
                <p className="text-stone-500">
                  {pr.tiers.map((t) => t.label).join(' • ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSaveProgressiveRule({ ...pr, active: !pr.active })
                }
                className={`p-1.5 rounded-lg border ${
                  pr.active
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-stone-50 border-stone-200 text-stone-400'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
