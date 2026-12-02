export type ThemeKey = 'furniture' | 'informatics' | 'fashion' | 'general';

export type StylePreset = 'modern' | 'minimalist' | 'premium' | 'commercial' | 'classic';

export type ContainerMaxWidth = '1200px' | '1280px' | '1440px' | '100%';
export type BorderRadiusScale = 'none' | 'sm' | 'md' | 'lg' | 'full';
export type ShadowIntensity = 'none' | 'subtle' | 'medium' | 'strong';
export type SpacingDensity = 'compact' | 'comfortable' | 'spacious';

export interface BrandIdentitySettings {
  storeName: string;
  shortName: string;
  slogan: string;
  segment: string;
  description: string;
  mainLogo: string;
  altLogo: string;
  darkLogo: string;
  logoMode: 'svg_plus_text' | 'image_only';
  logoAltText: string;
  favicon: string;
  ogShareImage: string;
  phone: string;
  whatsapp: string;
  email: string;
  cnpj: string;
  address: string;
  copyrightYear: number;
}

export interface ThemeColorTokens {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  brand50: string;
  brand100: string;
  secondary: string;
  accent: string;
  button: string;
  buttonText: string;
  link: string;
  headerBg: string;
  headerText: string;
  footerBg: string;
  footerText: string;
  bodyText: string;
  headingText: string;
  background: string;
  cardBg: string;
  border: string;
  price: string;
  promoBadgeBg: string;
  promoBadgeText: string;
}

export interface TypographySettings {
  headingFont: string;
  bodyFont: string;
  headingSizeScale: number;
  bodySizePx: number;
  headingWeight: 600 | 700 | 800;
  bodyWeight: 400 | 500 | 600;
  lineHeight: number;
}

export interface LayoutVisualSettings {
  stylePreset: StylePreset;
  containerWidth: ContainerMaxWidth;
  cardRadius: BorderRadiusScale;
  buttonRadius: BorderRadiusScale;
  shadowIntensity: ShadowIntensity;
  spacingDensity: SpacingDensity;
  spacingUnitPx: number;
}

export interface HeaderTopBarItem {
  id: string;
  text: string;
  icon: 'truck' | 'shield' | 'card' | 'headphones' | 'sparkles';
}

export interface HeaderSettings {
  logoPlacement: 'left' | 'center';
  showTopBar: boolean;
  topBarBg: string;
  topBarText: string;
  promoStripText: string;
  showPromoStrip: boolean;
  topBarItems: HeaderTopBarItem[];
  showSearch: boolean;
  showFavorites: boolean;
  showAccount: boolean;
  showCart: boolean;
  showWhatsAppAction: boolean;
  showCategoryBar: boolean;
  stickyHeader: boolean;
  headerHeight: 'compact' | 'normal' | 'tall';
}

export type MenuLinkType = 'internal' | 'category' | 'campaign' | 'page' | 'external';

export interface MenuItem {
  id: string;
  label: string;
  href: string;
  type: MenuLinkType;
  openInNewTab: boolean;
  active: boolean;
  order: number;
  highlightBadge?: string;
  children?: MenuItem[];
}

export interface NavigationMenus {
  main: MenuItem[];
  categories: MenuItem[];
  mobile: MenuItem[];
  institutional: MenuItem[];
  footer: MenuItem[];
}

export type BannerPosition =
  | 'hero'
  | 'secondary'
  | 'category'
  | 'promo_side'
  | 'floating'
  | 'campaign';

export type BannerTargetType =
  | 'none'
  | 'product'
  | 'category'
  | 'subcategory'
  | 'campaign'
  | 'offers'
  | 'page'
  | 'external';

