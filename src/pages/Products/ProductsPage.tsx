import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useCategoriesQuery, useProductsQuery } from '../../hooks/useStoreQueries';
import { useFavorites } from '../../contexts/FavoritesContext';
import { ProductCard } from '../../components/products/ProductCard';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('categoria') || 'todas';
  const subcategoryParam = searchParams.get('subcategoria') || '';
  const searchParam = searchParams.get('busca') || '';
  const offersOnly = searchParams.get('ofertas') === 'true';
  const favoritesOnly = searchParams.get('favoritos') === 'true';

  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const { data: categories = [] } = useCategoriesQuery();
  const { data: products = [] } = useProductsQuery({
    category: categoryParam,
    subcategory: subcategoryParam,
    search: searchParam,
    offersOnly,
  });
  const { isFavorite } = useFavorites();

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (favoritesOnly) {
      list = list.filter((p) => isFavorite(p.id));
    }

    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }

    return list;
  }, [products, favoritesOnly, isFavorite, sortBy]);

  function selectCategory(slug: string) {
    const next = new URLSearchParams(searchParams);
    next.delete('subcategoria');
    if (slug === 'todas') {
      next.delete('categoria');
    } else {
      next.set('categoria', slug);
    }
    setSearchParams(next);
  }

  function selectSubcategory(subName: string) {
    const next = new URLSearchParams(searchParams);
    if (!subName) {
      next.delete('subcategoria');
    } else {
      next.set('subcategoria', subName);
    }
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams({});
  }

  const activeCategory = categories.find((c) => c.slug === categoryParam);
  const activeCategoryName = activeCategory?.name || 'Todos os Móveis';
  const activeSubcategories = (activeCategory?.subcategoryItems ?? []).filter(
    (s) => s.active
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-10">
      {/* Breadcrumb e título */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <nav className="text-xs text-stone-500 mb-2 flex items-center gap-1.5">
            <Link to="/" className="hover:text-brand-900">
              Home
            </Link>
            <span>/</span>
            <span className="text-stone-800 font-medium">
              {favoritesOnly
                ? 'Meus Favoritos'
                : offersOnly
                  ? 'Ofertas Especiais'
                  : activeCategoryName}
            </span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-900">
            {favoritesOnly
              ? 'Meus Favoritos'
              : offersOnly
                ? 'Ofertas MeuLar Móveis'
                : subcategoryParam
                  ? `${activeCategoryName} — ${subcategoryParam}`
                  : activeCategoryName}
          </h1>
          {searchParam && (
            <p className="text-sm text-stone-600 mt-1">
              Resultados para: <strong className="text-stone-900">"{searchParam}"</strong>
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <SlidersHorizontal size={15} />
            <span>Ordenar:</span>
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Ordenar produtos"
            className="bg-white border border-stone-200 rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-stone-800 focus:outline-none focus:border-brand-700"
          >
            <option value="featured">Destaques</option>
            <option value="price-asc">Menor Preço</option>
            <option value="price-desc">Maior Preço</option>
            <option value="rating">Melhor Avaliação</option>
          </select>
        </div>
      </div>

      {/* Filtros por categoria */}
      <div className="flex flex-wrap items-center gap-2 py-5">
        <button
          type="button"
          onClick={() => selectCategory('todas')}
          className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            categoryParam === 'todas' && !offersOnly && !favoritesOnly
              ? 'bg-brand-900 text-white'
              : 'bg-white border border-stone-200 text-stone-700 hover:border-brand-700'
          }`}
        >
          Todos
        </button>

        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => selectCategory(cat.slug)}
            className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              categoryParam === cat.slug
                ? 'bg-brand-900 text-white'
                : 'bg-white border border-stone-200 text-stone-700 hover:border-brand-700'
            }`}
          >
            {cat.name}
          </button>
        ))}

        {(categoryParam !== 'todas' ||
          subcategoryParam ||
          searchParam ||
          offersOnly ||
          favoritesOnly) && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
          >
            <X size={13} />
            <span>Limpar filtros</span>
          </button>
        )}
      </div>

      {/* Subcategorias da categoria selecionada */}
      {activeSubcategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pb-5">
          <span className="text-xs font-bold text-stone-500 mr-1">Subcategorias:</span>
          <button
            type="button"
            onClick={() => selectSubcategory('')}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              !subcategoryParam
                ? 'bg-brand-800 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-brand-50'
            }`}
          >
            Todas em {activeCategoryName}
          </button>
          {activeSubcategories.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => selectSubcategory(sub.name)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                subcategoryParam.toLowerCase() === sub.name.toLowerCase()
                  ? 'bg-brand-800 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-brand-50'
              }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      {/* Lista de produtos */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center max-w-lg mx-auto my-6">
          <h2 className="text-lg font-bold text-stone-900">
            Nenhum móvel encontrado
          </h2>
          <p className="text-sm text-stone-500 mt-2">
            {favoritesOnly
              ? 'Você ainda não adicionou nenhum móvel aos favoritos. Clique no coração nos cards para salvar seus preferidos.'
              : 'Tente buscar por outro termo ou explore todas as nossas categorias.'}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 px-6 py-2.5 rounded-full bg-brand-900 text-white text-sm font-semibold hover:bg-brand-800 transition-colors cursor-pointer"
          >
            Ver todos os móveis
          </button>
        </div>
      )}
    </div>
  );
}
