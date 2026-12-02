import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  MessageCircle,
  PackageSearch,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { DeliveryTimeline } from '../../components/shipping/DeliveryTimeline';
import { DELIVERY_STATUS_STYLES } from '../../data/shippingConfig';
import {
  TrackingService,
  type PublicTrackingResult,
} from '../../services/trackingService';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export function TrackingPage() {
  const { code = '' } = useParams();
  const [query, setQuery] = useState(code || '#ML-2048');
  const [result, setResult] = useState<PublicTrackingResult | null>(() =>
    TrackingService.lookup(code || '#ML-2048')
  );
  const [searched, setSearched] = useState(Boolean(code));

  useEffect(() => {
    if (code) {
      setQuery(code);
      setResult(TrackingService.lookup(code));
      setSearched(true);
    }
  }, [code]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setResult(TrackingService.lookup(query));
    setSearched(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-900 text-white flex items-center justify-center">
              <PackageSearch className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950">
                Rastreamento de Entregas
              </h1>
              <p className="text-xs sm:text-sm text-stone-500">
                Consulte o andamento logístico pelo nº do pedido ou código de
                rastreio demonstrativo.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
            Consulta Demonstrativa
          </span>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex.: #ML-2048, ENT-DEMO-2047 ou ML-TRK-2047-DEMO"
            className="flex-1 h-11 px-4 rounded-xl border border-stone-200 text-sm text-brand-950 bg-cream-50/40"
          />
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-sm font-bold cursor-pointer"
          >
            Rastrear Pedido
          </button>
        </form>

        <div className="flex flex-wrap gap-2 text-xs text-stone-500">
          <span>Exemplos demonstrativos:</span>
          {['#ML-2048', '#ML-2047', '#ML-2046', '#ML-2045'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuery(sample);
                setResult(TrackingService.lookup(sample));
                setSearched(true);
              }}
              className="px-2.5 py-0.5 rounded-full bg-cream-100 hover:bg-cream-200 text-brand-900 font-bold cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      {searched && !result && (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
          Nenhum registro encontrado para <strong>{query}</strong>. Confira o
          número do pedido ou utilize um dos códigos demonstrativos acima.
        </div>
      )}

      {result && (
        <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-extrabold text-brand-950">
                  Pedido {result.orderNumber}
                </h2>
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-bold border ${
                    DELIVERY_STATUS_STYLES[result.status]
                  }`}
                >
                  {result.status}
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-1">
                Código logístico: <strong>{result.deliveryCode}</strong> •
                Rastreio: <strong>{result.trackingCode}</strong>
              </p>
            </div>

            <a
              href={buildWhatsAppUrl(
                result.supportWhatsapp,
                `Olá! Gostaria de suporte sobre a entrega do pedido ${result.orderNumber} (${result.trackingCode}).`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              Suporte Logístico WhatsApp
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-cream-50 border border-stone-200/80">
              <span className="text-stone-400 block">Modalidade / Envio</span>
              <strong className="text-brand-950 mt-0.5 block">
                {result.methodName}
              </strong>
              <span className="text-stone-600">{result.carrierOrFleet}</span>
            </div>
            <div className="p-4 rounded-2xl bg-cream-50 border border-stone-200/80">
              <span className="text-stone-400 block">Previsão / Agenda</span>
              <strong className="text-brand-950 mt-0.5 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-brand-900" />
                {new Date(`${result.estimatedDate}T12:00:00`).toLocaleDateString(
                  'pt-BR'
                )}
              </strong>
            </div>
            <div className="p-4 rounded-2xl bg-cream-50 border border-stone-200/80">
              <span className="text-stone-400 block">Destino mascarado</span>
              <strong className="text-brand-950 mt-0.5 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-brand-900" />
                {result.destinationRegion}
              </strong>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-brand-950">
              Linha do Tempo da Entrega
            </h3>
            <DeliveryTimeline events={result.timeline} />
          </div>

          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <span>{result.securityNote}</span>
          </div>

          <div className="flex justify-end">
            <Link
              to="/minha-conta/pedidos"
              className="text-xs font-bold text-brand-900 hover:underline"
            >
              Ir para Meus Pedidos →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
