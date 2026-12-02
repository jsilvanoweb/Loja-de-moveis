import { Link } from 'react-router-dom';
import { ArrowRight, Flame, ShoppingCart, Sparkles } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import {
  useCampaignsQuery,
  useFlashSalesQuery,
} from '../../hooks/usePromotions';
import { useProductsQuery } from '../../hooks/useStoreQueries';
import { DiscountService } from '../../services/discountService';
import { formatCentsBRL } from '../../services/installmentCalculator';
import { FlashSaleCountdown } from './FlashSaleCountdown';
import { PromotionBadge } from './PromotionBadge';

export function HomePromotionsStrip() {
  const { addItem } = useCart();
  const { data: campaigns = [] } = useCampaignsQuery();
  const { data: flashSales = [] } = useFlashSalesQuery();
  const { data: products = [] } = useProductsQuery();

  const activeCampaign = campaigns.find(
    (c) => c.status === 'active' && c.featuredOnHome
  );
  const activeFlashSales = flashSales.filter(
    (fs) =>
      fs.status === 'active' &&
      fs.featuredOnHome &&
      fs.allocatedStock - fs.soldCount > 0
  );

  if (!activeCampaign && activeFlashSales.length === 0) {
    return null;
  }

  return (
    <section className="max-w-7xl mx-auto px-4 space-y-6">
      {activeCampaign && (
        <div className="rounded-3xl bg-brand-950 text-white p-6 sm:p-8 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-white/10">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/20 text-gold-400 text-[11px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Campanha Ativa • Demonstração
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {activeCampaign.commercialTitle}
            </h2>
            <p className="text-xs sm:text-sm text-white/80">
              {activeCampaign.subtitle}
            </p>
          </div>
          <Link
            to={activeCampaign.targetLink || '/ofertas'}
            className="h-11 px-6 rounded-full bg-gold-500 hover:bg-gold-400 text-brand-950 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            <span>{activeCampaign.ctaText || 'Ver Ofertas'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {activeFlashSales.length > 0 && (
        <div className="bg-white rounded-3xl border border-amber-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Flame className="w-4 h-4 fill-amber-500" />
              </span>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-brand-950">
                  Ofertas Relâmpago
                </h3>
                <p className="text-xs text-stone-500">
                  Preços especiais com estoque reservado e encerramento no prazo
                  real configurado.
                </p>
              </div>
            </div>
            <Link
              to="/ofertas"
              className="text-xs font-bold text-brand-900 hover:underline inline-flex items-center gap-1"
            >
              Ver todas as ofertas
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeFlashSales.map((fs) => {
              const prod = products.find((p) => p.id === fs.productId);
              if (!prod) return null;
              const offer = DiscountService.getEffectiveProductOffer(prod);
              if (offer.isSoldOut) return null;

              return (
                <div
                  key={fs.id}
                  className="p-4 rounded-2xl bg-cream-50 border border-stone-200/80 flex flex-col sm:flex-row items-center gap-4"
                >
                  <img
                    src={prod.image}
                    alt={prod.name}
                    className="w-full sm:w-28 h-24 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <PromotionBadge
                        label={`${fs.badgeLabel} -${offer.discountPercent}%`}
                        isFlashSale
                      />
                      <FlashSaleCountdown
                        endDateTime={fs.endDateTime}
                        compact
                      />
                    </div>
                    <Link
                      to={`/produto/${prod.slug}`}
                      className="block font-extrabold text-brand-950 hover:underline truncate text-sm"
                    >
                      {prod.name}
                    </Link>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs text-stone-400 line-through">
                        {formatCentsBRL(offer.originalPriceCents)}
                      </span>
                      <span className="text-lg font-extrabold text-brand-900">
                        {formatCentsBRL(offer.effectivePriceCents)}
                      </span>
                      <span className="text-[11px] text-amber-800 font-semibold">
                        ({offer.remainingPromoStock} un. na oferta)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addItem(prod, 1)}
                    className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Comprar
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
