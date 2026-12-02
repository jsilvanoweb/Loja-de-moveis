import { createContext, useContext, useEffect, useMemo, type CSSProperties, type ReactNode } from 'react';
import {
  useDraftAppearanceQuery,
  usePublishedAppearanceQuery,
} from '../../hooks/useAppearance';
import { INITIAL_APPEARANCE_CONFIG } from '../../data/appearanceSeed';
import type {
  BorderRadiusScale,
  ShadowIntensity,
  StoreAppearanceConfig,
} from '../../types/appearance';

interface AppearanceContextValue {
  config: StoreAppearanceConfig;
  mode: 'published' | 'draft';
  isPreview: boolean;
}

const AppearanceContext = createContext<AppearanceContextValue>({
  config: INITIAL_APPEARANCE_CONFIG,
  mode: 'published',
  isPreview: false,
});

export function useStoreAppearance() {
  return useContext(AppearanceContext);
}

const RADIUS_VALUES: Record<BorderRadiusScale, string> = {
  none: '0px',
  sm: '0.375rem',
  md: '0.75rem',
  lg: '1rem',
  full: '9999px',
};

const SHADOW_VALUES: Record<ShadowIntensity, string> = {
  none: 'none',
  subtle: '0 1px 3px rgba(15, 23, 42, 0.06)',
  medium: '0 10px 24px -6px rgba(15, 23, 42, 0.12)',
  strong: '0 20px 35px -8px rgba(15, 23, 42, 0.2)',
};

function upsertMetaTag(nameOrProp: string, content: string, useProperty = false) {
  if (typeof document === 'undefined' || !content) return;
  const selector = useProperty
    ? `meta[property="${nameOrProp}"]`
    : `meta[name="${nameOrProp}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    if (useProperty) el.setAttribute('property', nameOrProp);
    else el.setAttribute('name', nameOrProp);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

interface ThemeProviderProps {
  children: ReactNode;
  mode?: 'published' | 'draft';
  overrideConfig?: StoreAppearanceConfig;
  scopedOnly?: boolean;
  className?: string;
}

export function ThemeProvider({
  children,
  mode = 'published',
  overrideConfig,
  scopedOnly = false,
  className = '',
}: ThemeProviderProps) {
  const { data: published } = usePublishedAppearanceQuery();
  const { data: draft } = useDraftAppearanceQuery();

  const config =
    overrideConfig ??
    (mode === 'draft'
      ? draft ?? INITIAL_APPEARANCE_CONFIG
      : published ?? INITIAL_APPEARANCE_CONFIG);

  // Atualiza title, favicon e meta tags SEO apenas na vitrine publicada
  useEffect(() => {
    if (scopedOnly || typeof document === 'undefined') return;

    document.title = config.seo.homeTitle || `${config.brand.storeName} — ${config.brand.slogan}`;
    upsertMetaTag('description', config.seo.homeDescription);
    upsertMetaTag('keywords', config.seo.keywords);
    upsertMetaTag('robots', config.seo.robotsDirective || 'noindex, nofollow');
    upsertMetaTag('og:title', config.seo.ogTitle || config.brand.storeName, true);
    upsertMetaTag('og:description', config.seo.ogDescription || config.brand.description, true);
    if (config.brand.ogShareImage || config.seo.ogImage) {
      upsertMetaTag('og:image', config.brand.ogShareImage || config.seo.ogImage, true);
    }

    if (config.brand.favicon) {
      let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = config.brand.favicon;
    }
  }, [config, scopedOnly]);

  const cssVars = useMemo(() => {
    const c = config.colors;
    const t = config.typography;
    const l = config.layout;

    return {
      '--color-brand-950': c.primaryDark,
      '--color-brand-900': c.primary,
      '--color-brand-800': c.primaryLight,
      '--color-brand-700': c.primaryLight,
      '--color-brand-600': c.primary,
      '--color-brand-100': c.brand100,
      '--color-brand-50': c.brand50,
      '--color-gold-500': c.accent,
      '--color-gold-400': c.accent,
      '--color-wood-500': c.secondary,
      '--color-wood-600': c.secondary,
      '--color-cream-50': c.background,
      '--font-sans': t.bodyFont,
      '--store-bg': c.background,
      '--store-text': c.bodyText,
      '--store-heading-text': c.headingText,
      '--store-heading-font': t.headingFont,
      '--store-card-bg': c.cardBg,
      '--store-border': c.border,
      '--store-button-bg': c.button,
      '--store-button-text': c.buttonText,
      '--store-link-color': c.link,
      '--store-price-color': c.price,
      '--store-promo-bg': c.promoBadgeBg,
      '--store-promo-text': c.promoBadgeText,
      '--store-card-radius': RADIUS_VALUES[l.cardRadius],
      '--store-button-radius': RADIUS_VALUES[l.buttonRadius],
      '--store-shadow': SHADOW_VALUES[l.shadowIntensity],
      '--store-container-max': l.containerWidth,
      '--store-body-size': `${t.bodySizePx}px`,
      '--store-line-height': String(t.lineHeight),
      backgroundColor: c.background,
      color: c.bodyText,
      fontFamily: t.bodyFont,
      fontSize: `${t.bodySizePx}px`,
      lineHeight: t.lineHeight,
    } as CSSProperties;
  }, [config]);

  const value = useMemo<AppearanceContextValue>(
    () => ({
      config,
      mode,
      isPreview: scopedOnly || mode === 'draft',
    }),
    [config, mode, scopedOnly]
  );

  return (
    <AppearanceContext.Provider value={value}>
      <div style={cssVars} className={`storefront-theme-scope ${className}`}>
        {children}
      </div>
    </AppearanceContext.Provider>
  );
}
