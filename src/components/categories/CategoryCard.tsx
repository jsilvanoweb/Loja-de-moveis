import { Link } from 'react-router-dom';
import type { Category } from '../../types';
import { CategoryIcon } from '../common/CategoryIcon';

interface CategoryCardProps {
  category: Category;
}

export function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link
      to={`/produtos?categoria=${category.slug}`}
      className="group bg-white rounded-2xl border border-stone-200/80 p-2.5 shadow-xs hover:shadow-md hover:border-brand-700/40 transition-all flex flex-col"
    >
      <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-cream-100 flex items-center justify-center">
        {category.image ? (
          <img
            src={category.image}
            alt={category.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full bg-brand-50 text-brand-900 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
            <CategoryIcon name={category.iconName} size={36} />
          </div>
        )}
      </div>
      <div className="pt-2.5 pb-1 text-center">
        <h3 className="text-sm font-bold text-stone-800 group-hover:text-brand-900 transition-colors">
          {category.name}
        </h3>
      </div>
    </Link>
  );
}
