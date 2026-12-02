import { Link } from 'react-router-dom';
import { ExternalLink, Pencil, X } from 'lucide-react';
import type { Category } from '../../../types';
import { CategoryIcon } from '../../common/CategoryIcon';

interface CategoryDetailModalProps {
  category: Category | null;
  onClose: () => void;
  onEdit: (category: Category) => void;
}

export function CategoryDetailModal({
  category,
  onClose,
  onEdit,
}: CategoryDetailModalProps) {
  if (!category) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono text-stone-400">
              /{category.slug} • Ordem #{category.displayOrder}
            </span>
            <h2 className="text-lg font-extrabold text-brand-950">{category.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5 text-xs sm:text-sm">
          <div className="flex items-start gap-4">
            {category.image ? (
              <img
                src={category.image}
                alt={category.name}
                className="w-28 h-24 rounded-2xl object-cover bg-stone-100 shrink-0 border border-stone-200"
              />
            ) : (
              <div className="w-28 h-24 rounded-2xl bg-brand-50 text-brand-900 flex items-center justify-center shrink-0">
                <CategoryIcon name={category.iconName} size={32} />
              </div>
            )}
            <div className="space-y-2">
              <p className="text-stone-600 leading-relaxed">
                {category.description || 'Sem descrição cadastrada.'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    category.active
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {category.active ? 'Ativa' : 'Inativa'}
                </span>
                {category.featuredOnHome && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold">
                    Destaque na Home
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[11px] font-bold">
                  {category.productCount} produto(s)
                </span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500 mb-2">
              Subcategorias ({category.subcategoryItems.length})
            </h3>
            {category.subcategoryItems.length === 0 ? (
              <p className="text-xs text-stone-400">Nenhuma subcategoria vinculada.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {category.subcategoryItems.map((sub) => (
                  <span
                    key={sub.id}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      sub.active
                        ? 'bg-brand-50 text-brand-900 border-brand-200'
                        : 'bg-stone-100 text-stone-400 border-stone-200'
                    }`}
                  >
                    {sub.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50 flex justify-end gap-2.5">
          {category.active && (
            <Link
              to={`/produtos?categoria=${category.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700"
            >
              <ExternalLink size={14} />
              <span>Ver na Loja</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(category);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Pencil size={14} />
            <span>Editar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
