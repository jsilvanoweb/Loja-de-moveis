import { Grid, Plus, Trash2 } from 'lucide-react';
import {
  useCategoriesQuery,
  useProductsQuery,
} from '../../../hooks/useStoreQueries';
import { useCampaignsQuery } from '../../../hooks/usePromotions';
import type {
  ProductShowcaseConfig,
  ShowcaseLayoutMode,
  ShowcaseSelectionMode,
} from '../../../types/appearance';

interface ShowcaseManagementProps {
  showcases: ProductShowcaseConfig[];
  onChange: (next: ProductShowcaseConfig[]) => void;
}

const SELECTION_LABELS: Record<ShowcaseSelectionMode, string> = {
  featured: 'Produtos em Destaque',
  promotions: 'Produtos em Promoção',
  launches: 'Lançamentos',
  best_sellers: 'Mais Vendidos / Avaliados',
  category: 'Por Categoria',
  subcategory: 'Por Subcategoria',
  brand: 'Por Marca',
  active_campaign: 'Campanha Ativa',
  price_range: 'Por Faixa de Preço',
  manual: 'Seleção Manual',
};

export function ShowcaseManagement({
  showcases,
  onChange,
}: ShowcaseManagementProps) {
  const { data: categories = [] } = useCategoriesQuery();
  const { data: products = [] } = useProductsQuery();
  const { data: campaigns = [] } = useCampaignsQuery();

  function addShowcase() {
    const next: ProductShowcaseConfig = {
      id: `showcase-${Date.now()}`,
      title: 'Nova Vitrine de Produtos',
      subtitle: 'Peças selecionadas automaticamente do catálogo.',
      eyebrow: 'SELEÇÃO ESPECIAL',
      selectionMode: 'launches',
      limit: 4,
      columns: 4,
      layout: 'grid',
      showPrices: true,
      showInstallments: true,
      showDiscountBadge: true,
      ctaLabel: 'Ver mais',
      ctaHref: '/produtos',
      active: true,
    };
    onChange([...showcases, next]);
  }

  function updateShowcase(id: string, patch: Partial<ProductShowcaseConfig>) {
    onChange(showcases.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function countMatching(sc: ProductShowcaseConfig): number {
    const active = products.filter((p) => p.status === 'active');
    let list = active;
    if (sc.selectionMode === 'featured') list = active.filter((p) => p.featured);
    else if (sc.selectionMode === 'launches') list = active.filter((p) => p.isLaunch);
    else if (sc.selectionMode === 'promotions' || sc.selectionMode === 'active_campaign') {
      list = active.filter((p) => p.isPromotion || p.discountPercent > 0);
    } else if (sc.selectionMode === 'category' && sc.categorySlug) {
      list = active.filter((p) => p.categorySlug === sc.categorySlug);
    } else if (sc.selectionMode === 'manual' && sc.productIds?.length) {
      const set = new Set(sc.productIds);
      list = active.filter((p) => set.has(p.id));
    } else if (sc.selectionMode === 'price_range') {
      list = active.filter(
        (p) =>
          (sc.minPrice == null || p.price >= sc.minPrice) &&
          (sc.maxPrice == null || p.price <= sc.maxPrice)
      );
    }
    return Math.min(list.length, sc.limit);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <Grid size={17} className="text-brand-800" />
            Vitrines de Produtos Configuráveis
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Defina critérios automáticos ou manuais conectados ao catálogo real de Produtos e Promoções.
          </p>
        </div>
        <button
          type="button"
          onClick={addShowcase}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
        >
          <Plus size={14} />
          Nova Vitrine
        </button>
      </div>

      <div className="space-y-4">
        {showcases.map((sc) => {
          const matchCount = countMatching(sc);
          return (
            <div
              key={sc.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-900 text-[11px] font-bold">
                    {matchCount} produto(s) exibido(s)
                  </span>
                  <span className="text-xs font-mono text-stone-400">#{sc.id}</span>
                </div>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sc.active}
                      onChange={(e) =>
                        updateShowcase(sc.id, { active: e.target.checked })
                      }
                      className="accent-brand-900"
                    />
                    Ativa
                  </label>
                  <button
                    type="button"
                    onClick={() => onChange(showcases.filter((s) => s.id !== sc.id))}
                    className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Título da Vitrine
                  </label>
                  <input
                    type="text"
                    value={sc.title}
                    onChange={(e) => updateShowcase(sc.id, { title: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Subtítulo
                  </label>
                  <input
                    type="text"
                    value={sc.subtitle}
                    onChange={(e) => updateShowcase(sc.id, { subtitle: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Critério de Seleção
                  </label>
                  <select
                    value={sc.selectionMode}
                    onChange={(e) =>
                      updateShowcase(sc.id, {
                        selectionMode: e.target.value as ShowcaseSelectionMode,
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                  >
                    {Object.entries(SELECTION_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Layout & Colunas
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={sc.layout}
                      onChange={(e) =>
                        updateShowcase(sc.id, {
                          layout: e.target.value as ShowcaseLayoutMode,
                        })
                      }
                      className="flex-1 h-9 px-2 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="grid">Grade</option>
                      <option value="carousel">Carrossel</option>
                      <option value="featured_highlight">Destaque</option>
                    </select>
                    <select
                      value={sc.columns}
                      onChange={(e) =>
                        updateShowcase(sc.id, {
                          columns: Number(e.target.value) as 2 | 3 | 4 | 5,
                        })
                      }
                      className="w-20 h-9 px-2 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value={2}>2 col</option>
                      <option value={3}>3 col</option>
                      <option value={4}>4 col</option>
                      <option value={5}>5 col</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {sc.selectionMode === 'category' && (
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Categoria Vinculada
                    </label>
                    <select
                      value={sc.categorySlug ?? ''}
                      onChange={(e) =>
                        updateShowcase(sc.id, { categorySlug: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="">Todas</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {sc.selectionMode === 'active_campaign' && (
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Campanha de Origem
                    </label>
                    <select
                      value={sc.campaignId ?? ''}
                      onChange={(e) =>
                        updateShowcase(sc.id, { campaignId: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="">Todas as campanhas ativas</option>
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Quantidade Máxima
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={sc.limit}
                    onChange={(e) =>
                      updateShowcase(sc.id, {
                        limit: Math.max(1, Number(e.target.value) || 4),
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Link do Botão "Ver mais"
                  </label>
                  <input
                    type="text"
                    value={sc.ctaHref}
                    onChange={(e) =>
                      updateShowcase(sc.id, { ctaHref: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
