import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCategoriesQuery } from '../../hooks/useStoreQueries';
import { CategoryIcon } from '../../components/common/CategoryIcon';

export function CategoriesPage() {
  const { data: categories = [] } = useCategoriesQuery();

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12">
      <div className="mb-8">
        <nav className="text-xs text-stone-500 mb-2 flex items-center gap-1.5">
          <Link to="/" className="hover:text-brand-900">
            Home
          </Link>
          <span>/</span>
          <span className="text-stone-800 font-medium">Categorias</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-900">
          Todas as Categorias
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Explore cada ambiente da casa com móveis selecionados pela MeuLar Móveis.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((category) => {
          const activeSubs = (category.subcategoryItems ?? []).filter((s) => s.active);
          return (
            <div
              key={category.id}
              className="group bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <Link
                to={`/produtos?categoria=${category.slug}`}
                className="aspect-[16/10] bg-cream-100 overflow-hidden flex items-center justify-center"
              >
                {category.image ? (
                  <img
                    src={category.image}
                    alt={category.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-brand-50 text-brand-900 flex items-center justify-center">
                    <CategoryIcon name={category.iconName} size={44} />
                  </div>
                )}
              </Link>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/produtos?categoria=${category.slug}`}
                      className="text-lg font-extrabold text-stone-900 group-hover:text-brand-900"
                    >
                      {category.name}
                    </Link>
                    <span className="text-xs font-semibold text-brand-800 bg-brand-50 px-2.5 py-0.5 rounded-full">
                      {category.productCount} itens
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
                    {category.description}
                  </p>

                  {activeSubs.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeSubs.map((sub) => (
                        <Link
                          key={sub.id}
                          to={`/produtos?categoria=${category.slug}&subcategoria=${encodeURIComponent(sub.name)}`}
                          className="px-2.5 py-1 rounded-full bg-stone-50 hover:bg-brand-50 border border-stone-200 hover:border-brand-700 text-[11px] font-semibold text-stone-600 hover:text-brand-900 transition-colors"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to={`/produtos?categoria=${category.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-900"
                >
                  <span>Explorar categoria</span>
                  <ArrowRight
                    size={14}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