export interface ManagedBanner {
  id: string;
  position: BannerPosition;
  title: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  targetType: BannerTargetType;
  targetValue: string;
  discountPrefix: string;
  discountValue: string;
  discountSuffix: string;
  sideTitle: string;
  sideSubtitle: string;
  desktopImage: string;
  tabletImage: string;
  mobileImage: string;
  imageAlt: string;
  bgColor: string;
  textColor: string;
  overlayOpacity: number;
  alignment: 'left' | 'center' | 'right';
  order: number;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface HeroCarouselSettings {
  autoplay: boolean;
  intervalMs: number;
  transition: 'fade' | 'slide';
  showArrows: boolean;
  showDots: boolean;
  pauseOnHover: boolean;
  respectReducedMotion: boolean;
  heightDesktopPx: number;
  heightMobilePx: number;
}

export type ShowcaseSelectionMode =
  | 'manual'
  | 'category'
  | 'subcategory'
  | 'brand'
  | 'launches'
  | 'best_sellers'
  | 'featured'
  | 'promotions'
  | 'active_campaign'
  | 'price_range';

export type ShowcaseLayoutMode = 'grid' | 'carousel' | 'featured_highlight';

export interface ProductShowcaseConfig {
  id: string;
  title: string;
  subtitle: string;
  eyebrow?: string;
  selectionMode: ShowcaseSelectionMode;
  categorySlug?: string;
  subcategory?: string;
  brandName?: string;
  campaignId?: string;
  productIds?: string[];
  minPrice?: number;
  maxPrice?: number;
  limit: number;
  columns: 2 | 3 | 4 | 5;
  layout: ShowcaseLayoutMode;
  showPrices: boolean;
  showInstallments: boolean;
  showDiscountBadge: boolean;
  ctaLabel: string;
  ctaHref: string;
  active: boolean;
}

export type HomeSectionType =
  | 'hero_banner'
  | 'secondary_banner'
  | 'benefits_bar'
  | 'featured_categories'
  | 'featured_products'
  | 'flash_offers'
  | 'launches_grid'
  | 'best_sellers'
  | 'collection_showcase'
  | 'video_banner'
  | 'institutional_text'
  | 'brand_story'
  | 'testimonials'
  | 'environment_gallery'
  | 'brands_partners'
  | 'faq'
  | 'newsletter'
  | 'instagram_feed'
  | 'call_to_action'
  | 'active_campaign_banner'
  | 'recommended_products'
  | 'custom_cards'
  | 'visual_separator'
  | 'countdown_banner';

export interface HomeSectionCardItem {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  href: string;
  tag?: string;
}

export interface HomeSectionFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface HomeSectionConfig {
  id: string;
  type: HomeSectionType;
  name: string;
  enabled: boolean;
  order: number;
  title: string;
  subtitle: string;
  eyebrow?: string;
  bodyText?: string;
  ctaLabel?: string;
  ctaHref?: string;
  image?: string;
  imageAlt?: string;
  videoUrl?: string;
  alignment: 'left' | 'center' | 'right';
  spacing: 'none' | 'sm' | 'md' | 'lg';
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  visibility: {
    desktop: boolean;
    tablet: boolean;
    mobile: boolean;
  };
  showcaseId?: string;
  bannerId?: string;
  countdownEndDate?: string;
  collectionItems?: HomeSectionCardItem[];
  faqItems?: HomeSectionFaqItem[];
  badges?: string[];
}

export interface StoreBenefitItem {
  id: string;
  title: string;
  subtitle: string;
  icon: 'shield' | 'card' | 'truck' | 'headphones' | 'award' | 'sparkles';
  order: number;
  active: boolean;
}

export interface FooterColumnLink {
  id: string;
  label: string;
  href: string;
  openInNewTab?: boolean;
}

export interface FooterColumnConfig {
  id: string;
  title: string;
  links: FooterColumnLink[];
}

export interface FooterSettings {
  institutionalText: string;
  showNewsletterInFooter: boolean;
  newsletterTitle: string;
  newsletterSubtitle: string;
  newsletterButtonText: string;
  newsletterPrivacyText: string;
  newsletterSuccessMessage: string;
  columns: FooterColumnConfig[];
  showPaymentMethods: boolean;
  showSecuritySeals: boolean;
  securitySealText: string;
  businessHours: string;
  copyrightText: string;
  madeWithText: string;
  showSocialLinks: boolean;
}

export interface WhatsAppWidgetConfig {
  enabled: boolean;
  phoneNumber: string;
  defaultMessage: string;
  position: 'bottom-right' | 'bottom-left';
  buttonLabel: string;
  showOnMobile: boolean;
  helperText: string;
}

export interface SocialChannelsConfig {
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  pinterestUrl: string;
  tiktokUrl: string;
  whatsappWidget: WhatsAppWidgetConfig;
}

export interface SEOSettings {
  homeTitle: string;
  homeDescription: string;
  defaultTitleSuffix: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  robotsDirective: string;
  enableProductJsonLd: boolean;
  analyticsNote: string;
  googleAnalyticsId: string;
  metaPixelId: string;
}

export interface StoreAppearanceConfig {
  schemaVersion: number;
  themeId: ThemeKey;
  themeName: string;
  updatedAt: string;
  updatedBy: string;
  brand: BrandIdentitySettings;
  colors: ThemeColorTokens;
  typography: TypographySettings;
  layout: LayoutVisualSettings;
  header: HeaderSettings;
  menus: NavigationMenus;
  heroCarousel: HeroCarouselSettings;
  banners: ManagedBanner[];
  showcases: ProductShowcaseConfig[];
  sections: HomeSectionConfig[];
  benefits: StoreBenefitItem[];
  footer: FooterSettings;
  social: SocialChannelsConfig;
  seo: SEOSettings;
}

export interface ThemePreset {
  id: ThemeKey;
  name: string;
  segmentLabel: string;
  description: string;
  previewBadge: string;
  colors: ThemeColorTokens;
  typography: TypographySettings;
  layout: LayoutVisualSettings;
  recommendedSections: Partial<Pick<HomeSectionConfig, 'title' | 'subtitle'>> & {
    heroEyebrow?: string;
    heroLine1?: string;
    heroLine2?: string;
    heroSubtitle?: string;
    brandSlogan?: string;
  };
}

export interface InstitutionalPageBlock {
  id: string;
  heading: string;
  body: string;
}

export interface InstitutionalPage {
  id: string;
  title: string;
  slug: string;
  eyebrow: string;
  summary: string;
  featuredImage?: string;
  blocks: InstitutionalPageBlock[];
  active: boolean;
  showInFooter: boolean;
  showInHeader: boolean;
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
}

export interface CustomerReviewRecord {
  id: string;
  customerName: string;
  city: string;
  avatar: string;
  comment: string;
  rating: number;
  productId?: string;
  productName?: string;
  orderCode?: string;
  approved: boolean;
  featuredOnHome: boolean;
  createdAt: string;
}

export interface NewsletterSubscriberDemo {
  id: string;
  email: string;
  name: string;
  origin: string;
  acceptedPolicy: boolean;
  subscribedAt: string;
}

export type MediaFolder =
  | 'Logotipos'
  | 'Banners'
  | 'Produtos'
  | 'Categorias'
  | 'Campanhas'
  | 'Institucional'
  | 'Redes Sociais';

export interface MediaAssetRecord {
  id: string;
  name: string;
  internalRef: string;
  urlOrData: string;
  folder: MediaFolder;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  altText: string;
  isSeeded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MediaUsageReference {
  area: 'Marca' | 'Banner' | 'Seção da Home' | 'Página Institucional' | 'Depoimento';
  label: string;
}

export interface AppearanceVersionRecord {
  id: string;
  versionNumber: number;
  label: string;
  publishedAt: string;
  author: string;
  themeName: string;
  changeSummary: string;
  snapshot: StoreAppearanceConfig;
}

export interface AppearanceExportPayload {
  format: 'meular-theme-export-v1';
  exportedAt: string;
  demoNotice: string;
  mediaRefsCount: number;
  config: StoreAppearanceConfig;
}

export type AppearanceSectionTab =
  | 'overview'
  | 'home-editor'
  | 'identity'
  | 'logos'
  | 'colors-typography'
  | 'header'
  | 'menus'
  | 'banners'
  | 'sections'
  | 'showcases'
  | 'footer'
  | 'pages'
  | 'testimonials'
  | 'media'
  | 'seo'
  | 'themes'
  | 'preview';

export interface LaravelAppearanceSyncContract {
  endpoints: {
    getPublishedTheme: string;
    getDraftTheme: string;
    saveDraftTheme: string;
    publishTheme: string;
    restoreVersion: string;
    listMedia: string;
    uploadMedia: string;
    pagesResource: string;
    reviewsResource: string;
  };
  tables: string[];
}
