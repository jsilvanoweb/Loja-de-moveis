import { useState } from 'react';
import { MapPin, Truck, Wrench, AlertCircle } from 'lucide-react';
import {
  useAssemblyServicesQuery,
  useDeliveryRegionsQuery,
  useFreeShippingCampaignsQuery,
  useFreightRulesQuery,
  useShippingMethodsQuery,
  useShippingSettingsQuery,
} from '../../hooks/useShipping';
import { FreightCalculator } from '../../services/freightCalculator';
import { formatCentsBRL, toCents } from '../../services/installmentCalculator';
import type { Product } from '../../types';
import type { FreightQuoteResult } from '../../types/shipping';

interface ProductShippingEstimatorProps {
  product: Product;
  quantity: number;
  unitPriceReais: number;
}

export function ProductShippingEstimator({
  product,
  quantity,
  unitPriceReais,
}: ProductShippingEstimatorProps) {
  const { data: methods = [] } = useShippingMethodsQuery();
  const { data: regions = [] } = useDeliveryRegionsQuery();
  const { data: rules = [] } = useFreightRulesQuery();
  const { data: campaigns = [] } = useFreeShippingCampaignsQuery();
  const { data: assemblyServices = [] } = useAssemblyServicesQuery();
  const { data: settings } = useShippingSettingsQuery();

  const [cep, setCep] = useState('01310-100');
  const [quote, setQuote] = useState<FreightQuoteResult | null>(null);

  const handleCalculate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = FreightCalculator.calculateQuote({
      cep,
      items: [{ product, quantity }],
      subtotalCents: toCents(unitPriceReais) * Math.max(1, quantity),
      methods,
      regions,
      rules,
      campaigns,
      assemblyServices,
      settings,
    });
    setQuote(res);
  };

  return (
    <div className="p-4 rounded-2xl bg-cream-50 border border-stone-200 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-brand-950 inline-flex items-center gap-1.5">
          <Truck className="w-4 h-4 text-brand-900" />
          Calcular frete e prazo demonstrativo ({quantity} un.)
        </span>
        <span className="text-[10px] text-stone-400">Estimativa Demo</span>
      </div>

      <form onSubmit={handleCalculate} className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={cep}
            onChange={(e) => setCep(e.target.value)}
            placeholder="Digite seu CEP (ex: 01310-100)"
            className="w-full h-9 pl-8 pr-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-brand-950"
          />
        </div>
        <button
          type="submit"
          className="h-9 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 text-white font-bold text-xs cursor-pointer shrink-0"
        >
          Calcular Frete
        </button>
      </form>

      {quote && (
        <div className="space-y-2.5 pt-1">
          {quote.matchedRegion && (
            <p className="text-[11px] text-stone-500">
              Região identificada: <strong>{quote.matchedRegion.name}</strong> •
              Peso total: <strong>{quote.totalWeightKg} kg</strong>
            </p>
          )}

          {quote.options.length === 0 ? (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Nenhuma modalidade compatível com o peso/dimensões ou CEP
                informado.
              </span>
            </div>
          ) : (
            <div className="space-y-1.5">
              {quote.options.map((opt) => (
                <div
                  key={opt.methodId}
                  className="p-2.5 rounded-xl bg-white border border-stone-200/80 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-brand-950">{opt.methodName}</p>
                    <p className="text-[11px] text-stone-500">
                      Prazo estimado: {opt.minDays} a {opt.maxDays} dias úteis
                    </p>
                  </div>
                  <span
                    className={`font-extrabold ${
                      opt.isFreeShipping
                        ? 'text-emerald-700'
                        : 'text-brand-900'
                    }`}
                  >
                    {opt.isFreeShipping
                      ? 'Grátis'
                      : formatCentsBRL(opt.priceCents)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {quote.eligibleAssemblyServices.length > 0 && (
            <div className="p-2.5 rounded-xl bg-brand-50/70 border border-brand-200 text-[11px] text-brand-950 flex items-start gap-2">
              <Wrench className="w-3.5 h-3.5 shrink-0 mt-0.5 text-brand-900" />
              <span>
                <strong>Montagem disponível na região:</strong>{' '}
                {quote.eligibleAssemblyServices
                  .map((a) => `${a.name} (${formatCentsBRL(a.priceCents)})`)
                  .join(' • ')}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
