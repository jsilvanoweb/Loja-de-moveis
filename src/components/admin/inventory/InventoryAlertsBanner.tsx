import { AlertTriangle, PlusCircle, XCircle } from 'lucide-react';
import type { Product } from '../../../types';
import { getStockStatusLevel } from '../../../services/inventoryRepository';

interface InventoryAlertsBannerProps {
  products: Product[];
  onQuickEntry: (product: Product) => void;
}

export function InventoryAlertsBanner({
  products,
  onQuickEntry,
}: InventoryAlertsBannerProps) {
  const alertItems = products
    .map((p) => ({ product: p, level: getStockStatusLevel(p) }))
    .filter((entry) => entry.level !== 'normal')
    .sort((a, b) => a.product.stockQuantity - b.product.stockQuantity);

  if (alertItems.length === 0) return null;

  const outCount = alertItems.filter((a) => a.level === 'out_of_stock').length;
  const lowCount = alertItems.filter((a) => a.level === 'low').length;
  const nearCount = alertItems.filter((a) => a.level === 'near_min').length;

  return (
    <section className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <AlertTriangle size={18} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-amber-950">
              Alertas Automáticos de Estoque ({alertItems.length})
            </h2>
            <p className="text-xs text-amber-900/80">
              {outCount} esgotado(s) • {lowCount} com estoque baixo • {nearCount} próximo(s) do mínimo
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {alertItems.slice(0, 6).map(({ product, level }) => {
          const isOut = level === 'out_of_stock';
          const isLow = level === 'low';
          const badgeClass = isOut
            ? 'bg-rose-100 text-rose-800 border-rose-200'
            : isLow
              ? 'bg-amber-100 text-amber-900 border-amber-300'
              : 'bg-yellow-50 text-yellow-800 border-yellow-200';

          return (
            <div
              key={product.id}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold bg-white ${badgeClass}`}
            >
              {isOut ? <XCircle size={14} /> : <AlertTriangle size={14} />}
              <span className="max-w-[180px] truncate">{product.name}</span>
              <span className="font-extrabold">
                ({product.stockQuantity}/{product.minStock})
              </span>
              <button
                type="button"
                onClick={() => onQuickEntry(product)}
                title="Registrar entrada rápida"
                className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brand-900 text-white text-[11px] font-bold hover:bg-brand-800 cursor-pointer"
              >
                <PlusCircle size={11} />
                <span>Repor</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
