import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import promoBannerImg from '../../../assets/images/promo-armchairs.jpg';
import { CAMPAIGN_STATUS_LABELS } from '../../../data/promotionConfig';
import { categoryRepository } from '../../../services/categoryRepository';
import { productRepository } from '../../../services/productRepository';
import type {
  Campaign,
  CampaignLifecycleStatus,
} from '../../../types/promotion';

interface CampaignFormProps {
  initial?: Campaign | null;
  onSave: (
    input: Omit<Campaign, 'id' | 'createdAt'> & { id?: string }
  ) => void;
  onCancel: () => void;
}

export function CampaignForm({ initial, onSave, onCancel }: CampaignFormProps) {
  const { data: products = [] } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productRepository.getAll(),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => categoryRepository.getAll(),
  });

  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [commercialTitle, setCommercialTitle] = useState(
    initial?.commercialTitle ?? ''
  );
  const [subtitle, setSubtitle] = useState(initial?.subtitle ?? '');
  const [ctaText, setCtaText] = useState(initial?.ctaText ?? 'Ver Ofertas');
  const [targetLink, setTargetLink] = useState(
    initial?.targetLink ?? '/ofertas'
  );
  const [accentColor, setAccentColor] = useState(
    initial?.accentColor ?? '#1b4332'
  );
  const [bannerImage, setBannerImage] = useState(
    initial?.bannerImage ?? promoBannerImg
  );
  const [discountPercent, setDiscountPercent] = useState(
    initial?.discountPercent ?? 10
  );
  const [startDateTime, setStartDateTime] = useState(
    initial?.startDateTime ?? new Date().toISOString().slice(0, 16)
  );
  const [endDateTime, setEndDateTime] = useState(
    initial?.endDateTime ?? '2027-03-31T23:59'
  );
  const [priority, setPriority] = useState(initial?.priority ?? 10);
  const [status, setStatus] = useState<CampaignLifecycleStatus>(
    initial?.status ?? 'active'
  );
  const [featuredOnHome, setFeaturedOnHome] = useState(
    initial?.featuredOnHome ?? true
  );
  const [productIds, setProductIds] = useState<string[]>(
    initial?.productIds ?? []
  );
  const [categorySlugs, setCategorySlugs] = useState<string[]>(
    initial?.categorySlugs ?? []
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: initial?.id,
      name: name.trim(),
      description: description.trim(),
      bannerImage,
      accentColor,
      commercialTitle: commercialTitle.trim() || name.trim(),
      subtitle: subtitle.trim(),
      ctaText: ctaText.trim() || 'Ver Ofertas',
      targetLink: targetLink.trim() || '/ofertas',
      productIds,
      categorySlugs,
      discountPercent,
      startDateTime,
      endDateTime,
      priority,
      status,
      featuredOnHome,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 space-y-4 shadow-xs text-xs"
    >
      <div className="flex items-center gap-3 border-b border-stone-100 pb-3">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-3 rounded-xl border border-stone-200 font-bold inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </button>
        <h3 className="text-base font-extrabold text-brand-950">
          {initial ? `Editar Campanha: ${initial.name}` : 'Nova Campanha'}
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          required
          placeholder="Nome interno da campanha *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-10 px-3 rounded-xl border border-stone-200"
        />
        <input
          required
          placeholder="Título comercial na loja *"
          value={commercialTitle}
          onChange={(e) => setCommercialTitle(e.target.value)}
          className="h-10 px-3 rounded-xl border border-stone-200"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as CampaignLifecycleStatus)}
          className="h-10 px-3 rounded-xl border border-stone-200 bg-white font-semibold"
        >
          {(['active', 'scheduled', 'paused', 'cancelled', 'ended'] as CampaignLifecycleStatus[]).map(
            (st) => (
              <option key={st} value={st}>
                {CAMPAIGN_STATUS_LABELS[st]}
              </option>
            )
          )}
        </select>
        <input
          placeholder="Subtítulo comercial"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className="h-10 px-3 rounded-xl border border-stone-200 md:col-span-2"
        />
        <input
          type="number"
          min={0}
          max={90}
          placeholder="Desconto da campanha (%)"
          value={discountPercent}
          onChange={(e) => setDiscountPercent(Number(e.target.value) || 0)}
          className="h-10 px-3 rounded-xl border border-stone-200 font-bold"
        />
        <input
          placeholder="Texto do botão CTA"
          value={ctaText}
          onChange={(e) => setCtaText(e.target.value)}
          className="h-10 px-3 rounded-xl border border-stone-200"
        />
        <input
          placeholder="Link de destino (ex: /ofertas)"
          value={targetLink}
          onChange={(e) => setTargetLink(e.target.value)}
          className="h-10 px-3 rounded-xl border border-stone-200"
        />
        <input
          placeholder="URL imagem promocional"
          value={bannerImage}
          onChange={(e) => setBannerImage(e.target.value)}
          className="h-10 px-3 rounded-xl border border-stone-200"
        />
        <div>
          <label className="block font-bold text-stone-600 mb-1">Início</label>
          <input
            type="datetime-local"
            value={startDateTime}
            onChange={(e) => setStartDateTime(e.target.value)}
            className="w-full h-10 px-2 rounded-xl border border-stone-200"
          />
        </div>
        <div>
          <label className="block font-bold text-stone-600 mb-1">
            Encerramento
          </label>
          <input
            type="datetime-local"
            value={endDateTime}
            onChange={(e) => setEndDateTime(e.target.value)}
            className="w-full h-10 px-2 rounded-xl border border-stone-200"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label className="block font-bold text-stone-600 mb-1">
              Prioridade
            </label>
            <input
              type="number"
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value) || 10)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-600 mb-1">Cor</label>
            <input
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="w-12 h-10 rounded-xl border border-stone-200"
            />
          </div>
        </div>
        <textarea
          rows={2}
          placeholder="Descrição interna da campanha..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="md:col-span-3 rounded-xl border border-stone-200 p-2.5"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="font-bold text-stone-700 mb-1">
            Produtos participantes
          </p>
          <div className="max-h-32 overflow-y-auto border border-stone-200 rounded-xl p-2.5 space-y-1">
            {products.map((p) => (
              <label key={p.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={productIds.includes(p.id)}
                  onChange={(e) =>
                    setProductIds((prev) =>
                      e.target.checked
                        ? [...prev, p.id]
                        : prev.filter((id) => id !== p.id)
                    )
                  }
                />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="font-bold text-stone-700 mb-1">
            Categorias participantes
          </p>
          <div className="max-h-32 overflow-y-auto border border-stone-200 rounded-xl p-2.5 space-y-1">
            {categories.map((c) => (
              <label key={c.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={categorySlugs.includes(c.slug)}
                  onChange={(e) =>
                    setCategorySlugs((prev) =>
                      e.target.checked
                        ? [...prev, c.slug]
                        : prev.filter((s) => s !== c.slug)
                    )
                  }
                />
                <span>{c.name}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <label className="flex items-center gap-2 font-bold text-brand-950">
          <input
            type="checkbox"
            checked={featuredOnHome}
            onChange={(e) => setFeaturedOnHome(e.target.checked)}
          />
          Exibir destaque desta campanha na Home da loja
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 px-4 rounded-xl border border-stone-200 font-semibold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="h-10 px-5 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            Salvar campanha
          </button>
        </div>
      </div>
    </form>
  );
}
