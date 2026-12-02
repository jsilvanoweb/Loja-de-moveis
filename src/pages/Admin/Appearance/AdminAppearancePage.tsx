import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  FileImage,
  Globe,
  Grid,
  Image,
  LayoutDashboard,
  LayoutGrid,
  Menu,
  MessageSquareQuote,
  Paintbrush,
  Palette,
  PanelBottom,
  PanelTop,
  RotateCcw,
  Save,
  Sparkles,
  Store,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import {
  useAppearanceMutations,
  useCustomerReviewsQuery,
  useDraftAppearanceQuery,
  useInstitutionalPagesQuery,
  useMediaLibraryQuery,
  usePublishedAppearanceQuery,
} from '../../../hooks/useAppearance';
import { AppearanceService } from '../../../services/appearanceService';
import { useToast } from '../../../contexts/ToastContext';
import type {
  AppearanceSectionTab,
  StoreAppearanceConfig,
} from '../../../types/appearance';
import { AppearanceDashboard } from '../../../components/admin/appearance/AppearanceDashboard';
import { HomePageBuilder } from '../../../components/admin/appearance/HomePageBuilder';
import { BrandSettings } from '../../../components/admin/appearance/BrandSettings';
import { ColorSettings } from '../../../components/admin/appearance/ColorSettings';
import { HeaderSettings } from '../../../components/admin/appearance/HeaderSettings';
import { MenuBuilder } from '../../../components/admin/appearance/MenuBuilder';
import { BannerManagement } from '../../../components/admin/appearance/BannerManagement';
import { ShowcaseManagement } from '../../../components/admin/appearance/ShowcaseManagement';
import { FooterNewsletterSocialSettings } from '../../../components/admin/appearance/FooterNewsletterSocialSettings';
import { PageManagement } from '../../../components/admin/appearance/PageManagement';
import { TestimonialsManagement } from '../../../components/admin/appearance/TestimonialsManagement';
import { MediaLibrary } from '../../../components/admin/appearance/MediaLibrary';
import { SEOSettings } from '../../../components/admin/appearance/SEOSettings';
import { ThemeManagement } from '../../../components/admin/appearance/ThemeManagement';
import { ResponsivePreview } from '../../../components/admin/appearance/ResponsivePreview';

interface AdminAppearancePageProps {
  defaultTab?: AppearanceSectionTab;
}

const APPEARANCE_TABS: {
  id: AppearanceSectionTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'home-editor', label: 'Editor da Home', icon: LayoutGrid },
  { id: 'identity', label: 'Identidade visual', icon: Store },
  { id: 'logos', label: 'Logotipo e favicon', icon: Sparkles },
  { id: 'colors-typography', label: 'Cores e tipografia', icon: Palette },
  { id: 'header', label: 'Cabeçalho', icon: PanelTop },
  { id: 'menus', label: 'Menus de navegação', icon: Menu },
  { id: 'banners', label: 'Banners', icon: Image },
  { id: 'sections', label: 'Seções da Home', icon: Paintbrush },
  { id: 'showcases', label: 'Vitrines de produtos', icon: Grid },
  { id: 'footer', label: 'Rodapé & Newsletter', icon: PanelBottom },
  { id: 'pages', label: 'Páginas institucionais', icon: BookOpen },
  { id: 'testimonials', label: 'Avaliações e depoimentos', icon: MessageSquareQuote },
  { id: 'media', label: 'Biblioteca de imagens', icon: FileImage },
  { id: 'seo', label: 'SEO', icon: Globe },
  { id: 'themes', label: 'Temas & Versões', icon: Sparkles },
  { id: 'preview', label: 'Pré-visualização', icon: Eye },
];

