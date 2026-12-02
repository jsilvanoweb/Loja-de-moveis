import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  LayoutGrid,
  List,
  Package,
  Pencil,
  Plus,
  Power,
  Search,
  Sparkles,
  Star,
  Tag,
  Trash2,
} from 'lucide-react';
import type { Product, ProductStatus } from '../../../types';
import { useAdminCategoriesQuery } from '../../../hooks/useAdminCategories';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface ProductListProps {
  products: Product[];
  isLoading: boolean;
  onCreateNew: () => void;
  onView: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDuplicate: (product: Product) => void;
  onDeleteRequest: (product: Product) => void;
  onToggleStatus: (product: Product) => void;
  onToggleFlag: (
    product: Product,
    flag: 'featured' | 'isLaunch' | 'isPromotion'
  ) => void;
}

type SortOption =
  | 'newest'
  | 'name-asc'
  | 'price-asc'
  | 'price-desc'
  | 'stock-asc';

const PAGE_SIZE = 6;

const STATUS_BADGE: Record<ProductStatus, { label: string; className: string }> = {
  active: {
    label: 'Ativo',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  inactive: {
    label: 'Inativo',
    className: 'bg-stone-100 text-stone-600 border-stone-200',
  },
  out_of_stock: {
    label: 'Esgotado',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

function formatDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function ProductList({
  products,
  isLoading,
  onCreateNew,
  onView,
  onEdit,
  onDuplicate,
  onDeleteRequest,
  onToggleStatus,
  onToggleFlag,
}: ProductListProps) {
  const { data: categories = [] } = useAdminCategoriesQuery();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [currentPage, setCurrentPage] = useState(1);

  const summary = useMemo(() => {
    const active = products.filter((p) => p.status === 'active').length;
    const lowOrEmpty = products.filter(
      (p) => p.stockQuantity <= p.minStock || p.status === 'out_of_stock'
    ).length;
    const featured = products.filter((p) => p.featured).length;
    return {
      total: products.length,
      active,
      lowOrEmpty,
      featured,
    };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = products.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === 'all' || item.categorySlug === categoryFilter;
      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesCat && matchesStatus;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name, 'pt-BR');
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'stock-asc':
          return a.stockQuantity - b.stockQuantity;
        case 'newest':
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });

    return list;
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  function resetToFirstPage() {
    setCurrentPage(1);
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-950 tracking-tight">
            Produtos
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Cadastre, edite, gerencie variações e sincronize o catálogo da loja MeuLar Móveis.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Plus size={17} />
          <span>Cadastrar Produto</span>
        </button>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Total Cadastrado</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">{summary.total}</p>
          <p className="text-[11px] text-stone-400 mt-0.5">Catálogo demonstrativo</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Ativos na Loja</p>
          <p className="text-2xl font-extrabold text-brand-900 mt-1">{summary.active}</p>
          <p className="text-[11px] text-emerald-700 mt-0.5">Visíveis para clientes</p>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Estoque Baixo / Zero</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{summary.lowOrEmpty}</p>
          <p className="text-[11px] text-amber-700/80 mt-0.5">Requer atenção</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Destaques na Home</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">{summary.featured}</p>
          <p className="text-[11px] text-stone-400 mt-0.5">Exibidos no carrossel</p>
        </div>
      </div>

      {/* Filtros e Pesquisa */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-4 relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetToFirstPage();
              }}
              placeholder="Buscar por nome, código SKU ou marca..."
              aria-label="Pesquisar produtos"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-800 focus:outline-none focus:bg-white focus:border-brand-700"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                resetToFirstPage();
              }}
              aria-label="Filtrar por categoria"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700 focus:outline-none focus:border-brand-700"
            >
              <option value="all">Todas as categorias</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | ProductStatus);
                resetToFirstPage();
              }}
              aria-label="Filtrar por status"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700 focus:outline-none focus:border-brand-700"
            >
              <option value="all">Todos os status</option>
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
              <option value="out_of_stock">Esgotado</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar produtos"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700 focus:outline-none focus:border-brand-700"
            >
              <option value="newest">Mais recentes</option>
              <option value="name-asc">Nome (A–Z)</option>
              <option value="price-asc">Menor preço</option>
              <option value="price-desc">Maior preço</option>
              <option value="stock-asc">Menor estoque</option>
            </select>
          </div>

          <div className="md:col-span-1 flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Visualização em tabela"
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-brand-900 text-white border-brand-900'
                  : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <List size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Visualização em grade"
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-brand-900 text-white border-brand-900'
                  : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
              }`}
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Conteúdo: Carregando / Vazio / Tabela ou Grade */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-14 bg-stone-100 rounded-xl w-full" />
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-12 text-center">
          <Package size={36} className="text-stone-400 mx-auto mb-3" />
          <h2 className="text-base font-bold text-stone-900">
            Nenhum produto encontrado
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Ajuste os filtros de pesquisa ou cadastre um novo móvel no catálogo.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryFilter('all');
              setStatusFilter('all');
              resetToFirstPage();
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold cursor-pointer"
          >
            Limpar filtros
          </button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/80">
                  <th className="py-3.5 px-4">Produto</th>
                  <th className="py-3.5 px-3">SKU</th>
                  <th className="py-3.5 px-3">Categoria</th>
                  <th className="py-3.5 px-3">Preço Venda</th>
                  <th className="py-3.5 px-3">Promocional</th>
                  <th className="py-3.5 px-3">Estoque</th>
                  <th className="py-3.5 px-3">Selos</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Cadastro</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                {paginated.map((product) => {
                  const isLowStock = product.stockQuantity <= product.minStock;
                  const statusMeta = STATUS_BADGE[product.status];

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-stone-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-12 h-12 rounded-xl object-cover bg-stone-100 shrink-0 border border-stone-200/60"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400 shrink-0">
                              <Package size={18} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-stone-900 truncate max-w-[200px]">
                              {product.name}
                            </p>
                            <p className="text-[11px] text-stone-400 truncate max-w-[200px]">
                              {product.brand}
                              {product.variations.length > 0 &&
                                ` • ${product.variations.length} variações`}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono text-xs text-stone-600">
                        {product.sku}
                      </td>

                      <td className="py-3 px-3 text-xs text-stone-700 font-medium">
                        {product.categoryName}
                      </td>

                      <td className="py-3 px-3 text-xs font-semibold text-stone-700">
                        {formatCurrencyBRL(product.salePrice)}
                      </td>

                      <td className="py-3 px-3">
                        {product.isPromotion && product.promoPrice ? (
                          <div>
                            <span className="text-xs font-extrabold text-brand-900">
                              {formatCurrencyBRL(product.promoPrice)}
                            </span>
                            <span className="block text-[10px] font-bold text-emerald-700">
                              -{product.discountPercent}% OFF
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-stone-400">—</span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={`text-xs font-bold ${
                              product.stockQuantity <= 0
                                ? 'text-rose-600'
                                : isLowStock
                                  ? 'text-amber-700'
                                  : 'text-stone-800'
                            }`}
                          >
                            {product.stockQuantity} un.
                          </span>
                          {isLowStock && (
                            <span title={`Estoque mínimo: ${product.minStock}`}>
                              <AlertTriangle
                                size={13}
                                className={
                                  product.stockQuantity <= 0
                                    ? 'text-rose-500'
                                    : 'text-amber-500'
                                }
                              />
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Selos rápidos clicáveis */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleFlag(product, 'featured')}
                            title="Alternar Destaque na Home"
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              product.featured
                                ? 'bg-amber-50 text-amber-600 border-amber-200'
                                : 'bg-white text-stone-300 border-stone-200 hover:text-stone-500'
                            }`}
                          >
                            <Star
                              size={13}
                              className={product.featured ? 'fill-amber-500' : ''}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFlag(product, 'isLaunch')}
                            title="Alternar Lançamento"
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              product.isLaunch
                                ? 'bg-brand-50 text-brand-800 border-brand-200'
                                : 'bg-white text-stone-300 border-stone-200 hover:text-stone-500'
                            }`}
                          >
                            <Sparkles size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFlag(product, 'isPromotion')}
                            title="Alternar Promoção"
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              product.isPromotion
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-white text-stone-300 border-stone-200 hover:text-stone-500'
                            }`}
                          >
                            <Tag size={13} />
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-xs text-stone-500">
                        {formatDateBR(product.createdAt)}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onView(product)}
                            title="Visualizar detalhes"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 transition-colors cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(product)}
                            title="Editar produto"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 transition-colors cursor-pointer"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicate(product)}
                            title="Duplicar produto"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 transition-colors cursor-pointer"
                          >
                            <Copy size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleStatus(product)}
                            title={
                              product.status === 'inactive'
                                ? 'Ativar produto'
                                : 'Desativar produto'
                            }
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              product.status === 'inactive'
                                ? 'text-stone-400 hover:text-emerald-700 hover:bg-emerald-50'
                                : 'text-emerald-700 hover:text-amber-700 hover:bg-amber-50'
                            }`}
                          >
                            <Power size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(product)}
                            title="Excluir produto"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grade de Cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginated.map((product) => {
            const statusMeta = STATUS_BADGE[product.status];
            return (
              <article
                key={product.id}
                className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-20 h-20 rounded-xl object-cover bg-stone-100 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400 shrink-0">
                      <Package size={24} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-stone-400">
                        {product.sku}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-stone-900 truncate mt-1">
                      {product.name}
                    </h3>
                    <p className="text-xs text-stone-500">{product.categoryName}</p>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-sm font-extrabold text-brand-900">
                        {formatCurrencyBRL(product.price)}
                      </span>
                      {product.isPromotion && product.promoPrice && (
                        <span className="text-[11px] text-stone-400 line-through">
                          {formatCurrencyBRL(product.salePrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-xs">
                  <span className="font-semibold text-stone-600">
                    Estoque: <strong>{product.stockQuantity}</strong> un.
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onView(product)}
                      className="p-1.5 rounded-lg text-stone-500 hover:bg-brand-50 hover:text-brand-900 cursor-pointer"
                      title="Visualizar"
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      className="p-1.5 rounded-lg text-stone-500 hover:bg-brand-50 hover:text-brand-900 cursor-pointer"
                      title="Editar"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicate(product)}
                      className="p-1.5 rounded-lg text-stone-500 hover:bg-brand-50 hover:text-brand-900 cursor-pointer"
                      title="Duplicar"
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRequest(product)}
                      className="p-1.5 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      title="Excluir"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Paginação */}
      {filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200/80 px-4 py-3 text-xs text-stone-600">
          <p>
            Mostrando{' '}
            <strong className="text-stone-900">
              {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, filtered.length)}
            </strong>{' '}
            de <strong className="text-stone-900">{filtered.length}</strong> produtos
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 disabled:opacity-40 hover:bg-stone-50 cursor-pointer"
            >
              <ChevronLeft size={14} />
              <span>Anterior</span>
            </button>

            {Array.from({ length: totalPages }).map((_, idx) => {
              const page = idx + 1;
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg font-bold transition-colors cursor-pointer ${
                    safePage === page
                      ? 'bg-brand-900 text-white'
                      : 'border border-stone-200 hover:bg-stone-50 text-stone-700'
                  }`}
                >
                  {page}
                </button>
              );
            })}

            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 disabled:opacity-40 hover:bg-stone-50 cursor-pointer"
            >
              <span>Próxima</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
