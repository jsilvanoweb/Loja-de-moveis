import { useState } from 'react';
import {
  Copy,
  Edit3,
  FolderOpen,
  Plus,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  useCategoriesQuery,
  useProductsQuery,
} from '../../../hooks/useStoreQueries';
import { useCampaignsQuery } from '../../../hooks/usePromotions';
import { useInstitutionalPagesQuery } from '../../../hooks/useAppearance';
import { sanitizeHref } from '../../../services/appearanceService';
import type {
  BannerPosition,
  BannerTargetType,
  HeroCarouselSettings,
  ManagedBanner,
  MediaAssetRecord,
} from '../../../types/appearance';
import { MediaPickerModal } from './MediaLibrary';

interface BannerManagementProps {
  banners: ManagedBanner[];
  carousel: HeroCarouselSettings;
  onChangeBanners: (next: ManagedBanner[]) => void;
  onChangeCarousel: (next: HeroCarouselSettings) => void;
}

const POSITION_LABELS: Record<BannerPosition, string> = {
  hero: 'Hero Principal',
  secondary: 'Banner Secundário',
  category: 'Categoria',
  promo_side: 'Lateral / Promocional',
  floating: 'Flutuante',
  campaign: 'Campanha',
};

export function BannerManagement({
  banners,
  carousel,
  onChangeBanners,
  onChangeCarousel,
}: BannerManagementProps) {
  const { data: products = [] } = useProductsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: campaigns = [] } = useCampaignsQuery();
  const { data: pages = [] } = useInstitutionalPagesQuery();

  const [editingBanner, setEditingBanner] = useState<ManagedBanner | null>(null);
  const [pickerSlot, setPickerSlot] = useState<'desktopImage' | 'tabletImage' | 'mobileImage' | null>(null);

  const sortedBanners = [...banners].sort((a, b) => a.order - b.order);

  function createNewBanner() {
    const fallbackImg = banners[0]?.desktopImage || '';
    const created: ManagedBanner = {
      id: `banner-${Date.now()}`,
      position: 'hero',
      title: 'Novo Banner Promocional',
      eyebrow: 'DESTAQUE DA SEMANA',
      titleLine1: 'Ambiente Novo',
      titleLine2: 'Com Economia',
      subtitle: 'Peças selecionadas com desconto real e envio imediato.',
      ctaLabel: 'Ver Ofertas',
      ctaHref: '/ofertas',
      targetType: 'offers',
      targetValue: 'ofertas',
      discountPrefix: 'Até',
      discountValue: '30%',
      discountSuffix: 'OFF',
      sideTitle: 'Seu lar do seu jeito',
      sideSubtitle: 'Qualidade, beleza e conforto em um só lugar.',
      desktopImage: fallbackImg,
      tabletImage: fallbackImg,
      mobileImage: fallbackImg,
      imageAlt: 'Banner promocional MeuLar Móveis',
      bgColor: '#f7f2eb',
      textColor: '#103b24',
      overlayOpacity: 75,
      alignment: 'left',
      order: banners.length + 1,
      startDate: '2026-01-01',
      endDate: '2027-12-31',
      active: true,
    };
    setEditingBanner(created);
  }

  function handleSaveBanner() {
    if (!editingBanner) return;
    const clean: ManagedBanner = {
      ...editingBanner,
      ctaHref: sanitizeHref(editingBanner.ctaHref),
    };
    const exists = banners.some((b) => b.id === clean.id);
    const next = exists
      ? banners.map((b) => (b.id === clean.id ? clean : b))
      : [...banners, clean];
    onChangeBanners(next);
    setEditingBanner(null);
  }

  function handleDuplicate(banner: ManagedBanner) {
    const copy: ManagedBanner = {
      ...banner,
      id: `banner-${Date.now()}`,
      title: `${banner.title} (Cópia)`,
      order: banners.length + 1,
      active: false,
    };
    onChangeBanners([...banners, copy]);
  }

  function applyTargetChoice(targetType: BannerTargetType, value: string) {
    if (!editingBanner) return;
    let href = editingBanner.ctaHref;
    if (targetType === 'offers') href = '/ofertas';
    else if (targetType === 'category' && value) href = `/produtos?categoria=${value}`;
    else if (targetType === 'product' && value) href = `/produto/${value}`;
    else if (targetType === 'page' && value) href = `/pagina/${value}`;
    else if (targetType === 'campaign') {
      const camp = campaigns.find((c) => c.id === value);
      href = camp?.targetLink || '/ofertas';
    } else if (targetType === 'external') {
      href = value;
    }

    setEditingBanner({
      ...editingBanner,
      targetType,
      targetValue: value,
      ctaHref: sanitizeHref(href),
    });
  }

  function handleMediaPick(asset: MediaAssetRecord) {
    if (!editingBanner || !pickerSlot) return;
    setEditingBanner({
      ...editingBanner,
      [pickerSlot]: asset.urlOrData,
      imageAlt: editingBanner.imageAlt || asset.altText,
    });
    setPickerSlot(null);
  }

  return (
    <div className="space-y-6">
      {/* Controles globais do carrossel Hero */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sliders size={17} className="text-brand-800" />
          <h3 className="text-base font-extrabold text-stone-900">
            Comportamento do Carrossel Principal (Hero)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
            <input
              type="checkbox"
              checked={carousel.autoplay}
              onChange={(e) =>
                onChangeCarousel({ ...carousel, autoplay: e.target.checked })
              }
              className="accent-brand-900"
            />
            <span className="text-xs font-bold text-stone-800">Autoplay ativo</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
            <input
              type="checkbox"
              checked={carousel.pauseOnHover}
              onChange={(e) =>
                onChangeCarousel({ ...carousel, pauseOnHover: e.target.checked })
              }
              className="accent-brand-900"
            />
            <span className="text-xs font-bold text-stone-800">
              Pausar ao passar o mouse
            </span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
            <input
              type="checkbox"
              checked={carousel.showArrows}
              onChange={(e) =>
                onChangeCarousel({ ...carousel, showArrows: e.target.checked })
              }
              className="accent-brand-900"
            />
            <span className="text-xs font-bold text-stone-800">Exibir setas</span>
          </label>
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
            <input
              type="checkbox"
              checked={carousel.showDots}
              onChange={(e) =>
                onChangeCarousel({ ...carousel, showDots: e.target.checked })
              }
              className="accent-brand-900"
            />
            <span className="text-xs font-bold text-stone-800">
              Exibir indicadores
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Tempo de Troca ({(carousel.intervalMs / 1000).toFixed(1)}s)
            </label>
            <input
              type="range"
              min={3000}
              max={12000}
              step={500}
              value={carousel.intervalMs}
              onChange={(e) =>
                onChangeCarousel({
                  ...carousel,
                  intervalMs: Number(e.target.value),
                })
              }
              className="w-full accent-brand-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Tipo de Transição
            </label>
            <select
              value={carousel.transition}
              onChange={(e) =>
                onChangeCarousel({
                  ...carousel,
                  transition: e.target.value as 'fade' | 'slide',
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value="fade">Fade Suave (Padrão)</option>
              <option value="slide">Slide Horizontal</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer self-end">
            <input
              type="checkbox"
              checked={carousel.respectReducedMotion}
              onChange={(e) =>
                onChangeCarousel({
                  ...carousel,
                  respectReducedMotion: e.target.checked,
                })
              }
              className="accent-brand-900"
            />
            <span className="text-xs font-bold text-stone-800">
              Respeitar prefers-reduced-motion
            </span>
          </label>
        </div>
      </div>

      {/* Listagem de Banners */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              Banners da Loja ({sortedBanners.length})
            </h3>
            <p className="text-xs text-stone-500">
              Cadastre banners responsivos e vincule diretamente a produtos, categorias ou campanhas ativas.
            </p>
          </div>
          <button
            type="button"
            onClick={createNewBanner}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={14} />
            Novo Banner
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedBanners.map((banner) => (
            <article
              key={banner.id}
              className="rounded-2xl border border-stone-200 overflow-hidden bg-stone-50/50 flex flex-col"
            >
              <div className="h-36 bg-stone-200 relative overflow-hidden">
                {banner.desktopImage && (
                  <img
                    src={banner.desktopImage}
                    alt={banner.imageAlt}
                    className="w-full h-full object-cover"
                  />
                )}
                <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-stone-900/80 text-white text-[10px] font-bold">
                  {POSITION_LABELS[banner.position]} • Ordem #{banner.order}
                </span>
                <span
                  className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    banner.active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-500 text-white'
                  }`}
                >
                  {banner.active ? 'Ativo' : 'Inativo'}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-white">
                <div>
                  <h4 className="text-sm font-extrabold text-stone-900">
                    {banner.title}
                  </h4>
                  <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">
                    {banner.titleLine1} {banner.titleLine2} — {banner.subtitle}
                  </p>
                  <p className="text-[11px] text-stone-400 mt-1.5 font-mono">
                    Destino: {banner.ctaHref} • Vigência: {banner.startDate} até {banner.endDate}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => setEditingBanner(banner)}
                    className="flex-1 py-2 px-3 rounded-xl bg-brand-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 size={13} />
                    Editar Banner
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(banner)}
                    className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
                    title="Duplicar banner"
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeBanners(banners.filter((b) => b.id !== banner.id))
                    }
                    className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Excluir banner"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Modal Editor de Banner */}
      {editingBanner && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Editor de Banner
              </h4>
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Nome Interno do Banner
                  </label>
                  <input
                    type="text"
                    value={editingBanner.title}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, title: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Posição
                  </label>
                  <select
                    value={editingBanner.position}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        position: e.target.value as BannerPosition,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                  >
                    {Object.entries(POSITION_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Eyebrow (Sobretítulo)
                  </label>
                  <input
                    type="text"
                    value={editingBanner.eyebrow}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, eyebrow: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Título Linha 1
                  </label>
                  <input
                    type="text"
                    value={editingBanner.titleLine1}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, titleLine1: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Título Linha 2
                  </label>
                  <input
                    type="text"
                    value={editingBanner.titleLine2}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, titleLine2: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Subtítulo Comercial
                </label>
                <input
                  type="text"
                  value={editingBanner.subtitle}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, subtitle: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>

              {/* Imagens responsivas */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
                {(
                  [
                    { key: 'desktopImage', label: 'Imagem Desktop' },
                    { key: 'tabletImage', label: 'Imagem Tablet' },
                    { key: 'mobileImage', label: 'Imagem Mobile' },
                  ] as const
                ).map((slot) => (
                  <div key={slot.key} className="space-y-2">
                    <p className="text-xs font-bold text-stone-800">{slot.label}</p>
                    <div className="h-20 rounded-xl bg-white border border-stone-200 overflow-hidden">
                      {editingBanner[slot.key] && (
                        <img
                          src={editingBanner[slot.key]}
                          alt={slot.label}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPickerSlot(slot.key)}
                      className="w-full py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-700 hover:bg-stone-100 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FolderOpen size={12} />
                      Escolher Mídia
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Texto Alternativo da Imagem (Alt)
                </label>
                <input
                  type="text"
                  value={editingBanner.imageAlt}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, imageAlt: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>

              {/* Destino do botão e vínculo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Texto do Botão (CTA)
                  </label>
                  <input
                    type="text"
                    value={editingBanner.ctaLabel}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, ctaLabel: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Vincular Destino a:
                  </label>
                  <select
                    value={editingBanner.targetType}
                    onChange={(e) =>
                      applyTargetChoice(
                        e.target.value as BannerTargetType,
                        editingBanner.targetValue
                      )
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                  >
                    <option value="offers">Página de Ofertas</option>
                    <option value="category">Categoria</option>
                    <option value="product">Produto Específico</option>
                    <option value="campaign">Campanha Promocional</option>
                    <option value="page">Página Institucional</option>
                    <option value="external">URL Externa / Personalizada</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Selecionar Item / URL
                  </label>
                  {editingBanner.targetType === 'category' ? (
                    <select
                      value={editingBanner.targetValue}
                      onChange={(e) => applyTargetChoice('category', e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="">Selecione categoria...</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : editingBanner.targetType === 'product' ? (
                    <select
                      value={editingBanner.targetValue}
                      onChange={(e) => applyTargetChoice('product', e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="">Selecione produto...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.slug}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  ) : editingBanner.targetType === 'campaign' ? (
                    <select
                      value={editingBanner.targetValue}
                      onChange={(e) => applyTargetChoice('campaign', e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="">Selecione campanha...</option>
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : editingBanner.targetType === 'page' ? (
                    <select
                      value={editingBanner.targetValue}
                      onChange={(e) => applyTargetChoice('page', e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="">Selecione página...</option>
                      {pages.map((p) => (
                        <option key={p.id} value={p.slug}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={editingBanner.ctaHref}
                      onChange={(e) =>
                        setEditingBanner({
                          ...editingBanner,
                          ctaHref: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-mono"
                    />
                  )}
                </div>
              </div>

              {/* Selo circular + Datas + Status */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Selo Desconto (ex: 50%)
                  </label>
                  <input
                    type="text"
                    value={editingBanner.discountValue}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        discountValue: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Início
                  </label>
                  <input
                    type="date"
                    value={editingBanner.startDate}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        startDate: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Término
                  </label>
                  <input
                    type="date"
                    value={editingBanner.endDate}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        endDate: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Ordem & Status
                  </label>
                  <div className="flex items-center gap-2 h-10">
                    <input
                      type="number"
                      min={1}
                      value={editingBanner.order}
                      onChange={(e) =>
                        setEditingBanner({
                          ...editingBanner,
                          order: Number(e.target.value) || 1,
                        })
                      }
                      className="w-16 h-10 px-2 rounded-xl border border-stone-200 text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold">
                      <input
                        type="checkbox"
                        checked={editingBanner.active}
                        onChange={(e) =>
                          setEditingBanner({
                            ...editingBanner,
                            active: e.target.checked,
                          })
                        }
                        className="accent-brand-900"
                      />
                      Ativo
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-stone-200 flex justify-end gap-2 bg-stone-50">
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveBanner}
                className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Salvar Banner
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerSlot !== null}
        defaultFolder="Banners"
        onClose={() => setPickerSlot(null)}
        onSelect={handleMediaPick}
      />
    </div>
  );
}