export function AdminAppearancePage({
  defaultTab = 'overview',
}: AdminAppearancePageProps) {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('secao') as AppearanceSectionTab | null;
  const activeTab: AppearanceSectionTab =
    urlTab && APPEARANCE_TABS.some((t) => t.id === urlTab) ? urlTab : defaultTab;

  const { data: draft } = useDraftAppearanceQuery();
  const { data: published } = usePublishedAppearanceQuery();
  const { data: mediaAssets = [] } = useMediaLibraryQuery();
  const { data: pages = [] } = useInstitutionalPagesQuery();
  const { data: reviews = [] } = useCustomerReviewsQuery();

  const {
    saveDraftMutation,
    publishMutation,
    discardMutation,
    resetDefaultMutation,
    applyStylePresetMutation,
  } = useAppearanceMutations();

  const [publishSummary, setPublishSummary] = useState('');
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);

  const hasPendingChanges = Boolean(
    draft && published && JSON.stringify(draft) !== JSON.stringify(published)
  );

  // Mantém a URL sincronizada apenas quando usuário alterna abas
  function handleSelectTab(tab: AppearanceSectionTab) {
    setSearchParams({ secao: tab });
  }

  // Fallback seguro se ainda carregando
  useEffect(() => {
    if (!draft) {
      AppearanceService.getDraftConfig();
    }
  }, [draft]);

  if (!draft || !published) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-stone-200 text-center text-sm text-stone-500">
        Carregando estúdio de Aparência da Loja...
      </div>
    );
  }

  function updateDraft(next: StoreAppearanceConfig) {
    saveDraftMutation.mutate(next);
  }

  async function handleConfirmPublish() {
    await publishMutation.mutateAsync(
      publishSummary.trim() || 'Atualização visual da vitrine MeuLar Móveis'
    );
    setConfirmPublishOpen(false);
    setPublishSummary('');
    showToast('Alterações publicadas na vitrine pública com sucesso!', 'success');
  }

  async function handleDiscard() {
    await discardMutation.mutateAsync();
    showToast('Alterações de rascunho descartadas. Mantida a versão publicada.', 'info');
  }

  async function handleResetDefault() {
    await resetDefaultMutation.mutateAsync();
    showToast('Padrão visual MeuLar restaurado no Rascunho.', 'info');
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho fixo do Estúdio com barra Rascunho vs Publicado */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-stone-900">
                Aparência da Loja & Identidade Visual
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  hasPendingChanges
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {hasPendingChanges ? 'Rascunho não publicado' : 'Vitrine Sincronizada'}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Todas as edições são salvas em rascunho automaticamente. A loja pública (`/`) só muda quando você clicar em Publicar Alterações.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateDraft({ ...draft })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <Save size={14} />
              Salvar Rascunho
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('preview')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <Eye size={14} />
              Pré-visualizar
            </button>

            {hasPendingChanges && (
              <button
                type="button"
                onClick={handleDiscard}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 text-xs font-bold text-amber-800 hover:bg-amber-50 cursor-pointer"
              >
                <XCircle size={14} />
                Descartar
              </button>
            )}

            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 hover:bg-stone-50 cursor-pointer"
              title="Restaurar configuração original no Rascunho"
            >
              <RotateCcw size={14} />
              Padrão
            </button>

            <button
              type="button"
              onClick={() => setConfirmPublishOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <UploadCloud size={15} />
              Publicar Alterações
            </button>
          </div>
        </div>

        {/* Barra de submenus horizontais (17 abas) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-stone-100">
          {APPEARANCE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-brand-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo ativo */}
      {activeTab === 'overview' && (
        <AppearanceDashboard
          draft={draft}
          published={published}
          hasPendingChanges={hasPendingChanges}
          mediaCount={mediaAssets.length}
          pagesCount={pages.length}
          reviewsCount={reviews.length}
          onNavigateTab={handleSelectTab}
        />
      )}

      {(activeTab === 'home-editor' || activeTab === 'sections') && (
        <HomePageBuilder
          config={draft}
          mode={activeTab === 'home-editor' ? 'builder' : 'sections-list'}
          onChangeSections={(sections) => updateDraft({ ...draft, sections })}
        />
      )}

      {(activeTab === 'identity' || activeTab === 'logos') && (
        <BrandSettings
          brand={draft.brand}
          sectionMode={activeTab === 'identity' ? 'identity' : 'logos'}
          onChange={(brand) => updateDraft({ ...draft, brand })}
        />
      )}

      {activeTab === 'colors-typography' && (
        <ColorSettings
          colors={draft.colors}
          typography={draft.typography}
          layout={draft.layout}
          onChangeColors={(colors) => updateDraft({ ...draft, colors })}
          onChangeTypography={(typography) => updateDraft({ ...draft, typography })}
          onChangeLayout={(layout) => updateDraft({ ...draft, layout })}
          onApplyStylePreset={(preset) => applyStylePresetMutation.mutate(preset)}
        />
      )}

      {activeTab === 'header' && (
        <HeaderSettings
          header={draft.header}
          onChange={(header) => updateDraft({ ...draft, header })}
        />
      )}

      {activeTab === 'menus' && (
        <MenuBuilder
          menus={draft.menus}
          onChange={(menus) => updateDraft({ ...draft, menus })}
        />
      )}

      {activeTab === 'banners' && (
        <BannerManagement
          banners={draft.banners}
          carousel={draft.heroCarousel}
          onChangeBanners={(banners) => updateDraft({ ...draft, banners })}
          onChangeCarousel={(heroCarousel) => updateDraft({ ...draft, heroCarousel })}
        />
      )}

      {activeTab === 'showcases' && (
        <ShowcaseManagement
          showcases={draft.showcases}
          onChange={(showcases) => updateDraft({ ...draft, showcases })}
        />
      )}

      {activeTab === 'footer' && (
        <FooterNewsletterSocialSettings
          footer={draft.footer}
          social={draft.social}
          benefits={draft.benefits}
          onChangeFooter={(footer) => updateDraft({ ...draft, footer })}
          onChangeSocial={(social) => updateDraft({ ...draft, social })}
          onChangeBenefits={(benefits) => updateDraft({ ...draft, benefits })}
        />
      )}

      {activeTab === 'pages' && <PageManagement />}

      {activeTab === 'testimonials' && <TestimonialsManagement />}

      {activeTab === 'media' && <MediaLibrary />}

      {activeTab === 'seo' && (
        <SEOSettings
          seo={draft.seo}
          storeName={draft.brand.storeName}
          onChange={(seo) => updateDraft({ ...draft, seo })}
        />
      )}

      {activeTab === 'themes' && <ThemeManagement draft={draft} />}

      {activeTab === 'preview' && <ResponsivePreview config={draft} />}

      {/* Modal de Confirmação de Publicação */}
      {confirmPublishOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-brand-900">
              <CheckCircle2 size={22} />
              <h3 className="text-base font-extrabold">Publicar Alterações na Loja</h3>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Isso tornará o rascunho atual visível para todos os visitantes da vitrine pública (`/`). Uma nova versão será salva no histórico para restauração futura caso necessário.
            </p>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Descrição desta versão (opcional)
              </label>
              <input
                type="text"
                value={publishSummary}
                onChange={(e) => setPublishSummary(e.target.value)}
                placeholder="Ex: Novo banner de ofertas e ajuste na paleta"
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPublishOpen(false)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmPublish}
                className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-extrabold cursor-pointer"
              >
                Confirmar e Publicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
