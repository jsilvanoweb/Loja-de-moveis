import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { Category } from '../../types';
import { CategoryCard } from './CategoryCard';

interface CategoriesSectionProps {
  categories: Category[];
}

export function CategoriesSection({ categories }: CategoriesSectionProps) {
  const homeCategories = categories.filter((cat) => cat.featuredOnHome);

  return (
    <section className="max-w-7xl mx-auto px-4">
      {/* Cabeçalho da seção */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 mb-5 sm:mb-6">
        <h2 className="text-lg sm:text-2xl font-extrabold text-stone-900">
          Nossas Categorias
        </h2>
        <div className="h-px bg-stone-200 flex-1 hidden sm:block" />
        <Link
          to="/categorias"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-900 hover:text-brand-700 transition-colors shrink-0"
        >
          <span>Ver todas as categorias</span>
          <ArrowRight size={15} />
        </Link>
      </div>

      {/* Grade 6 colunas na Home */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {homeCategories.slice(0, 6).map((category) => (
          <CategoryCard key={category.id} category={category} />
        ))}
      </div>
    </section>
  );
}
