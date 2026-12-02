import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  ChevronDown,
  Clock,
  CreditCard,
  Headphones,
  Instagram,
  Mail,
  Play,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import type { Category, HeroSlide, Product, PromoBannerData, Testimonial } from '../../types';
import type {
  HomeSectionConfig,
  ProductShowcaseConfig,
  StoreAppearanceConfig,
} from '../../types/appearance';
import { AppearanceService, sanitizeHref } from '../../services/appearanceService';
import { ContentService } from '../../services/contentService';
import { useCampaignsQuery } from '../../hooks/usePromotions';
import { useToast } from '../../contexts/ToastContext';
import { HeroBanner } from '../banners/HeroBanner';
import { PromoBanner } from '../banners/PromoBanner';
import { CategoriesSection } from '../categories/CategoriesSection';
import { FeaturedProductsSection } from '../products/FeaturedProductsSection';
import { ProductCard } from '../products/ProductCard';
import { HomePromotionsStrip } from '../promotions/HomePromotionsStrip';
import { TestimonialsSection } from '../common/TestimonialsSection';
import { isValidEmail } from '../../utils/formatters';

interface SectionRendererProps {
  section: HomeSectionConfig;
  config: StoreAppearanceConfig;
  categories: Category[];
  products: Product[];
  testimonials: Testimonial[];
  editorMode?: boolean;
  isSelected?: boolean;
  onSelectSection?: (sectionId: string) => void;
}

const SPACING_CLASSES = {
  none: '',
  sm: 'py-2 sm:py-3',
  md: 'py-4 sm:py-6',
  lg: 'py-8 sm:py-10',
};

const BENEFIT_ICONS = {
  shield: ShieldCheck,
  card: CreditCard,
  truck: Truck,
  headphones: Headphones,
  award: Award,
  sparkles: Sparkles,
};

function resolveShowcaseProducts(
  showcase: ProductShowcaseConfig | undefined,
  products: Product[],
  modeFallback: HomeSectionConfig['type']
): Product[] {
  const activeProducts = products.filter((p) => p.status === 'active');
  let list = [...activeProducts];

  if (showcase) {
    switch (showcase.selectionMode) {
      case 'manual':
        if (showcase.productIds && showcase.productIds.length > 0) {
          const set = new Set(showcase.productIds);
          list = list.filter((p) => set.has(p.id));
        }
        break;
      case 'category':
        if (showcase.categorySlug) {
          list = list.filter((p) => p.categorySlug === showcase.categorySlug);
        }
        break;
      case 'subcategory':
        if (showcase.subcategory) {
          const sub = showcase.subcategory.toLowerCase();
          list = list.filter((p) => p.subcategory.toLowerCase() === sub);
        }
        break;
      case 'brand':
        if (showcase.brandName) {
          const brand = showcase.brandName.toLowerCase();
          list = list.filter((p) => p.brand.toLowerCase().includes(brand));
        }
        break;
      case 'launches':
        list = list.filter((p) => p.isLaunch);
        break;
      case 'best_sellers':
        list = [...list].sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating);
        break;
      case 'promotions':
      case 'active_campaign':
        list = list.filter((p) => p.isPromotion || p.discountPercent > 0);
        break;
      case 'price_range':
        list = list.filter(
          (p) =>
            (showcase.minPrice == null || p.price >= showcase.minPrice) &&
            (showcase.maxPrice == null || p.price <= showcase.maxPrice)
        );
        break;
      case 'featured':
      default:
        list = list.filter((p) => p.featured);
        break;
    }
    return list.slice(0, showcase.limit || 8);
  }

  switch (modeFallback) {
    case 'flash_offers':
      return list.filter((p) => p.isPromotion || p.discountPercent > 0).slice(0, 8);
    case 'launches_grid':
      return list.filter((p) => p.isLaunch).slice(0, 8);
    case 'best_sellers':
      return [...list]
        .sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating)
        .slice(0, 8);
    case 'recommended_products':
      return [...list].slice(0, 4);
    default:
      return list.filter((p) => p.featured).slice(0, 8);
  }
}

