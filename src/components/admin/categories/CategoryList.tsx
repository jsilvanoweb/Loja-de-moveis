import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  FolderTree,
  Layers,
  Pencil,
  Plus,
  Power,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { Category } from '../../../types';
import { CategoryIcon } from '../../common/CategoryIcon';

interface CategoryListProps {
  categories: Category[];
  isLoading: boolean;
  onCreateNew: () => void;
  onView: (category: Category) => void;
  onEdit: (category: Category) => void;
  onManageSubcategories: (category: Category) => void;
  onDeleteRequest: (category: Category) => void;
  onToggleActive: (category: Category) => void;
  onToggleFeatured: (category: Category) => void;
  onMoveOrder: (category: Category, direction: 'up' | 'down') => void;
}

type SortOption = 'order' | 'name-asc' | 'products-desc' | 'newest';

function formatDateBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function CategoryList({
  categories,
  isLoading,
  onCreateNew,
  onView,
  onEdit,
  onManageSubcategories,
  onDeleteRequest,
  onToggleActive,
  onToggleFeatured,
  onMoveOrder,
}: CategoryListProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('order');

  const summary = useMemo(() => {
    const active = categories.filter((c) => c.active).length;
    const featured = categories.filter((c) => c.featuredOnHome && c.active).length;
    const totalSubs = categories.reduce(
      (sum, c) => sum + (c.subcategoryItems?.length ?? 0),
      0
    );
    return {
      total: categories.length,
      active,
      featured,
      totalSubs,
    };
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = categories.filter((cat) => {
      const matchesSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' ? cat.active : !cat.active);
      return matchesSearch && matchesStatus;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name, 'pt-BR');
        case 'products-desc':
          return b.productCount - a.productCount;
        case 'newest':
          return b.createdAt.localeCompare(a.createdAt);
        case 'order':
        default:
          return a.displayOrder - b.displayOrder;
      }
    });

    return list;
  }, [categories, search, statusFilter, sortBy]);

  const canReorder = sortBy === 'order' && !search.trim() && statusFilter === 'all';

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-950 tracking-tight">
            Categorias e Subcategorias
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Organize ambientes, subcategorias e a ordem de exibição na Home da MeuLar Móveis.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Plus size={17} />
          <span>Cadastrar Categoria</span>
        </button>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Total de Categorias</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">{summary.total}</p>
          <p className="text-[11px] text-stone-400 mt-0.5">Ambientes cadastrados</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Ativas na Loja</p>
          <p className="text-2xl font-extrabold text-brand-900 mt-1">{summary.active}</p>
          <p className="text-[11px] text-emerald-700 mt-0.5">Visíveis para clientes</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Destaques na Home</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">{summary.featured}</p>
          <p className="text-[11px] text-stone-400 mt-0.5">Exibidas na faixa inicial</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Subcategorias</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">{summary.totalSubs}</p>
          <p className="text-[11px] text-stone-400 mt-0.5">Vinculadas às categorias</p>
        </div>
      </div>

      {/* Pesquisa, Filtros e Ordenação */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar categoria por nome, slug ou descrição..."
              aria-label="Pesquisar categorias"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-800 focus:outline-none focus:bg-white focus:border-brand-700"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
              }
              aria-label="Filtrar por status"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700 focus:outline-none focus:border-brand-700"
            >
              <option value="all">Todos os status</option>
              <option value="active">Somente ativas</option>
              <option value="inactive">Somente inativas</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar categorias"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700 focus:outline-none focus:border-brand-700"
            >
              <option value="order">Ordem de exibição</option>
              <option value="name-asc">Nome (A–Z)</option>
              <option value="products-desc">Mais produtos</option>
              <option value="newest">Mais recentes</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabela de Categorias */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-14 bg-stone-100 rounded-xl w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-12 text-center">
          <FolderTree size={36} className="text-stone-400 mx-auto mb-3" />
          <h2 className="text-base font-bold text-stone-900">
            Nenhuma categoria encontrada
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Ajuste os filtros ou cadastre uma nova categoria para a loja.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/80">
                  <th className="py-3.5 px-4">Ordem</th>
                  <th className="py-3.5 px-4">Categoria</th>
                  <th className="py-3.5 px-3">Produtos</th>
                  <th className="py-3.5 px-3">Subcategorias</th>
                  <th className="py-3.5 px-3">Home</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Cadastro</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                {filtered.map((category, idx) => {
                  const subCount = category.subcategoryItems?.length ?? 0;
                  return (
                    <tr
                      key={category.id}
                      className="hover:bg-stone-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="w-7 h-7 rounded-lg bg-stone-100 text-stone-700 text-xs font-extrabold flex items-center justify-center">
                            {category.displayOrder}
                          </span>
                          {canReorder && (
                            <div className="flex flex-col">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => onMoveOrder(category, 'up')}
                                title="Mover para cima"
                                className="p-0.5 text-stone-400 hover:text-brand-900 disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === filtered.length - 1}
                                onClick={() => onMoveOrder(category, 'down')}
                                title="Mover para baixo"
                                className="p-0.5 text-stone-400 hover:text-brand-900 disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowDown size={13} />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[240px]">
                          {category.image ? (
                            <img
                              src={category.image}
                              alt={category.name}
                              className="w-12 h-12 rounded-xl object-cover bg-stone-100 shrink-0 border border-stone-200/70"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-900 flex items-center justify-center shrink-0 border border-brand-100">
                              <CategoryIcon name={category.iconName} size={20} />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-stone-900 truncate max-w-[220px]">
                              {category.name}
                            </p>
                            <p className="text-[11px] font-mono text-stone-400 truncate max-w-[220px]">
                              /{category.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-stone-100 text-stone-800 text-xs font-bold">
                          {category.productCount} vinculado(s)
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => onManageSubcategories(category)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-900 text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Layers size={13} />
                          <span>{subCount} subcategoria(s)</span>
                        </button>
                      </td>

                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => onToggleFeatured(category)}
                          title="Alternar destaque na página inicial"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                            category.featuredOnHome
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-white text-stone-400 border-stone-200 hover:text-stone-600'
                          }`}
                        >
                          <Star
                            size={12}
                            className={category.featuredOnHome ? 'fill-amber-500' : ''}
                          />
                          <span>{category.featuredOnHome ? 'Destaque' : 'Normal'}</span>
                        </button>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            category.active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          {category.active ? 'Ativa' : 'Inativa'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-xs text-stone-500">
                        {formatDateBR(category.createdAt)}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onView(category)}
                            title="Visualizar detalhes"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(category)}
                            title="Editar categoria"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 cursor-pointer"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleActive(category)}
                            title={category.active ? 'Desativar categoria' : 'Ativar categoria'}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              category.active
                                ? 'text-emerald-700 hover:text-amber-700 hover:bg-amber-50'
                                : 'text-stone-400 hover:text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(category)}
                            title="Excluir categoria"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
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
      )}
    </div>
  );
}
