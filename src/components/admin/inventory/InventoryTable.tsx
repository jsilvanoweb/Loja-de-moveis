import { Fragment, useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Package,
  Pencil,
  Search,
  Sliders,
} from 'lucide-react';
import type { Product } from '../../../types';
import type { StockMovement, StockStatusLevel } from '../../../types/inventory';
import { useAdminCategoriesQuery } from '../../../hooks/useAdminCategories';
import { getStockStatusLevel } from '../../../services/inventoryRepository';

interface InventoryTableProps {
  products: Product[];
  lastMovementByProduct: Record<string, StockMovement>;
  onOpenEntry: (product: Product, variationId?: string) => void;
  onOpenExit: (product: Product, variationId?: string) => void;
  onOpenAdjustment: (product: Product, variationId?: string) => void;
  onEditMinStock: (product: Product) => void;
}

type SortOption = 'stock-asc' | 'stock-desc' | 'name-asc' | 'last-mov';

const PAGE_SIZE = 6;

const STOCK_STATUS_META: Record<
  StockStatusLevel,
  { label: string; badgeClass: string }
> = {
  normal: {
    label: 'Normal',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  near_min: {
    label: 'Próx. do mínimo',
    badgeClass: 'bg-yellow-50 text-yellow-800 border-yellow-200',
  },
  low: {
    label: 'Estoque baixo',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  out_of_stock: {
    label: 'Esgotado',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

function formatDateTimeBR(iso?: string): string {
  if (!iso) return 'Sem registro';
  const [datePart, timePart] = iso.split('T');
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return iso;
  return timePart ? `${d}/${m}/${y} ${timePart.slice(0, 5)}` : `${d}/${m}/${y}`;
}

export function InventoryTable({
  products,
  lastMovementByProduct,
  onOpenEntry,
  onOpenExit,
  onOpenAdjustment,
  onEditMinStock,
}: InventoryTableProps) {
  const { data: categories = [] } = useAdminCategoriesQuery();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatusLevel>('all');
  const [sortBy, setSortBy] = useState<SortOption>('stock-asc');
  const [expandedProductIds, setExpandedProductIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.variations.some((v) => v.sku.toLowerCase().includes(q));
      const matchesCat =
        categoryFilter === 'all' || p.categorySlug === categoryFilter;
      const level = getStockStatusLevel(p);
      const matchesStatus = statusFilter === 'all' || level === statusFilter;
      return matchesSearch && matchesCat && matchesStatus;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'stock-desc':
          return b.stockQuantity - a.stockQuantity;
        case 'name-asc':
          return a.name.localeCompare(b.name, 'pt-BR');
        case 'last-mov': {
          const dtA = lastMovementByProduct[a.id]?.dateTime ?? '';
          const dtB = lastMovementByProduct[b.id]?.dateTime ?? '';
          return dtB.localeCompare(dtA);
        }
        case 'stock-asc':
        default:
          return a.stockQuantity - b.stockQuantity;
      }
    });

    return list;
  }, [products, search, categoryFilter, statusFilter, sortBy, lastMovementByProduct]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  function toggleExpand(productId: string) {
    setExpandedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }

  return (
    <div className="space-y-4">
      {/* Barra de filtros */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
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
                setCurrentPage(1);
              }}
              placeholder="Buscar produto ou código SKU..."
              aria-label="Pesquisar estoque"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-brand-700"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por categoria"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="all">Todas as categorias</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | StockStatusLevel);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por situação do estoque"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="all">Todas as situações</option>
              <option value="normal">Normal</option>
              <option value="near_min">Próximo do mínimo</option>
              <option value="low">Estoque baixo</option>
              <option value="out_of_stock">Esgotado</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar estoque"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="stock-asc">Menor estoque</option>
              <option value="stock-desc">Maior estoque</option>
              <option value="name-asc">Nome (A–Z)</option>
              <option value="last-mov">Última movimentação</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        {paginated.length === 0 ? (
          <div className="p-10 text-center text-xs text-stone-500">
            Nenhum item encontrado com os filtros aplicados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/80">
                  <th className="py-3.5 px-4">Produto</th>
                  <th className="py-3.5 px-3">SKU</th>
                  <th className="py-3.5 px-3">Categoria</th>
                  <th className="py-3.5 px-3">Qtd. Atual</th>
                  <th className="py-3.5 px-3">Estoque Mín.</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Última Movimentação</th>
                  <th className="py-3.5 px-4 text-right">Operações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                {paginated.map((product) => {
                  const level = getStockStatusLevel(product);
                  const meta = STOCK_STATUS_META[level];
                  const lastMov = lastMovementByProduct[product.id];
                  const hasVariations = product.variations.length > 0;
                  const isExpanded = expandedProductIds.includes(product.id);

                  return (
                    <Fragment key={product.id}>
                      <tr className="hover:bg-stone-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[230px]">
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="w-11 h-11 rounded-xl object-cover bg-stone-100 shrink-0 border border-stone-200/60"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-xl bg-stone-100 flex items-center justify-center text-stone-400 shrink-0">
                                <Package size={18} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-stone-900 truncate max-w-[200px]">
                                {product.name}
                              </p>
                              {hasVariations ? (
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(product.id)}
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-800 hover:underline cursor-pointer mt-0.5"
                                >
                                  <span>
                                    {product.variations.length} variações (ver saldos)
                                  </span>
                                  {isExpanded ? (
                                    <ChevronUp size={12} />
                                  ) : (
                                    <ChevronDown size={12} />
                                  )}
                                </button>
                              ) : (
                                <p className="text-[11px] text-stone-400">{product.brand}</p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 font-mono text-xs text-stone-600">
                          {product.sku}
                        </td>

                        <td className="py-3 px-3 text-xs text-stone-700 font-medium">
                          {product.categoryName}
                        </td>

                        <td className="py-3 px-3">
                          <span className="text-sm font-extrabold text-stone-900">
                            {product.stockQuantity} un.
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => onEditMinStock(product)}
                            title="Configurar estoque mínimo"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-brand-50 text-xs font-semibold text-stone-700 hover:text-brand-900 cursor-pointer"
                          >
                            <span>{product.minStock} un.</span>
                            <Pencil size={11} />
                          </button>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-xs text-stone-500">
                          {formatDateTimeBR(lastMov?.dateTime)}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenEntry(
                                  product,
                                  hasVariations ? product.variations[0].id : undefined
                                )
                              }
                              title="Registrar entrada"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold cursor-pointer"
                            >
                              <ArrowUpCircle size={13} />
                              <span>Entrada</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenExit(
                                  product,
                                  hasVariations ? product.variations[0].id : undefined
                                )
                              }
                              title="Registrar saída manual"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                            >
                              <ArrowDownCircle size={13} />
                              <span>Saída</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenAdjustment(
                                  product,
                                  hasVariations ? product.variations[0].id : undefined
                                )
                              }
                              title="Ajustar estoque"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold cursor-pointer"
                            >
                              <Sliders size={12} />
                              <span>Ajustar</span>
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Linha expandida de variações */}
                      {hasVariations && isExpanded && (
                        <tr className="bg-brand-50/40">
                          <td colSpan={8} className="px-6 py-3">
                            <div className="rounded-xl border border-brand-200/70 bg-white overflow-hidden">
                              <div className="px-4 py-2 bg-brand-50/60 text-[11px] font-extrabold text-brand-900 uppercase tracking-wider">
                                Controle de Estoque por Variação (Soma total ={' '}
                                {product.stockQuantity} un.)
                              </div>
                              <div className="divide-y divide-stone-100">
                                {product.variations.map((v) => (
                                  <div
                                    key={v.id}
                                    className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="flex items-center gap-3">
                                      <span className="font-bold text-stone-800">
                                        {v.type}: {v.name}
                                      </span>
                                      <span className="font-mono text-stone-400">
                                        {v.sku}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                      <span
                                        className={`font-extrabold ${
                                          v.stock <= 0
                                            ? 'text-rose-600'
                                            : 'text-brand-900'
                                        }`}
                                      >
                                        {v.stock} un.
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => onOpenEntry(product, v.id)}
                                        className="px-2 py-1 rounded-md bg-emerald-50 text-emerald-800 font-bold hover:bg-emerald-100 cursor-pointer"
                                      >
                                        + Entrada
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onOpenExit(product, v.id)}
                                        className="px-2 py-1 rounded-md bg-rose-50 text-rose-700 font-bold hover:bg-rose-100 cursor-pointer"
                                      >
                                        - Saída
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onOpenAdjustment(product, v.id)}
                                        className="px-2 py-1 rounded-md bg-stone-100 text-stone-700 font-bold hover:bg-stone-200 cursor-pointer"
                                      >
                                        Ajustar
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paginação */}
      {filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200/80 px-4 py-3 text-xs text-stone-600">
          <p>
            Mostrando{' '}
            <strong className="text-stone-900">
              {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filtered.length)}
            </strong>{' '}
            de <strong className="text-stone-900">{filtered.length}</strong> produtos
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={14} />
              <span>Anterior</span>
            </button>
            {Array.from({ length: totalPages }).map((_, i) => {
              const page = i + 1;
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg font-bold cursor-pointer ${
                    safePage === page
                      ? 'bg-brand-900 text-white'
                      : 'border border-stone-200 text-stone-700 hover:bg-stone-50'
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
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 disabled:opacity-40 cursor-pointer"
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