export function SectionRenderer({
  section,
  config,
  categories,
  products,
  testimonials,
  editorMode = false,
  isSelected = false,
  onSelectSection,
}: SectionRendererProps) {
  const { showToast } = useToast();
  const { data: campaigns = [] } = useCampaignsQuery();
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    section.faqItems?.[0]?.id ?? null
  );
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterFeedback, setNewsletterFeedback] = useState<string | null>(null);

  if (!section.enabled && !editorMode) return null;

  const visDesktop = section.visibility?.desktop ?? true;
  const visTablet = section.visibility?.tablet ?? true;
  const visMobile = section.visibility?.mobile ?? true;

  const visibilityClass = [
    visMobile ? 'block' : 'hidden',
    visTablet ? 'md:block' : 'md:hidden',
    visDesktop ? 'lg:block' : 'lg:hidden',
  ].join(' ');

  const alignmentClass =
    section.alignment === 'center'
      ? 'text-center items-center'
      : section.alignment === 'right'
        ? 'text-right items-end'
        : 'text-left items-start';

  const containerStyle = {
    backgroundColor: section.backgroundColor || undefined,
    color: section.textColor || undefined,
  };

  function handleSectionWrapperClick(e: React.MouseEvent) {
    if (!editorMode || !onSelectSection) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectSection(section.id);
  }

  function renderInnerContent() {
    switch (section.type) {
      case 'hero_banner': {
        const heroBanners = AppearanceService.resolveActiveBanners(
          config.banners,
          'hero'
        );
        const slides: HeroSlide[] = heroBanners.map((b) => ({
          id: b.id,
          eyebrow: b.eyebrow,
          titleLine1: b.titleLine1,
          titleLine2: b.titleLine2,
          subtitle: b.subtitle,
          ctaLabel: b.ctaLabel,
          ctaHref: sanitizeHref(b.ctaHref),
          discountPrefix: b.discountPrefix,
          discountValue: b.discountValue,
          discountSuffix: b.discountSuffix,
          image: b.desktopImage,
          imageAlt: b.imageAlt,
        }));
        return <HeroBanner slides={slides} />;
      }

      case 'benefits_bar': {
        const activeBenefits = [...config.benefits]
          .filter((b) => b.active)
          .sort((a, b) => a.order - b.order);
        if (activeBenefits.length === 0) return null;
        return (
          <section className="max-w-7xl mx-auto px-4">
            <div className="bg-white rounded-2xl shadow-sm border border-stone-200/80 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-stone-200/80">
              {activeBenefits.map((benefit) => {
                const Icon = BENEFIT_ICONS[benefit.icon] ?? ShieldCheck;
                return (
                  <div
                    key={benefit.id}
                    className="flex flex-col items-center text-center px-4 py-4 sm:py-5"
                  >
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-brand-50 text-brand-900 flex items-center justify-center mb-2.5">
                      <Icon size={28} strokeWidth={2.1} />
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-stone-900">
                      {benefit.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5">
                      {benefit.subtitle}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      case 'featured_categories': {
        return <CategoriesSection categories={categories} />;
      }

      case 'featured_products':
      case 'flash_offers':
      case 'launches_grid':
      case 'best_sellers':
      case 'recommended_products': {
        const linkedShowcase = config.showcases.find(
          (s) => s.id === section.showcaseId
        );
        const list = resolveShowcaseProducts(linkedShowcase, products, section.type);
        if (section.type === 'featured_products' && !linkedShowcase?.layout?.includes('grid')) {
          return <FeaturedProductsSection products={list} />;
        }
        const cols = linkedShowcase?.columns ?? 4;
        const gridColsClass =
          cols === 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : cols === 3
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : cols === 5
                ? 'grid-cols-1 sm:grid-cols-3 lg:grid-cols-5'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
        return (
          <section className="max-w-7xl mx-auto px-4">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                {section.eyebrow && (
                  <span className="text-[11px] font-bold uppercase tracking-widest text-brand-700">
                    {section.eyebrow}
                  </span>
                )}
                <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900">
                  {linkedShowcase?.title || section.title}
                </h2>
                {(linkedShowcase?.subtitle || section.subtitle) && (
                  <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                    {linkedShowcase?.subtitle || section.subtitle}
                  </p>
                )}
              </div>
              <Link
                to={sanitizeHref(linkedShowcase?.ctaHref || section.ctaHref || '/produtos')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-900 hover:text-brand-700"
              >
                <span>{linkedShowcase?.ctaLabel || section.ctaLabel || 'Ver todos'}</span>
                <ArrowRight size={15} />
              </Link>
            </div>
            {list.length > 0 ? (
              <div className={`grid ${gridColsClass} gap-5`}>
                {list.map((prod) => (
                  <ProductCard key={prod.id} product={prod} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 p-8 text-center text-xs text-stone-500">
                Nenhum produto encontrado para o critério desta vitrine.
              </div>
            )}
          </section>
        );
      }

      case 'active_campaign_banner': {
        return <HomePromotionsStrip />;
      }

      case 'secondary_banner': {
        const secondaryBanners = AppearanceService.resolveActiveBanners(
          config.banners,
          'secondary'
        );
        const selectedBanner =
          secondaryBanners.find((b) => b.id === section.bannerId) ?? secondaryBanners[0];
        if (!selectedBanner) return null;
        const promo: PromoBannerData = {
          id: selectedBanner.id,
          title: selectedBanner.titleLine1 || selectedBanner.title,
          subtitle: selectedBanner.subtitle,
          ctaLabel: selectedBanner.ctaLabel,
          ctaHref: sanitizeHref(selectedBanner.ctaHref),
          sideTitle: selectedBanner.sideTitle || 'Seu lar do seu jeito',
          sideSubtitle:
            selectedBanner.sideSubtitle ||
            'Qualidade, beleza e conforto em um só lugar.',
          image: selectedBanner.desktopImage,
          imageAlt: selectedBanner.imageAlt,
        };
        return <PromoBanner banner={promo} />;
      }

      case 'testimonials': {
        return <TestimonialsSection testimonials={testimonials} />;
      }

      case 'collection_showcase':
      case 'environment_gallery':
      case 'instagram_feed':
      case 'custom_cards': {
        const items =
          section.collectionItems && section.collectionItems.length > 0
            ? section.collectionItems
            : categories.slice(0, 3).map((c) => ({
                id: c.id,
                title: c.name,
                subtitle: c.description,
                image: c.image,
                href: `/produtos?categoria=${c.slug}`,
                tag: section.type === 'instagram_feed' ? '@meularmoveis' : 'Coleção',
              }));

        return (
          <section className="max-w-7xl mx-auto px-4">
            <div className={`flex flex-col ${alignmentClass} mb-6`}>
              {section.eyebrow && (
                <span className="text-[11px] font-bold uppercase tracking-widest text-brand-700 mb-1">
                  {section.eyebrow}
                </span>
              )}
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 flex items-center gap-2">
                {section.type === 'instagram_feed' && (
                  <Instagram size={20} className="text-brand-800" />
                )}
                <span>{section.title}</span>
              </h2>
              {section.subtitle && (
                <p className="text-xs sm:text-sm text-stone-500 mt-1">
                  {section.subtitle}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {items.map((item) => (
                <Link
                  key={item.id}
                  to={sanitizeHref(item.href)}
                  className="group relative rounded-2xl overflow-hidden border border-stone-200/80 bg-white shadow-xs hover:shadow-md transition-all"
                >
                  <div className="aspect-[16/10] bg-stone-100 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4">
                    {item.tag && (
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-brand-800 bg-brand-50 px-2.5 py-0.5 rounded-full mb-1.5">
                        {item.tag}
                      </span>
                    )}
                    <h3 className="text-sm font-extrabold text-stone-900">{item.title}</h3>
                    {item.subtitle && (
                      <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      }

      case 'brand_story':
      case 'institutional_text':
      case 'video_banner': {
        const heroFallback = config.banners[0]?.desktopImage;
        const img = section.image || heroFallback;
        return (
          <section className="max-w-7xl mx-auto px-4">
            <div className="rounded-3xl bg-white border border-stone-200/80 shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              {img && (
                <div className="lg:col-span-5 relative min-h-[220px] bg-stone-100">
                  <img
                    src={img}
                    alt={section.imageAlt || section.title}
                    className="w-full h-full object-cover"
                  />
                  {section.type === 'video_banner' && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <span className="w-14 h-14 rounded-full bg-white/95 text-brand-900 flex items-center justify-center shadow-lg">
                        <Play size={22} className="ml-0.5" />
                      </span>
                    </div>
                  )}
                </div>
              )}
              <div
                className={`${img ? 'lg:col-span-7' : 'lg:col-span-12'} p-7 sm:p-10 flex flex-col justify-center ${alignmentClass}`}
              >
                {section.eyebrow && (
                  <span className="text-[11px] font-bold uppercase tracking-widest text-brand-700 mb-2">
                    {section.eyebrow}
                  </span>
                )}
                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 leading-tight">
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="mt-2 text-sm sm:text-base text-stone-600 leading-relaxed">
                    {section.subtitle}
                  </p>
                )}
                {section.bodyText && (
                  <p className="mt-3 text-xs sm:text-sm text-stone-500 leading-relaxed">
                    {section.bodyText}
                  </p>
                )}
                {section.ctaLabel && (
                  <Link
                    to={sanitizeHref(section.ctaHref || '/pagina/sobre-nos')}
                    className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-brand-900 text-white text-xs sm:text-sm font-bold hover:bg-brand-800 transition-colors"
                  >
                    <span>{section.ctaLabel}</span>
                    <ArrowRight size={15} />
                  </Link>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'brands_partners': {
        const defaultBrands =
          section.badges && section.badges.length > 0
            ? section.badges
            : [
                'MeuLar Atelier',
                'Madeira Nobre Sul',
                'Linho & Trama',
                'Studio Design BR',
                'EcoFlorest Certificada',
              ];
        return (
          <section className="max-w-7xl mx-auto px-4">
            <div className="rounded-2xl bg-white border border-stone-200/80 p-6 sm:p-8 text-center">
              <h2 className="text-lg font-extrabold text-stone-900">{section.title}</h2>
              {section.subtitle && (
                <p className="text-xs text-stone-500 mt-1">{section.subtitle}</p>
              )}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                {defaultBrands.map((brand) => (
                  <span
                    key={brand}
                    className="px-4 py-2 rounded-xl bg-stone-50 border border-stone-200 text-xs font-bold text-stone-700 tracking-wide"
                  >
                    {brand}
                  </span>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'faq': {
        const faqs =
          section.faqItems && section.faqItems.length > 0
            ? section.faqItems
            : [
                {
                  id: 'faq-1',
                  question: 'Qual o prazo médio de entrega para móveis?',
                  answer:
                    'O prazo varia conforme a região e pode ser simulado diretamente na página do produto ou no carrinho antes de concluir o pedido.',
                },
                {
                  id: 'faq-2',
                  question: 'Os produtos possuem garantia de fábrica?',
                  answer:
                    'Sim, todos os itens possuem garantia estrutural contra defeitos de fabricação e suporte pós-venda especializado.',
                },
                {
                  id: 'faq-3',
                  question: 'Como acompanho meu pedido após a compra?',
                  answer:
                    'Basta acessar a página Rastrear Pedido com o código do seu pedido para conferir todas as etapas logísticas.',
                },
              ];

        return (
          <section className="max-w-4xl mx-auto px-4">
            <div className="text-center mb-6">
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900">
                {section.title}
              </h2>
              {section.subtitle && (
                <p className="text-xs sm:text-sm text-stone-500 mt-1">
                  {section.subtitle}
                </p>
              )}
            </div>
            <div className="space-y-2.5">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="rounded-2xl bg-white border border-stone-200/80 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-5 py-4 flex items-center justify-between text-left gap-3 cursor-pointer"
                    >
                      <span className="text-sm font-bold text-stone-900">
                        {faq.question}
                      </span>
                      <ChevronDown
                        size={17}
                        className={`text-stone-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100 pt-3">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      case 'countdown_banner': {
        const activeCamp = campaigns.find((c) => c.status === 'active');
        return (
          <section className="max-w-7xl mx-auto px-4">
            <div className="rounded-3xl bg-brand-950 text-white p-7 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
              <div className="space-y-2 max-w-xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/20 text-gold-400 text-[11px] font-bold uppercase tracking-wider">
                  <Clock size={13} />
                  Tempo Limitado
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  {section.title || activeCamp?.commercialTitle || 'Oferta Especial'}
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100/85">
                  {section.subtitle || activeCamp?.subtitle}
                </p>
              </div>
              <Link
                to={sanitizeHref(section.ctaHref || '/ofertas')}
                className="px-7 py-3 rounded-full bg-gold-500 hover:bg-gold-400 text-brand-950 font-extrabold text-sm inline-flex items-center gap-2 shrink-0 transition-colors"
              >
                <Tag size={16} />
                <span>{section.ctaLabel || 'Aproveitar Oferta'}</span>
              </Link>
            </div>
          </section>
        );
      }

      case 'call_to_action': {
        return (
          <section className="max-w-7xl mx-auto px-4">
            <div className="rounded-3xl bg-brand-900 text-white p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className={`space-y-1.5 flex flex-col ${alignmentClass}`}>
                <h2 className="text-xl sm:text-2xl font-extrabold">{section.title}</h2>
                {section.subtitle && (
                  <p className="text-xs sm:text-sm text-emerald-100/85">
                    {section.subtitle}
                  </p>
                )}
              </div>
              <Link
                to={sanitizeHref(section.ctaHref || '/produtos')}
                className="px-7 py-3 rounded-full bg-gold-500 hover:bg-gold-400 text-brand-950 text-sm font-extrabold inline-flex items-center gap-2 shrink-0"
              >
                <span>{section.ctaLabel || 'Explorar Catálogo'}</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        );
      }

      case 'newsletter': {
        async function handleExtraNewsletter(e: FormEvent) {
          e.preventDefault();
          if (!isValidEmail(newsletterEmail)) {
            setNewsletterFeedback('Informe um e-mail válido.');
            return;
          }
          ContentService.addNewsletterSubscriber(
            newsletterEmail.trim(),
            'Seção Newsletter da Home'
          );
          setNewsletterEmail('');
          setNewsletterFeedback(config.footer.newsletterSuccessMessage);
          showToast('Cadastro demonstrativo salvo na lista de newsletter.', 'success');
        }

        return (
          <section className="max-w-7xl mx-auto px-4">
            <div className="rounded-3xl bg-white border border-stone-200/80 p-7 sm:p-9 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xs">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-900 flex items-center justify-center shrink-0">
                  <Mail size={22} />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-stone-900">
                    {section.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-500">{section.subtitle}</p>
                </div>
              </div>
              <form
                onSubmit={handleExtraNewsletter}
                className="w-full max-w-md flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => {
                    setNewsletterEmail(e.target.value);
                    setNewsletterFeedback(null);
                  }}
                  placeholder="seu@email.com"
                  className="flex-1 h-11 px-4 rounded-full border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-700"
                />
                <button
                  type="submit"
                  className="h-11 px-6 rounded-full bg-brand-900 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold shrink-0 cursor-pointer"
                >
                  {section.ctaLabel || 'Quero receber'}
                </button>
              </form>
              {newsletterFeedback && (
                <p className="text-xs font-semibold text-emerald-700">
                  {newsletterFeedback}
                </p>
              )}
            </div>
          </section>
        );
      }

      case 'visual_separator': {
        return (
          <div className="max-w-7xl mx-auto px-4 py-2">
            <div className="flex items-center gap-4">
              <div className="h-px bg-stone-200 flex-1" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-stone-400">
                {section.title || config.brand.storeName}
              </span>
              <div className="h-px bg-stone-200 flex-1" />
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  }

  return (
    <div
      style={containerStyle}
      onClick={handleSectionWrapperClick}
      className={`${visibilityClass} ${SPACING_CLASSES[section.spacing]} ${
        editorMode
          ? `relative group transition-all cursor-pointer rounded-xl ${
              isSelected
                ? 'ring-2 ring-brand-700 ring-offset-2'
                : 'hover:ring-2 hover:ring-brand-500/40'
            } ${!section.enabled ? 'opacity-45 grayscale' : ''}`
          : ''
      }`}
    >
      {editorMode && (
        <div
          className={`absolute top-2 left-3 z-30 inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[10px] font-bold shadow-sm transition-opacity ${
            isSelected
              ? 'bg-brand-900 text-white opacity-100'
              : 'bg-stone-900/80 text-white opacity-0 group-hover:opacity-100'
          }`}
        >
          <span>{section.name}</span>
          {!section.enabled && <span className="text-amber-300">(Oculta)</span>}
        </div>
      )}
      {renderInnerContent()}
    </div>
  );
}
