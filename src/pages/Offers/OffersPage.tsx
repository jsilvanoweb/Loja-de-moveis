import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, ShoppingCart, Sparkles, Tag } from 'lucide-react';
import { FlashSaleCountdown } from '../../components/promotions/FlashSaleCountdown';
import { PromotionBadge } from '../../components/promotions/PromotionBadge';
import { ProductCard } from '../../components/products/ProductCard';
import { useCart } from '../../contexts/CartContext';
import {
  useCampaignsQuery,
  useCategoryPromotionsQuery,
  useFlashSalesQuery,
} from '../../hooks/usePromotions';
import {
  useCategoriesQuery,
  useProductsQuery,
} from '../../hooks/useStoreQueries';
import { DiscountService } from '../../services/discountService';
import { formatCentsBRL } from '../../services/installmentCalculator';

type SortOption = 'discount-desc' | 'price-asc' | 'price-desc';
type PriceBand = 'all' | 'up-to-1000' | '1000-2000' | 'above-2000';

export function OffersPage() {
  const { addItem } = useCart();
  const { data: products = [] } = useProductsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: campaigns = [] } = useCampaignsQuery();
  const { data: flashSales = [] } = useFlashSalesQuery();
  const { data: categoryPromos = [] } = useCategoryPromotionsQuery();

  const [selectedCategory, setSelectedCategory] = useState('todas');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [sortBy, setSortBy] = useState<SortOption>('discount-desc');

  const activeCampaigns = campaigns.filter((c) => c.status === 'active');
  const activeFlashSales = flashSales.filter(
    (f) => f.status === 'active' && f.allocatedStock - f.soldCount > 0
  );
  const activeCategoryPromos = categoryPromos.filter(
    (c) => c.status === 'active'
  );

  const promotionalItems = useMemo(() => {
    const list = products
      .map((product) => ({
        product,
        offer: DiscountService.getEffectiveProductOffer(product),
      }))
      .filter(({ offer }) => offer.discountPercent > 0);

    const filtered = list.filter(({ product, offer }) => {
      if (
        selectedCategory !== 'todas' &&
        product.categorySlug !== selectedCategory
      ) {
        return false;
      }
      const priceReais = offer.effectivePriceCents / 100;
      if (priceBand === 'up-to-1000' && priceReais > 1000) return false;
      if (
        priceBand === '1000-2000' &&
        (priceReais < 1000 || priceReais > 2000)
      ) {
        return false;
      }
      if (priceBand === 'above-2000' && priceReais <= 2000) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'price-asc') {
        return a.offer.effectivePriceCents - b.offer.effectivePriceCents;
      }
      if (sortBy === 'price-desc') {
        return b.offer.effectivePriceCents - a.offer.effectivePriceCents;
      }
      return b.offer.discountPercent - a.offer.discountPercent;
    });

    return filtered;
  }, [products, selectedCategory, priceBand, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12 space-y-10">
      {/* Cabeçalho da Página de Ofertas */}
      <div className="rounded-3xl bg-brand-950 text-white p-7 sm:p-10 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/20 text-gold-400 text-xs font-extrabold uppercase tracking-wider">
            <Tag className="w-3.5 h-3.5" />
            Vitrine Oficial de Ofertas & Campanhas
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Ofertas Especiais MeuLar
          </h1>
          <p className="text-xs sm:text-sm text-white/80">
            Confira campanhas sazonais ativas, descontos por categoria e ofertas
            relâmpago com contagem regressiva real configurada no painel.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {activeCategoryPromos.map((cp) => (
            <span
              key={cp.id}
              className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 font-bold"
            >
              {cp.name}
            </span>
          ))}
        </div>
      </div>

      {/* Campanhas Ativas */}
      {activeCampaigns.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-brand-950 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-gold-600" />
            Campanhas Ativas
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeCampaigns.map((camp) => (
              <div
                key={camp.id}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs flex flex-col sm:flex-row"
              >
                <img
                  src={camp.bannerImage}
                  alt={camp.name}
                  className="w-full sm:w-44 h-44 sm:h-auto object-cover shrink-0"
                />
                <div className="p-5 flex flex-col justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                      Até {camp.discountPercent}% OFF • Válida até{' '}
                      {new Date(camp.endDateTime).toLocaleDateString('pt-BR')}
                    </span>
                    <h3 className="text-lg font-extrabold text-brand-950 mt-1">
                      {camp.commercialTitle}
                    </h3>
                    <p className="text-xs text-stone-600 mt-1">
                      {camp.subtitle}
                    </p>
                  </div>
                  <Link
                    to="/produtos?ofertas=true"
                    className="text-xs font-extrabold text-brand-900 hover:underline"
                  >
                    Ver participantes →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ofertas Relâmpago */}
      {activeFlashSales.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-brand-950 flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-600" />
            Ofertas Relâmpago
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeFlashSales.map((fs) => {
              const prod = products.find((p) => p.id === fs.productId);
              if (!prod) return null;
              const offer = DiscountService.getEffectiveProductOffer(prod);
              if (offer.isSoldOut) return null;

              return (
                <div
                  key={fs.id}
                  className="bg-white rounded-2xl border border-amber-200 p-4 flex flex-col sm:flex-row items-center gap-4 shadow-xs"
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
                      <FlashSaleCountdown endDateTime={fs.endDateTime} />
                    </div>
                    <Link
                      to={`/produto/${prod.slug}`}
                      className="block font-extrabold text-brand-950 hover:underline truncate"
                    >
                      {prod.name}
                    </Link>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs text-stone-400 line-through">
                        {formatCentsBRL(offer.originalPriceCents)}
                      </span>
                      <span className="text-xl font-extrabold text-brand-900">
                        {formatCentsBRL(offer.effectivePriceCents)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => addItem(prod, 1)}
                    className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Adicionar
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filtros + Grade de Produtos em Oferta */}
      <section className="space-y-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-extrabold text-brand-950">
            Produtos em Promoção ({promotionalItems.length})
          </p>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 px-3 rounded-xl border border-stone-200 bg-white font-semibold"
            >
              <option value="todas">Todas categorias</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={priceBand}
              onChange={(e) => setPriceBand(e.target.value as PriceBand)}
              className="h-9 px-3 rounded-xl border border-stone-200 bg-white font-semibold"
            >
              <option value="all">Todas faixas de preço</option>
              <option value="up-to-1000">Até R$ 1.000</option>
              <option value="1000-2000">R$ 1.000 a R$ 2.000</option>
              <option value="above-2000">Acima de R$ 2.000</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-9 px-3 rounded-xl border border-stone-200 bg-white font-semibold"
            >
              <option value="discount-desc">Maior desconto</option>
              <option value="price-asc">Menor preço</option>
              <option value="price-desc">Maior preço</option>
            </select>
          </div>
        </div>

        {promotionalItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-sm text-stone-500">
            Nenhum produto promocional disponível para os filtros selecionados.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {promotionalItems.map(({ product }) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
