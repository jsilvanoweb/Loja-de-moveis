import { useState } from 'react';
import { AlertTriangle, Calculator, CheckCircle2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { FreightCalculator } from '../../../services/freightCalculator';
import { formatCentsBRL, toCents } from '../../../services/installmentCalculator';
import { productRepository } from '../../../services/productRepository';
import type {
  AssemblyServiceConfig,
  CommercialShippingSettings,
  DeliveryRegion,
  FreeShippingCampaign,
  FreightRule,
  ShippingMethodConfig,
} from '../../../types/shipping';

interface FreightSimulatorProps {
  methods: ShippingMethodConfig[];
  regions: DeliveryRegion[];
  rules: FreightRule[];
  campaigns: FreeShippingCampaign[];
  assemblyServices: AssemblyServiceConfig[];
  settings: CommercialShippingSettings;
}

export function FreightSimulator({
  methods,
  regions,
  rules,
  campaigns,
  assemblyServices,
  settings,
}: FreightSimulatorProps) {
  const { data: products = [] } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productRepository.getAll(),
  });

  const [cep, setCep] = useState('01310-100');
  const [productId, setProductId] = useState(() => products[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [weightOverride, setWeightOverride] = useState('');
  const [heightOverride, setHeightOverride] = useState('');
  const [widthOverride, setWidthOverride] = useState('');
  const [depthOverride, setDepthOverride] = useState('');
  const [orderValueOverride, setOrderValueOverride] = useState('');

  const selectedProduct =
    products.find((p) => p.id === productId) ?? products[0];

  const quote = selectedProduct
    ? FreightCalculator.calculateQuote({
        cep,
        items: [
          {
            product: selectedProduct,
            quantity,
            weightKgOverride: weightOverride
              ? Number(weightOverride)
              : undefined,
            dimensionsCmOverride:
              heightOverride && widthOverride && depthOverride
                ? {
                    height: Number(heightOverride),
                    width: Number(widthOverride),
                    depth: Number(depthOverride),
                  }
                : undefined,
          },
        ],
        subtotalCents: orderValueOverride
          ? toCents(Number(orderValueOverride))
          : toCents(selectedProduct.price) * quantity,
        methods,
        regions,
        rules,
        campaigns,
        assemblyServices,
        settings,
      })
    : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 text-xs">
      <div className="xl:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3.5 shadow-xs">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-gold-600" />
          <div>
            <h3 className="text-sm font-extrabold text-brand-950">
              Simulador Administrativo de Frete
            </h3>
            <p className="text-[11px] text-stone-500">
              Teste modalidades, limites e campanhas antes de publicar no
              checkout.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              CEP de destino
            </label>
            <input
              value={cep}
              onChange={(e) => setCep(e.target.value)}
              placeholder="01310-100"
              className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Quantidade
            </label>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) =>
                setQuantity(Math.max(1, Number(e.target.value) || 1))
              }
              className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Produto de referência
          </label>
          <select
            value={selectedProduct?.id ?? ''}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white font-semibold"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.weightKg || 25} kg)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Peso unit. (kg, opcional)
            </label>
            <input
              type="number"
              value={weightOverride}
              onChange={(e) => setWeightOverride(e.target.value)}
              placeholder={String(selectedProduct?.weightKg || 25)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Valor da compra (R$, opc.)
            </label>
            <input
              type="number"
              value={orderValueOverride}
              onChange={(e) => setOrderValueOverride(e.target.value)}
              placeholder={
                selectedProduct
                  ? String(selectedProduct.price * quantity)
                  : ''
              }
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              Alt. (cm)
            </label>
            <input
              type="number"
              value={heightOverride}
              onChange={(e) => setHeightOverride(e.target.value)}
              placeholder={String(selectedProduct?.heightCm || 85)}
              className="w-full h-9 px-2 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              Larg. (cm)
            </label>
            <input
              type="number"
              value={widthOverride}
              onChange={(e) => setWidthOverride(e.target.value)}
              placeholder={String(selectedProduct?.widthCm || 120)}
              className="w-full h-9 px-2 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-stone-600 mb-1">
              Prof. (cm)
            </label>
            <input
              type="number"
              value={depthOverride}
              onChange={(e) => setDepthOverride(e.target.value)}
              placeholder={String(selectedProduct?.depthCm || 75)}
              className="w-full h-9 px-2 rounded-xl border border-stone-200"
            />
          </div>
        </div>
      </div>

      {/* Resultado */}
      <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
        {quote && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <div>
                <h4 className="text-sm font-extrabold text-brand-950">
                  Região Identificada:{' '}
                  {quote.matchedRegion?.name ?? 'Sem regra específica'}
                </h4>
                <p className="text-[11px] text-stone-500">
                  Peso total: <strong>{quote.totalWeightKg} kg</strong> •
                  Cubagem: <strong>{quote.totalVolumeM3} m³</strong> •
                  Resultado exclusivamente demonstrativo
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[11px]">
                Simulação Demo
              </span>
            </div>

            <div className="space-y-2">
              <p className="font-bold text-brand-950">
                Modalidades Disponíveis ({quote.options.length})
              </p>
              {quote.options.map((opt) => (
                <div
                  key={opt.methodId}
                  className="p-3 rounded-xl bg-cream-50 border border-stone-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-brand-950 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      {opt.methodName}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Regra: {opt.appliedRuleName} • Prazo: {opt.minDays} a{' '}
                      {opt.maxDays} dias úteis
                    </p>
                  </div>
                  <strong className="text-sm text-brand-950">
                    {opt.isFreeShipping
                      ? 'Grátis'
                      : formatCentsBRL(opt.priceCents)}
                  </strong>
                </div>
              ))}
            </div>

            {quote.restrictions.length > 0 && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
                <p className="font-bold text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Restrições Encontradas (Modalidades ocultadas automaticamente)
                </p>
                {quote.restrictions.map((r) => (
                  <p key={r} className="text-[11px] text-rose-700">
                    • {r}
                  </p>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
