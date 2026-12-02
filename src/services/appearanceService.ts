import {
  INITIAL_APPEARANCE_CONFIG,
  INITIAL_APPEARANCE_VERSIONS,
} from '../data/appearanceSeed';
import type {
  AppearanceExportPayload,
  AppearanceVersionRecord,
  BannerPosition,
  ManagedBanner,
  StoreAppearanceConfig,
} from '../types/appearance';

const DRAFT_STORAGE_KEY = 'meular_demo_appearance_draft_v1';
const PUBLISHED_STORAGE_KEY = 'meular_demo_appearance_published_v1';
const VERSIONS_STORAGE_KEY = 'meular_demo_appearance_versions_v1';

export const APPEARANCE_UPDATED_EVENT = 'meular:appearance-updated';

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function emitAppearanceUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(APPEARANCE_UPDATED_EVENT));
  }
}

function mergeWithInitial(raw: Partial<StoreAppearanceConfig> | null): StoreAppearanceConfig {
  const base = deepClone(INITIAL_APPEARANCE_CONFIG);
  if (!raw || typeof raw !== 'object') return base;
  if (!raw.schemaVersion || raw.schemaVersion < base.schemaVersion) {
    return base;
  }

  return {
    ...base,
    ...raw,
    brand: { ...base.brand, ...(raw.brand ?? {}) },
    colors: { ...base.colors, ...(raw.colors ?? {}) },
    typography: { ...base.typography, ...(raw.typography ?? {}) },
    layout: { ...base.layout, ...(raw.layout ?? {}) },
    header: { ...base.header, ...(raw.header ?? {}) },
    menus: { ...base.menus, ...(raw.menus ?? {}) },
    heroCarousel: { ...base.heroCarousel, ...(raw.heroCarousel ?? {}) },
    banners: Array.isArray(raw.banners) ? raw.banners : base.banners,
    showcases: Array.isArray(raw.showcases) ? raw.showcases : base.showcases,
    sections: Array.isArray(raw.sections) ? raw.sections : base.sections,
    benefits: Array.isArray(raw.benefits) ? raw.benefits : base.benefits,
    footer: { ...base.footer, ...(raw.footer ?? {}) },
    social: {
      ...base.social,
      ...(raw.social ?? {}),
      whatsappWidget: {
        ...base.social.whatsappWidget,
        ...(raw.social?.whatsappWidget ?? {}),
      },
    },
    seo: { ...base.seo, ...(raw.seo ?? {}) },
  };
}

function readJsonStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonStorage<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Em ambientes com quota cheia no localStorage, evita crash da UI
  }
}

export function sanitizeHref(rawHref: string | undefined): string {
  const trimmed = (rawHref || '').trim();
  if (!trimmed) return '#';
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return '#';
  }
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:')
  ) {
    return trimmed;
  }
  return `/${trimmed.replace(/^\/+/, '')}`;
}

