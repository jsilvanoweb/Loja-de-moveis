import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Database,
  FileImage,
  Globe,
  Grid,
  Image,
  LayoutGrid,
  Menu,
  Palette,
  Paintbrush,
  Sparkles,
  Store,
} from 'lucide-react';
import { LARAVEL_APPEARANCE_CONTRACT } from '../../../data/appearanceSeed';
import type {
  AppearanceSectionTab,
  StoreAppearanceConfig,
} from '../../../types/appearance';

interface AppearanceDashboardProps {
  draft: StoreAppearanceConfig;
  published: StoreAppearanceConfig;
  hasPendingChanges: boolean;
  mediaCount: number;
  pagesCount: number;
  reviewsCount: number;
  onNavigateTab: (tab: AppearanceSectionTab) => void;
}

export function AppearanceDashboard({
  draft,
  published,
  hasPendingChanges,
  mediaCount,
  pagesCount,
  reviewsCount,
  onNavigateTab,
}: AppearanceDashboardProps) {
  const activeSections = draft.sections.filter((s) => s.enabled).length;
  const activeBanners = draft.banners.filter((b) => b.active).length;
  const activeShowcases = draft.showcases.filter((s) => s.active).length;

  const cards = [
    {
      label: 'Tema Ativo no Rascunho',
      value: draft.themeName.split('—')[0].trim(),
      helper: draft.layout.stylePreset.toUpperCase(),
      icon: Sparkles,
      accent: 'bg-brand-50 text-brand-900',
    },
    {
      label: 'Seções na Home',
      value: `${activeSections}/${draft.sections.length}`,
      helper: 'Blocos ativos ordenáveis',
      icon: LayoutGrid,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Banners Configurados',
      value: `${activeBanners}/${draft.banners.length}`,
      helper: 'Hero + promocionais ativos',
      icon: Image,
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Vitrines de Produtos',
      value: String(activeShowcases),
      helper: 'Regras de exibição dinâmica',
      icon: Grid,
      accent: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Páginas & Avaliações',
      value: `${pagesCount} págs • ${reviewsCount} aval.`,
      helper: 'Conteúdo institucional e prova social',
      icon: BookOpen,
      accent: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Biblioteca de Mídia',
      value: String(mediaCount),
      helper: 'Imagens indexadas (IndexedDB)',
      icon: FileImage,
      accent: 'bg-stone-100 text-stone-700',
    },
  ];

  const shortcuts: {
    tab: AppearanceSectionTab;
    title: string;
    desc: string;
    icon: typeof Paintbrush;
  }[] = [
    {
      tab: 'home-editor',
      title: 'Editor Visual da Home',
      desc: 'Arraste, adicione ou oculte seções com prévia interativa em tempo real.',
      icon: LayoutGrid,
    },
    {
      tab: 'colors-typography',
      title: 'Cores, Fontes e Estilo',
      desc: 'Configure as 14 cores da loja, tipografia, bordas e presets visuais.',
      icon: Palette,
    },
    {
      tab: 'banners',
      title: 'Banners & Carrossel Hero',
      desc: 'Gerencie slides desktop/mobile, selos de desconto e links de campanhas.',
      icon: Image,
    },
    {
      tab: 'menus',
      title: 'Menus & Cabeçalho',
      desc: 'Personalize o menu superior, categorias, busca e ações rápidas.',
      icon: Menu,
    },
    {
      tab: 'identity',
      title: 'Marca, Logos e Favicon',
      desc: 'Atualize nome da loja, slogan, logotipos, dados institucionais e SEO.',
      icon: Store,
    },
    {
      tab: 'themes',
      title: 'Temas, Versões & JSON',
      desc: 'Aplique 4 temas completos, restaure versões publicadas ou exporte JSON.',
      icon: Globe,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Status Banner Rascunho vs Publicado */}
      <div
        className={`rounded-2xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          hasPendingChanges
            ? 'bg-amber-50 border-amber-200 text-amber-950'
            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-start gap-3">
          {hasPendingChanges ? (
            <Clock className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
          )}
          <div>
            <p className="text-sm font-extrabold">
              {hasPendingChanges
                ? 'Existem alterações em Rascunho aguardando publicação'
                : 'Vitrine Pública sincronizada com a última configuração'}
            </p>
            <p className="text-xs opacity-80 mt-0.5">
              Última publicação em{' '}
              {new Date(published.updatedAt).toLocaleString('pt-BR')} • O Painel Administrativo mantém seu tema próprio protegido.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('preview')}
            className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-800 hover:bg-stone-50 cursor-pointer"
          >
            Pré-visualizar Loja
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('home-editor')}
            className="px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Abrir Editor da Home</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Cards KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-semibold text-stone-500">{card.label}</p>
                <p className="text-xl font-extrabold text-stone-900 mt-1">{card.value}</p>
                <p className="text-[11px] text-stone-400 mt-0.5">{card.helper}</p>
              </div>
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.accent}`}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Atalhos rápidos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {shortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigateTab(item.tab)}
              className="text-left bg-white rounded-2xl border border-stone-200 hover:border-brand-700 p-5 shadow-xs hover:shadow-md transition-all group cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-900 flex items-center justify-center mb-3 group-hover:bg-brand-900 group-hover:text-white transition-colors">
                <Icon size={18} />
              </div>
              <h4 className="text-sm font-extrabold text-stone-900">{item.title}</h4>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">{item.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Preparação Laravel + MySQL 8.4 */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
        <div className="flex items-center gap-2 text-stone-900">
          <Database size={17} className="text-brand-800" />
          <h4 className="text-sm font-extrabold">
            Contrato Estrutural Preparado para Laravel API + MySQL 8.4
          </h4>
        </div>
        <p className="text-xs text-stone-500">
          Nesta etapa frontend, as configurações de rascunho/publicação, versões e mídia ficam isoladas nos serviços desacoplados, prontas para persistência via API REST:
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 space-y-1 font-mono text-stone-700">
            <p className="font-sans font-bold text-stone-800 mb-1">Endpoints Previstos</p>
            {Object.values(LARAVEL_APPEARANCE_CONTRACT.endpoints).map((ep) => (
              <p key={ep}>{ep}</p>
            ))}
          </div>
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 space-y-1 font-mono text-stone-700">
            <p className="font-sans font-bold text-stone-800 mb-1">Tabelas MySQL 8.4 Previstas</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {LARAVEL_APPEARANCE_CONTRACT.tables.map((tbl) => (
                <span
                  key={tbl}
                  className="px-2 py-0.5 rounded-md bg-white border border-stone-200"
                >
                  {tbl}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
