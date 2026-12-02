import { useState } from 'react';
import { Gift, Plus, Power, Sliders, Trash2, X } from 'lucide-react';
import {
  formatCentsBRL,
  fromCents,
  toCents,
} from '../../../services/installmentCalculator';
import type {
  FreeShippingCampaign,
  FreightRule,
  FreightRuleType,
} from '../../../types/shipping';

interface FreightRulesProps {
  rules: FreightRule[];
  campaigns: FreeShippingCampaign[];
  onSaveRule: (rule: Omit<FreightRule, 'id'> & { id?: string }) => void;
  onDeleteRule: (id: string) => void;
  onSaveCampaign: (
    c: Omit<FreeShippingCampaign, 'id'> & { id?: string }
  ) => void;
}

export function FreightRules({
  rules,
  campaigns,
  onSaveRule,
  onDeleteRule,
  onSaveCampaign,
}: FreightRulesProps) {
  const [ruleOpen, setRuleOpen] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [ruleType, setRuleType] = useState<FreightRuleType>('weight_range');
  const [extraReais, setExtraReais] = useState('35');
  const [minWeight, setMinWeight] = useState(80);
  const [desc, setDesc] = useState('');

  const [campOpen, setCampOpen] = useState(false);
  const [campName, setCampName] = useState('');
  const [campMinReais, setCampMinReais] = useState('2499');
  const [campStart, setCampStart] = useState('2026-01-01');
  const [campEnd, setCampEnd] = useState('2026-12-31');

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Regras de Frete */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs text-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-brand-900" />
              Regras Configuráveis de Cálculo de Frete
            </h3>
            <p className="text-stone-500">
              Adicionais por peso, volume, faixa de valor ou frete fixo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRuleOpen((v) => !v)}
            className="h-9 px-3 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Regra
          </button>
        </div>

        {ruleOpen && (
          <div className="p-4 rounded-xl bg-cream-50 border border-stone-200 space-y-2.5">
            <div className="flex justify-between">
              <strong>Nova Regra de Frete</strong>
              <button type="button" onClick={() => setRuleOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              placeholder="Nome da regra *"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={ruleType}
                onChange={(e) => setRuleType(e.target.value as FreightRuleType)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              >
                <option value="weight_range">Por faixa de peso</option>
                <option value="volume">Por cubagem (m³)</option>
                <option value="fixed">Frete fixo</option>
                <option value="free_above">Frete grátis por valor</option>
                <option value="free_pickup">Retirada gratuita</option>
              </select>
              <input
                type="number"
                step="0.01"
                placeholder="Adicional / Base (R$)"
                value={extraReais}
                onChange={(e) => setExtraReais(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              />
            </div>
            <input
              type="number"
              placeholder="Peso mínimo (kg)"
              value={minWeight}
              onChange={(e) => setMinWeight(Number(e.target.value) || 0)}
              className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <input
              placeholder="Descrição"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!ruleName.trim()) return;
                onSaveRule({
                  name: ruleName.trim(),
                  type: ruleType,
                  active: true,
                  priority: 40,
                  minWeightKg: ruleType === 'weight_range' ? minWeight : undefined,
                  baseFeeCents:
                    ruleType === 'fixed'
                      ? toCents(Number(extraReais) || 0)
                      : 0,
                  extraFeeCents:
                    ruleType !== 'fixed'
                      ? toCents(Number(extraReais) || 0)
                      : 0,
                  methodIds: [],
                  description: desc.trim() || 'Regra configurada no painel.',
                });
                setRuleName('');
                setRuleOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-brand-900 text-white font-bold"
            >
              Salvar regra
            </button>
          </div>
        )}

        <div className="divide-y divide-stone-100">
          {rules.map((r) => (
            <div key={r.id} className="py-3 flex items-center justify-between gap-2">
              <div>
                <p className="font-bold text-brand-950">{r.name}</p>
                <p className="text-stone-500">{r.description}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onSaveRule({ ...r, active: !r.active })}
                  className={`p-1.5 rounded-lg border ${
                    r.active
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-stone-50 border-stone-200 text-stone-400'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRule(r.id)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Campanhas de Frete Grátis */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs text-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <Gift className="w-4 h-4 text-emerald-700" />
              Campanhas de Frete Grátis (Com Barra no Carrinho)
            </h3>
            <p className="text-stone-500">
              Valor mínimo, vigência e regiões participantes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCampOpen((v) => !v)}
            className="h-9 px-3 rounded-xl bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Campanha
          </button>
        </div>

        {campOpen && (
          <div className="p-4 rounded-xl bg-cream-50 border border-stone-200 space-y-2.5">
            <input
              placeholder="Nome da campanha *"
              value={campName}
              onChange={(e) => setCampName(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="0.01"
                placeholder="Valor mínimo (R$)"
                value={campMinReais}
                onChange={(e) => setCampMinReais(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              />
              <input
                type="date"
                value={campStart}
                onChange={(e) => setCampStart(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              />
              <input
                type="date"
                value={campEnd}
                onChange={(e) => setCampEnd(e.target.value)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!campName.trim()) return;
                onSaveCampaign({
                  name: campName.trim(),
                  active: true,
                  minOrderCents: toCents(Number(campMinReais) || 0),
                  productIds: [],
                  categorySlugs: [],
                  regionIds: [],
                  methodIds: [],
                  startDate: campStart,
                  endDate: campEnd,
                });
                setCampName('');
                setCampOpen(false);
              }}
              className="h-9 px-4 rounded-lg bg-emerald-700 text-white font-bold"
            >
              Salvar campanha
            </button>
          </div>
        )}

        <div className="divide-y divide-stone-100">
          {campaigns.map((c) => (
            <div key={c.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-brand-950">{c.name}</p>
                <p className="text-stone-500">
                  Mínimo: <strong>{formatCentsBRL(c.minOrderCents)}</strong> •{' '}
                  Vigência: {c.startDate} até {c.endDate}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="10"
                  aria-label="Editar mínimo da campanha"
                  value={fromCents(c.minOrderCents)}
                  onChange={(e) =>
                    onSaveCampaign({
                      ...c,
                      minOrderCents: toCents(Number(e.target.value) || 0),
                    })
                  }
                  className="w-24 h-8 px-2 rounded-lg border border-stone-200 text-right font-bold"
                />
                <button
                  type="button"
                  onClick={() => onSaveCampaign({ ...c, active: !c.active })}
                  className={`p-1.5 rounded-lg border ${
                    c.active
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-stone-50 border-stone-200 text-stone-400'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