export function isValidHexColor(color: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(color.trim());
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  if (!isValidHexColor(hex)) return null;
  const clean = hex.slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function relativeLuminance(rgb: { r: number; g: number; b: number }): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 1;
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

export const AppearanceService = {
  getPublishedConfig(): StoreAppearanceConfig {
    const saved = readJsonStorage<Partial<StoreAppearanceConfig>>(PUBLISHED_STORAGE_KEY);
    if (!saved) {
      const initial = deepClone(INITIAL_APPEARANCE_CONFIG);
      writeJsonStorage(PUBLISHED_STORAGE_KEY, initial);
      return initial;
    }
    return mergeWithInitial(saved);
  },

  getDraftConfig(): StoreAppearanceConfig {
    const saved = readJsonStorage<Partial<StoreAppearanceConfig>>(DRAFT_STORAGE_KEY);
    if (!saved) {
      const published = this.getPublishedConfig();
      writeJsonStorage(DRAFT_STORAGE_KEY, published);
      return deepClone(published);
    }
    return mergeWithInitial(saved);
  },

  hasUnpublishedChanges(): boolean {
    const draft = JSON.stringify(this.getDraftConfig());
    const published = JSON.stringify(this.getPublishedConfig());
    return draft !== published;
  },

  saveDraft(config: StoreAppearanceConfig): StoreAppearanceConfig {
    const next: StoreAppearanceConfig = {
      ...deepClone(config),
      updatedAt: new Date().toISOString(),
    };
    writeJsonStorage(DRAFT_STORAGE_KEY, next);
    emitAppearanceUpdated();
    return next;
  },

  patchDraft(
    updater: (current: StoreAppearanceConfig) => StoreAppearanceConfig
  ): StoreAppearanceConfig {
    const current = this.getDraftConfig();
    const updated = updater(current);
    return this.saveDraft(updated);
  },

  publishDraft(changeSummary = 'Publicação de ajustes visuais da loja'): {
    published: StoreAppearanceConfig;
    version: AppearanceVersionRecord;
  } {
    const draft = this.getDraftConfig();
    const now = new Date().toISOString();
    const published: StoreAppearanceConfig = {
      ...deepClone(draft),
      updatedAt: now,
    };

    const versions = this.getVersionHistory();
    const nextVersionNumber = (versions[0]?.versionNumber ?? 0) + 1;
    const versionRecord: AppearanceVersionRecord = {
      id: `ver-${Date.now()}`,
      versionNumber: nextVersionNumber,
      label: `v${nextVersionNumber}.0 — ${published.themeName.split('—')[0].trim()}`,
      publishedAt: now,
      author: published.updatedBy || 'Administrador MeuLar',
      themeName: published.themeName,
      changeSummary,
      snapshot: deepClone(published),
    };

    const nextVersions = [versionRecord, ...versions].slice(0, 15);
    writeJsonStorage(PUBLISHED_STORAGE_KEY, published);
    writeJsonStorage(DRAFT_STORAGE_KEY, published);
    writeJsonStorage(VERSIONS_STORAGE_KEY, nextVersions);
    emitAppearanceUpdated();

    return { published, version: versionRecord };
  },

  discardDraftChanges(): StoreAppearanceConfig {
    const published = this.getPublishedConfig();
    writeJsonStorage(DRAFT_STORAGE_KEY, deepClone(published));
    emitAppearanceUpdated();
    return published;
  },

  getVersionHistory(): AppearanceVersionRecord[] {
    const stored = readJsonStorage<AppearanceVersionRecord[]>(VERSIONS_STORAGE_KEY);
    if (!stored || stored.length === 0) {
      const seed = deepClone(INITIAL_APPEARANCE_VERSIONS);
      writeJsonStorage(VERSIONS_STORAGE_KEY, seed);
      return seed;
    }
    return stored;
  },

  restoreVersionToDraft(versionId: string): StoreAppearanceConfig {
    const versions = this.getVersionHistory();
    const found = versions.find((v) => v.id === versionId);
    if (!found) {
      throw new Error('Versão selecionada não foi encontrada no histórico.');
    }
    return this.saveDraft(deepClone(found.snapshot));
  },

  resetToInitialDefault(): StoreAppearanceConfig {
    const initial = deepClone(INITIAL_APPEARANCE_CONFIG);
    writeJsonStorage(DRAFT_STORAGE_KEY, initial);
    emitAppearanceUpdated();
    return initial;
  },

  resolveActiveBanners(
    banners: ManagedBanner[],
    position: BannerPosition
  ): ManagedBanner[] {
    const today = new Date().toISOString().slice(0, 10);
    return banners
      .filter((b) => {
        if (!b.active || b.position !== position) return false;
        if (b.startDate && today < b.startDate) return false;
        if (b.endDate && today > b.endDate) return false;
        return true;
      })
      .sort((a, b) => a.order - b.order);
  },

  exportThemeJson(source: 'draft' | 'published' = 'draft'): AppearanceExportPayload {
    const config =
      source === 'published' ? this.getPublishedConfig() : this.getDraftConfig();

    const mediaRefs = new Set<string>();
    if (config.brand.mainLogo) mediaRefs.add(config.brand.mainLogo);
    config.banners.forEach((b) => {
      if (b.desktopImage) mediaRefs.add(b.desktopImage);
    });

    return {
      format: 'meular-theme-export-v1',
      exportedAt: new Date().toISOString(),
      demoNotice:
        'Exportação visual da MeuLar Móveis. Não inclui clientes, pedidos, dados sensíveis ou estoque.',
      mediaRefsCount: mediaRefs.size,
      config: deepClone(config),
    };
  },

  importThemeJson(rawJson: string): StoreAppearanceConfig {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('Arquivo JSON inválido. Verifique a sintaxe do arquivo.');
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Estrutura de tema inválida.');
    }

    const record = parsed as Record<string, unknown>;
    const candidateConfig =
      record.format === 'meular-theme-export-v1' && record.config
        ? (record.config as Partial<StoreAppearanceConfig>)
        : (record as Partial<StoreAppearanceConfig>);

    if (!candidateConfig.colors || !candidateConfig.brand || !Array.isArray(candidateConfig.sections)) {
      throw new Error(
        'O arquivo não contém as chaves obrigatórias de aparência (brand, colors, sections).'
      );
    }

    const merged = mergeWithInitial(candidateConfig);

    // Sanitiza todos os links importados contra protocolos inseguros
    merged.menus.main = merged.menus.main.map((m) => ({ ...m, href: sanitizeHref(m.href) }));
    merged.menus.categories = merged.menus.categories.map((m) => ({
      ...m,
      href: sanitizeHref(m.href),
    }));
    merged.menus.mobile = merged.menus.mobile.map((m) => ({ ...m, href: sanitizeHref(m.href) }));
    merged.menus.institutional = merged.menus.institutional.map((m) => ({
      ...m,
      href: sanitizeHref(m.href),
    }));
    merged.menus.footer = merged.menus.footer.map((m) => ({ ...m, href: sanitizeHref(m.href) }));
    merged.banners = merged.banners.map((b) => ({ ...b, ctaHref: sanitizeHref(b.ctaHref) }));
    merged.sections = merged.sections.map((s) => ({
      ...s,
      ctaHref: s.ctaHref ? sanitizeHref(s.ctaHref) : undefined,
    }));

    return this.saveDraft(merged);
  },
};
