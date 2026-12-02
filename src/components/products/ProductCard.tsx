import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../contexts/CartContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { useStoreRuntimeSettings } from '../../hooks/useSettings';
import { DiscountService } from '../../services/discountService';
import { formatCentsBRL } from '../../services/installmentCalculator';
import { RatingStars } from '../common/RatingStars';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { settings } = useStoreRuntimeSettings();

  const showPrices =
    settings.storeOperation.showPrices && settings.products.showPrices;
  const allowFavorites = settings.storeOperation.allowFavorites;
  const showReviews =
    settings.storeOperation.enableReviews && settings.products.showReviews;
  const allowPurchases = settings.storeOperation.allowPurchases;

  const favorited = isFavorite(product.id);
  const offer = DiscountService.getEffectiveProductOffer(product);

  return (
    <article className="group bg-white rounded-2xl border border-stone-200/80 p-3 shadow-xs hover:shadow-lg transition-all flex flex-col">
      {/* Imagem limpa + Favorito */}
      <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-cream-100">
        <Link to={`/produto/${product.slug}`} className="block w-full h-full">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {allowFavorites && (
          <button
            type="button"
            onClick={() => toggleFavorite(product.id, product.name)}
            aria-label={
              favorited
                ? `Remover ${product.name} dos favoritos`
                : `Favoritar ${product.name}`
            }
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
          >
            <Heart
              size={16}
              className={
                favorited
                  ? 'fill-red-500 text-red-500'
                  : 'text-stone-600 hover:text-brand-900'
              }
            />
          </button>
        )}
      </div>

      {/* Informações do Produto */}
      <div className="flex-1 flex flex-col pt-3 px-0.5">
        <Link
          to={`/produto/${product.slug}`}
          className="text-[15px] font-bold text-stone-900 hover:text-brand-900 transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        {showReviews && (
          <div className="mt-1.5">
            <RatingStars
              rating={product.rating}
              reviewCount={product.reviewCount}
              size={13}
            />
          </div>
        )}

        {showPrices ? (
          <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
            <span className="text-lg font-extrabold text-brand-900">
              {formatCentsBRL(offer.effectivePriceCents)}
            </span>
            {offer.originalPriceCents > offer.effectivePriceCents && (
              <span className="text-xs text-stone-400 line-through font-medium">
                {formatCentsBRL(offer.originalPriceCents)}
              </span>
            )}
          </div>
        ) : (
          <p className="mt-2.5 text-xs font-semibold text-stone-500">
            Consulte valores pelo atendimento
          </p>
        )}

        <button
          type="button"
          disabled={offer.isSoldOut || !allowPurchases}
          onClick={() => addItem(product, 1)}
          className="mt-3.5 w-full inline-flex items-center justify-center gap-2 bg-brand-900 hover:bg-brand-800 disabled:bg-stone-300 active:scale-[0.99] text-white py-2.5 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer"
        >
          <ShoppingCart size={15} />
          <span>
            {offer.isSoldOut
              ? 'Produto Esgotado'
              : !allowPurchases
                ? 'Compras Temporariamente Pausadas'
                : 'Adicionar ao Carrinho'}
          </span>
        </button>
      </div>
    </article>
  );
}
