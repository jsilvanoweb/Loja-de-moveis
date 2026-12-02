import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  ShoppingCart,
  ShieldCheck,
  Truck,
  ArrowLeft,
  Minus,
  Plus,
} from 'lucide-react';
import { useProductQuery, useProductsQuery } from '../../hooks/useStoreQueries';
import {
  usePaymentMethodsQuery,
  usePaymentSettingsQuery,
} from '../../hooks/usePayments';
import { useCart } from '../../contexts/CartContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import {
  InstallmentCalculator,
  formatCentsBRL,
  fromCents,
} from '../../services/installmentCalculator';
import { DiscountService } from '../../services/discountService';
import { WhatsAppService } from '../../services/whatsappService';
import { formatCurrencyBRL } from '../../utils/formatters';
import { RatingStars } from '../../components/common/RatingStars';
import { ProductCard } from '../../components/products/ProductCard';
import { ProductShippingEstimator } from '../../components/shipping/ProductShippingEstimator';
import { FlashSaleCountdown } from '../../components/promotions/FlashSaleCountdown';
import { PromotionBadge } from '../../components/promotions/PromotionBadge';

export function ProductDetailsPage() {
  const { slug = '' } = useParams();
  const { data: product, isLoading } = useProductQuery(slug);
  const { data: allProducts = [] } = useProductsQuery();
  const { data: paymentMethods = [] } = usePaymentMethodsQuery();
  const { data: paymentSettings } = usePaymentSettingsQuery();
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [selectedVariationId, setSelectedVariationId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-stone-500">
        Carregando detalhes do móvel...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-stone-900">Produto não encontrado</h1>
        <p className="text-stone-500 mt-2">
          O item solicitado pode ter sido atualizado ou removido do catálogo.
        </p>
        <Link
          to="/produtos"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-900 text-white text-sm font-semibold"
        >
          <ArrowLeft size={16} />
          <span>Voltar ao catálogo</span>
        </Link>
      </div>
    );
  }

  const selectedVariation =
    product.variations.find((v) => v.id === selectedVariationId) ?? null;
  const displayedImage =
    activeImage || selectedVariation?.image || product.image;
  const displayedPrice = selectedVariation?.price ?? product.price;
  const displayedSku = selectedVariation?.sku ?? product.sku;
  const availableStock = selectedVariation
    ? selectedVariation.stock
    : product.stockQuantity;
  const isAvailable = product.status !== 'out_of_stock' && availableStock > 0;
  const favorited = isFavorite(product.id);
  const related = allProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-10 space-y-12">
      {/* Breadcrumb */}
      <nav className="text-xs text-stone-500 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-brand-900">
          Home
        </Link>
        <span>/</span>
        <Link to={`/produtos?categoria=${product.categorySlug}`} className="hover:text-brand-900">
          {product.categoryName}
        </Link>
        <span>/</span>
        <span className="text-stone-900 font-medium">{product.name}</span>
      </nav>

      {/* Grid Principal do Produto */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white rounded-3xl p-5 sm:p-8 border border-stone-200/80 shadow-xs">
        {/* Galeria */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-cream-100">
            <img
              src={displayedImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.discountPercent > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-brand-900 text-gold-400 text-xs font-bold">
                -{product.discountPercent}% OFF
              </span>
            )}
          </div>

          {product.gallery.length > 1 && (
            <div className="flex items-center gap-3">
              {product.gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`w-20 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    displayedImage === imgUrl
                      ? 'border-brand-900'
                      : 'border-stone-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Informações de Compra */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-700">
                {product.categoryName} • SKU {displayedSku}
              </span>
              {product.isLaunch && (
                <span className="px-2 py-0.5 rounded-full bg-brand-100 text-brand-900 text-[10px] font-bold">
                  Lançamento
                </span>
              )}
              {product.status === 'out_of_stock' && (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                  Esgotado
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1.5">
              {product.name}
            </h1>
            <div className="mt-2.5">
              <RatingStars rating={product.rating} reviewCount={product.reviewCount} size={15} />
            </div>

            <p className="mt-4 text-sm text-stone-600 leading-relaxed">
              {product.description}
            </p>

            {product.variations.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-bold text-stone-700 mb-2">
                  Opções disponíveis:
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variations.map((v) => {
                    const isSelected = selectedVariation?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariationId(isSelected ? null : v.id);
                          setActiveImage(null);
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-brand-900 text-white border-brand-900'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-brand-700'
                        }`}
                      >
                        {v.type}: {v.name} ({v.stock > 0 ? `${v.stock} disp.` : 'Esgotado'})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Preço e Condições Dinâmicas */}
            <div className="mt-6 p-4 rounded-2xl bg-cream-50 border border-cream-200 space-y-2">
              {(() => {
                const prodOffer = DiscountService.getEffectiveProductOffer(product);
                const effDisplayedPrice =
                  selectedVariation?.price ?? fromCents(prodOffer.effectivePriceCents);
                const effOriginalPrice =
                  prodOffer.originalPriceCents / 100 > effDisplayedPrice
                    ? prodOffer.originalPriceCents / 100
                    : product.originalPrice;

                const summary = paymentSettings
                  ? InstallmentCalculator.getCatalogSummary(
                      effDisplayedPrice,
                      paymentMethods,
                      paymentSettings
                    )
                  : null;

                return (
                  <>
                    {(prodOffer.discountPercent > 0 || prodOffer.isFlashSale) &&
                      !selectedVariation && (
                        <div className="flex flex-wrap items-center gap-2 pb-1">
                          <PromotionBadge
                            label={
                              prodOffer.badgeLabel || `-${prodOffer.discountPercent}% OFF`
                            }
                            isFlashSale={prodOffer.isFlashSale}
                          />
                          {prodOffer.isFlashSale && prodOffer.endDateTime && (
                            <FlashSaleCountdown
                              endDateTime={prodOffer.endDateTime}
                              compact
                            />
                          )}
                        </div>
                      )}
                    {effOriginalPrice > effDisplayedPrice && (
                      <p className="text-xs text-stone-400 line-through">
                        De {formatCurrencyBRL(effOriginalPrice)}
                      </p>
                    )}
                    <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
                      <span className="text-3xl font-extrabold text-brand-900">
                        {summary && summary.showPixDiscount
                          ? formatCentsBRL(summary.cashPriceCents)
                          : formatCurrencyBRL(effDisplayedPrice)}
                      </span>
                      {summary && summary.showPixDiscount && (
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          à vista no Pix (-{summary.cashDiscountPercent}% OFF)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-600">
                      Valor normal:{' '}
                      <strong>{formatCurrencyBRL(effDisplayedPrice)}</strong>
                      {summary && summary.showInstallments
                        ? ` ou em até ${summary.bestInstallmentsCount}x de ${formatCentsBRL(
                            summary.bestInstallmentValueCents
                          )} ${
                            summary.bestInstallmentHasInterest
                              ? 'c/ juros'
                              : 'sem juros'
                          }`
                        : ''}
                    </p>
                    <p className="text-[11px] text-stone-400">
                      Condições demonstrativas sincronizadas com Pagamentos e
                      Promoções.
                    </p>
                  </>
                );
              })()}
            </div>

            {/* Quantidade + Botões */}
            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-stone-200 rounded-xl bg-stone-50">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Diminuir quantidade"
                    className="p-3 text-stone-700 hover:text-brand-900 cursor-pointer"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="px-4 text-sm font-bold text-stone-900">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Aumentar quantidade"
                    className="p-3 text-stone-700 hover:text-brand-900 cursor-pointer"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => addItem(product, quantity)}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-brand-900 hover:bg-brand-800 disabled:bg-stone-300 text-white py-3.5 px-6 rounded-xl font-bold text-sm shadow-md transition-colors cursor-pointer"
                >
                  <ShoppingCart size={18} />
                  <span>
                    {isAvailable ? 'Adicionar ao Carrinho' : 'Produto Esgotado'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleFavorite(product.id, product.name)}
                  aria-label="Salvar nos favoritos"
                  className="p-3.5 rounded-xl border border-stone-200 hover:border-brand-700 bg-white transition-colors cursor-pointer"
                >
                  <Heart
                    size={20}
                    className={favorited ? 'fill-red-500 text-red-500' : 'text-stone-600'}
                  />
                </button>
              </div>

              <a
                href={WhatsAppService.buildProductWhatsAppUrl({
                  product,
                  effectivePriceText: formatCurrencyBRL(
                    selectedVariation?.price ??
                      fromCents(
                        DiscountService.getEffectiveProductOffer(product)
                          .effectivePriceCents
                      )
                  ),
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl border border-[#25d366]/40 bg-[#25d366]/10 hover:bg-[#25d366]/20 text-emerald-950 font-bold text-xs sm:text-sm transition-colors"
              >
                <MessageCircle size={17} className="text-[#16a34a]" />
                <span>Consultar pelo WhatsApp</span>
              </a>

              <ProductShippingEstimator
                product={product}
                quantity={quantity}
                unitPriceReais={displayedPrice}
              />
            </div>
          </div>

          {/* Especificações técnicas */}
          <div className="border-t border-stone-200 pt-5 space-y-2.5 text-xs text-stone-600">
            <div className="flex justify-between">
              <span className="font-semibold text-stone-800">Dimensões:</span>
              <span>{product.dimensions}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-stone-800">Material:</span>
              <span>{product.material}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-stone-800">Cor / Acabamento:</span>
              <span>{product.color}</span>
            </div>
            <div className="flex items-center gap-4 pt-2 text-brand-900 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Truck size={15} /> Entrega para todo o Brasil
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} /> Garantia de {product.warranty}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Produtos Relacionados */}
      <section>
        <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 mb-5">
          Você também pode gostar
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
