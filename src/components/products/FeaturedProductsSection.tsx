import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import type { Product } from '../../types';
import { ProductCard } from './ProductCard';

interface FeaturedProductsSectionProps {
  products: Product[];
  title?: string;
  icon?: ReactNode;
  viewAllHref?: string;
  viewAllLabel?: string;
}

export function FeaturedProductsSection({
  products,
  title = 'Produtos em Destaque',
  icon,
  viewAllHref,
  viewAllLabel = 'Ver todos',
}: FeaturedProductsSectionProps) {
  const [startIndex, setStartIndex] = useState(0);
  const visibleCount = 4;

  if (products.length === 0) return null;

  const canNavigate = products.length > visibleCount;

  function handlePrev() {
    setStartIndex((prev) => (prev - 1 + products.length) % products.length);
  }

  function handleNext() {
    setStartIndex((prev) => (prev + 1) % products.length);
  }

  const displayedProducts = Array.from({
    length: Math.min(visibleCount, products.length),
  }).map((_, offset) => products[(startIndex + offset) % products.length]);

  return (
    <section className="max-w-7xl mx-auto px-4">
      {/* Cabeçalho da seção */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            {icon ?? <Flame size={17} className="fill-amber-500 text-amber-500" />}
          </span>
          <h2 className="text-lg sm:text-2xl font-extrabold text-stone-900">
            {title}
          </h2>
        </div>

        <div className="h-px bg-stone-200 flex-1 hidden sm:block" />

        <div className="flex items-center gap-2 ml-auto shrink-0">
          {viewAllHref && (
            <Link
              to={viewAllHref}
              className="text-xs font-semibold text-brand-900 hover:text-brand-700 mr-1"
            >
              {viewAllLabel}
            </Link>
          )}

          {canNavigate && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                aria-label={`Itens anteriores em ${title}`}
                className="w-8 h-8 rounded-full border border-stone-200 bg-white hover:bg-brand-50 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label={`Próximos itens em ${title}`}
                className="w-8 h-8 rounded-full border border-stone-200 bg-white hover:bg-brand-50 text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Grade 4 colunas */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {displayedProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
