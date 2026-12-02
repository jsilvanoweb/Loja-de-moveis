import { useState } from 'react';
import { FolderTree, Plus, Power, Trash2, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { categoryRepository } from '../../../services/categoryRepository';
import { productRepository } from '../../../services/productRepository';
import type { CategoryPromotion } from '../../../types/promotion';

interface CategoryPromotionsProps {
  promotions: CategoryPromotion[];
  onSave: (
    input: Omit<CategoryPromotion, 'id' | 'createdAt'> & { id?: string }
  ) => void;
  onDelete: (id: string) => void;
}

export function CategoryPromotions({
  promotions,
  onSave,
  onDelete,
}: CategoryPromotionsProps) {
  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => categoryRepository.getAll(),
  });
  const { data: products = [] } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productRepository.getAll(),
  });

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [catSlug, setCatSlug] = useState(() => categories[0]?.slug ?? 'sofas');
  const [discountPercent, setDiscountPercent] = useState(15);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [freeShipping, setFreeShipping] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      categorySlug: catSlug,
      subcategoryNames: [],
      discountPercent: Math.min(90, Math.max(1, discountPercent)),
      includedProductIds: [],
      excludedProductIds: excludedIds,
      freeShippingEnabled: freeShipping,
      startDateTime: new Date().toISOString().slice(0, 16),
      endDateTime: '2027-06-30T23:59',
      status: 'active',
    });
    setName('');
    setExcludedIds([]);
    setOpen(false);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-brand-950">
            Promoções por Categoria e Subcategoria
          </h3>
          <p className="text-stone-500">
            Aplica desconto automático nos produtos da categoria (com exceções).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nova Promoção de Categoria
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-brand-300 p-5 space-y-3 shadow-sm"
        >
          <div className="flex justify-between">
            <strong className="text-sm text-brand-950">
              Desconto em Categoria
            </strong>
            <button type="button" onClick={() => setOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Nome da promoção (ex: 20% em Sofás) *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200"
            />
            <select
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              className="h-9 px-3 rounded-lg border border-stone-200 bg-white font-semibold"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={90}
              value={discountPercent}
              onChange={(e) =>
                setDiscountPercent(Number(e.target.value) || 10)
              }
              placeholder="Desconto (%)"
              className="h-9 px-3 rounded-lg border border-stone-200 font-bold"
            />
          </div>

          <div>
            <p className="font-bold text-stone-600 mb-1">
              Excluir produtos específicos desta promoção:
            </p>
            <div className="flex flex-wrap gap-2">
              {products
                .filter((p) => p.categorySlug === catSlug)
                .map((p) => (
                  <label
                    key={p.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cream-50 border border-stone-200"
                  >
                    <input
                      type="checkbox"
                      checked={excludedIds.includes(p.id)}
                      onChange={(e) =>
                        setExcludedIds((prev) =>
                          e.target.checked
                            ? [...prev, p.id]
                            : prev.filter((id) => id !== p.id)
                        )
                      }
                    />
                    {p.name}
                  </label>
                ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 font-bold">
              <input
                type="checkbox"
                checked={freeShipping}
                onChange={(e) => setFreeShipping(e.target.checked)}
              />
              Elegível para frete grátis promocional
            </label>
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold"
            >
              Salvar promoção
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {promotions.map((cp) => (
          <div
            key={cp.id}
            className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <FolderTree className="w-5 h-5 text-brand-900 shrink-0" />
              <div>
                <p className="font-extrabold text-brand-950">{cp.name}</p>
                <p className="text-stone-500">
                  Categoria: <strong>{cp.categorySlug}</strong> •{' '}
                  <strong className="text-emerald-700">
                    -{cp.discountPercent}% OFF
                  </strong>
                  {cp.excludedProductIds.length > 0
                    ? ` • ${cp.excludedProductIds.length} excluído(s)`
                    : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onSave({
                    ...cp,
                    status: cp.status === 'active' ? 'paused' : 'active',
                  })
                }
                className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50"
              >
                <Power className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(cp.id)}
                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
