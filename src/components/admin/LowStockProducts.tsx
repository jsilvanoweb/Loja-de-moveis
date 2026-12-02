import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import type { AdminLowStockItem } from '../../types/admin';

interface LowStockProductsProps {
  items: AdminLowStockItem[];
}

export function LowStockProducts({ items }: LowStockProductsProps) {
  return (
    <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs flex flex-col">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <AlertTriangle size={16} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-stone-900">
              Estoque Baixo
            </h2>
            <p className="text-xs text-stone-500">Móveis próximos do mínimo</p>
          </div>
        </div>

        <Link
          to="/admin/estoque"
          className="inline-flex items-center gap-1 text-xs font-bold text-brand-900 hover:text-brand-700"
        >
          <span>Repor</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="p-4 space-y-3 flex-1">
        {items.length === 0 ? (
          <p className="text-xs text-stone-500 text-center py-6">
            Todos os itens estão com estoque adequado.
          </p>
        ) : (
          items.map((item) => {
            const pct = Math.min(100, Math.round((item.currentStock / item.minStock) * 100));
            return (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-stone-500">
                      {item.sku} • {item.category}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      item.currentStock <= 0
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.currentStock <= 0
                      ? 'Esgotado'
                      : `${item.currentStock} / ${item.minStock} un.`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
