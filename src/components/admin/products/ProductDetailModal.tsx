import { Link } from 'react-router-dom';
import { ExternalLink, Pencil, X } from 'lucide-react';
import type { Product } from '../../../types';
import { formatCurrencyBRL } from '../../../utils/formatters';
import { supplierRepository } from '../../../services/supplierRepository';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onEdit: (product: Product) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onEdit,
}: ProductDetailModalProps) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white/95 backdrop-blur-xs px-6 py-4 border-b border-stone-100 flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono text-stone-400">
              SKU: {product.sku} • {product.categoryName}
            </span>
            <h2 className="text-lg font-extrabold text-brand-950">{product.name}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6 text-xs sm:text-sm">
          {/* Galeria + Resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
            <div className="sm:col-span-5 space-y-2">
              <img
                src={product.image}
                alt={product.name}
                className="w-full aspect-[4/3] object-cover rounded-2xl bg-stone-100 border border-stone-200/70"
              />
              {product.gallery.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {product.gallery.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt=""
                      className="w-14 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="sm:col-span-7 space-y-3">
              <p className="text-stone-600 leading-relaxed">{product.description}</p>

              <div className="grid grid-cols-2 gap-3 bg-stone-50 p-3.5 rounded-2xl border border-stone-200/70">
                <div>
                  <span className="text-[11px] text-stone-500 block">Preço de Custo</span>
                  <strong className="text-stone-800">
                    {formatCurrencyBRL(product.costPrice)}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-stone-500 block">Preço de Venda</span>
                  <strong className="text-stone-800">
                    {formatCurrencyBRL(product.salePrice)}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-stone-500 block">Promocional</span>
                  <strong className="text-brand-900">
                    {product.promoPrice
                      ? `${formatCurrencyBRL(product.promoPrice)} (-${product.discountPercent}%)`
                      : 'Sem promoção'}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-stone-500 block">Estoque</span>
                  <strong className="text-stone-900">
                    {product.stockQuantity} un. (mín: {product.minStock})
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {product.featured && (
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                    Destaque na Home
                  </span>
                )}
                {product.isLaunch && (
                  <span className="px-2.5 py-1 rounded-full bg-brand-100 text-brand-900 text-[11px] font-bold">
                    Lançamento
                  </span>
                )}
                {product.isPromotion && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                    Em Promoção
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Características & Entrega */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-1.5 text-xs">
              <h3 className="font-extrabold text-stone-900 mb-2">Características</h3>
              <p><strong>Marca:</strong> {product.brand}</p>
              <p><strong>Material:</strong> {product.material}</p>
              <p><strong>Cor:</strong> {product.color}</p>
              <p><strong>Dimensões:</strong> {product.dimensions}</p>
              <p><strong>Peso:</strong> {product.weightKg} kg</p>
              <p><strong>Garantia:</strong> {product.warranty}</p>
              <p><strong>Montagem:</strong> {product.assemblyInfo}</p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/70 space-y-1.5 text-xs">
              <h3 className="font-extrabold text-stone-900 mb-2">Entrega e Ambientes</h3>
              <p><strong>Peso p/ frete:</strong> {product.shippingWeightKg} kg</p>
              <p><strong>Embalagem:</strong> {product.packageDimensions}</p>
              <p><strong>Entrega especial:</strong> {product.specialDeliveryInfo}</p>
              <p>
                <strong>Ambientes:</strong>{' '}
                {product.recommendedEnvironments.length > 0
                  ? product.recommendedEnvironments.join(', ')
                  : 'Não especificado'}
              </p>
              <p>
                <strong>Fornecedores:</strong>{' '}
                {(() => {
                  const ids = product.supplierIds ?? [];
                  if (ids.length === 0) return 'Nenhum vinculado';
                  return ids
                    .map((id) => {
                      const s = supplierRepository.getById(id);
                      if (!s) return id;
                      return id === product.primarySupplierId
                        ? `${s.tradeName} (Principal)`
                        : s.tradeName;
                    })
                    .join(', ');
                })()}
              </p>
            </div>
          </div>

          {/* Variações */}
          {product.variations.length > 0 && (
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-600 mb-2">
                Variações ({product.variations.length})
              </h3>
              <div className="overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500">
                    <tr>
                      <th className="py-2 px-3">Tipo</th>
                      <th className="py-2 px-3">Variação</th>
                      <th className="py-2 px-3">SKU</th>
                      <th className="py-2 px-3">Preço</th>
                      <th className="py-2 px-3">Estoque</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {product.variations.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2 px-3 font-semibold">{v.type}</td>
                        <td className="py-2 px-3">{v.name}</td>
                        <td className="py-2 px-3 font-mono">{v.sku}</td>
                        <td className="py-2 px-3 font-bold text-brand-900">
                          {formatCurrencyBRL(v.price)}
                        </td>
                        <td className="py-2 px-3">{v.stock} un.</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-stone-100 flex flex-wrap items-center justify-end gap-2.5 bg-stone-50/70">
          {product.status !== 'inactive' && (
            <Link
              to={`/produto/${product.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-white hover:border-brand-700 text-xs font-semibold text-stone-700"
            >
              <ExternalLink size={14} />
              <span>Ver na Loja</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(product);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
          >
            <Pencil size={14} />
            <span>Editar Produto</span>
          </button>
        </div>
      </div>
    </div>
  );
}
