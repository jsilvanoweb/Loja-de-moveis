import { useState } from 'react';
import {
  CheckCircle2,
  FolderOpen,
  MessageSquareQuote,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  useAppearanceMutations,
  useCustomerReviewsQuery,
} from '../../../hooks/useAppearance';
import { useProductsQuery } from '../../../hooks/useStoreQueries';
import { useToast } from '../../../contexts/ToastContext';
import type {
  CustomerReviewRecord,
  MediaAssetRecord,
} from '../../../types/appearance';
import { MediaPickerModal } from './MediaLibrary';

export function TestimonialsManagement() {
  const { showToast } = useToast();
  const { data: reviews = [] } = useCustomerReviewsQuery();
  const { data: products = [] } = useProductsQuery();
  const { saveReviewMutation, deleteReviewMutation } = useAppearanceMutations();

  const [editing, setEditing] = useState<CustomerReviewRecord | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  function handleNewReview() {
    const defaultAvatar = reviews[0]?.avatar || '';
    setEditing({
      id: `rev-${Date.now()}`,
      customerName: 'Novo Depoimento',
      city: 'São Paulo, SP',
      avatar: defaultAvatar,
      comment: 'Móvel lindo, super confortável e entrega muito cuidadosa!',
      rating: 5,
      productName: products[0]?.name,
      productId: products[0]?.id,
      orderCode: '#ML-2026-DEMO',
      approved: true,
      featuredOnHome: true,
      createdAt: new Date().toISOString(),
    });
  }

  async function handleSave() {
    if (!editing) return;
    await saveReviewMutation.mutateAsync(editing);
    showToast('Depoimento salvo e atualizado na vitrine!', 'success');
    setEditing(null);
  }

  function handlePickAvatar(asset: MediaAssetRecord) {
    if (!editing) return;
    setEditing({ ...editing, avatar: asset.urlOrData });
    setPickerOpen(false);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <MessageSquareQuote size={17} className="text-brand-800" />
            Avaliações & Depoimentos ({reviews.length})
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Aprove avaliações, vincule a produtos do catálogo e destaque depoimentos reais na Home.
          </p>
        </div>
        <button
          type="button"
          onClick={handleNewReview}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
        >
          <Plus size={14} />
          Novo Depoimento
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reviews.map((rev) => (
          <article
            key={rev.id}
            className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-4 shadow-xs"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                {rev.avatar && (
                  <img
                    src={rev.avatar}
                    alt={rev.customerName}
                    className="w-12 h-12 rounded-full object-cover border border-stone-200"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-stone-900 truncate">
                    {rev.customerName}
                  </p>
                  <p className="text-[11px] text-stone-500">{rev.city}</p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: rev.rating }).map((_, i) => (
                  <Star key={i} size={13} className="fill-amber-400" />
                ))}
              </div>

              <p className="text-xs text-stone-700 italic leading-relaxed">
                "{rev.comment}"
              </p>

              {rev.productName && (
                <p className="text-[11px] text-stone-500">
                  Produto: <span className="font-semibold">{rev.productName}</span>
                </p>
              )}
            </div>

            <div className="space-y-3 pt-3 border-t border-stone-100">
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() =>
                    saveReviewMutation.mutate({ ...rev, approved: !rev.approved })
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold cursor-pointer ${
                    rev.approved
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  <CheckCircle2 size={12} />
                  {rev.approved ? 'Aprovado' : 'Pendente'}
                </button>
                <label className="inline-flex items-center gap-1.5 font-semibold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rev.featuredOnHome}
                    onChange={(e) =>
                      saveReviewMutation.mutate({
                        ...rev,
                        featuredOnHome: e.target.checked,
                      })
                    }
                    className="accent-brand-900"
                  />
                  Na Home
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(rev)}
                  className="flex-1 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => deleteReviewMutation.mutate(rev.id)}
                  className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Modal Editor de Depoimento */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Editar Depoimento
              </h4>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg hover:bg-stone-100"
              >
                <X size={17} />
              </button>
            </div>
            <div className="p-6 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Nome do Cliente
                  </label>
                  <input
                    type="text"
                    value={editing.customerName}
                    onChange={(e) =>
                      setEditing({ ...editing, customerName: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Cidade / UF
                  </label>
                  <input
                    type="text"
                    value={editing.city}
                    onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Produto Avaliado
                </label>
                <select
                  value={editing.productId ?? ''}
                  onChange={(e) => {
                    const p = products.find((item) => item.id === e.target.value);
                    setEditing({
                      ...editing,
                      productId: p?.id,
                      productName: p?.name,
                    });
                  }}
                  className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
                >
                  <option value="">Sem produto vinculado</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Depoimento
                </label>
                <textarea
                  rows={3}
                  value={editing.comment}
                  onChange={(e) =>
                    setEditing({ ...editing, comment: e.target.value })
                  }
                  className="w-full p-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Nota (1 a 5)
                  </label>
                  <select
                    value={editing.rating}
                    onChange={(e) =>
                      setEditing({ ...editing, rating: Number(e.target.value) })
                    }
                    className="h-9 px-3 rounded-xl border border-stone-200 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} estrelas
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="mt-5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen size={14} />
                  Escolher Avatar
                </button>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-stone-200 flex justify-end gap-2 bg-stone-50">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Salvar Depoimento
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerOpen}
        defaultFolder="Redes Sociais"
        onClose={() => setPickerOpen(false)}
        onSelect={handlePickAvatar}
      />
    </div>
  );
}
