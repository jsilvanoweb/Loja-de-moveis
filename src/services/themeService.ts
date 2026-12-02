import { STYLE_PRESETS_MAP, THEME_PRESETS } from '../data/themesSeed';
import type {
  StoreAppearanceConfig,
  StylePreset,
  ThemeKey,
  ThemePreset,
} from '../types/appearance';
import { AppearanceService } from './appearanceService';

/**
 * Serviço de temas visuais da vitrine.
 * Troca paleta, tipografia, espaçamentos e estilo sem alterar produtos, pedidos,
 * estoque, clientes, fornecedores, entregas, pagamentos ou promoções.
 */
export const ThemeService = {
  getAllPresets(): ThemePreset[] {
    return Object.values(THEME_PRESETS);
  },

  getPresetById(id: ThemeKey): ThemePreset {
    return THEME_PRESETS[id] ?? THEME_PRESETS.furniture;
  },

  applyThemeToDraft(
    themeId: ThemeKey,
    options?: { updateRecommendedHeroCopy?: boolean }
  ): StoreAppearanceConfig {
    const preset = this.getPresetById(themeId);
    return AppearanceService.patchDraft((current) => {
      const next: StoreAppearanceConfig = {
        ...current,
        themeId: preset.id,
        themeName: preset.name,
        colors: { ...preset.colors },
        typography: { ...preset.typography },
        layout: { ...preset.layout },
        header: {
          ...current.header,
          topBarBg: preset.colors.primary,
          topBarText: '#ffffff',
        },
      };

      if (options?.updateRecommendedHeroCopy && preset.recommendedSections.brandSlogan) {
        next.brand = {
          ...next.brand,
          slogan: preset.recommendedSections.brandSlogan,
        };
      }

      if (options?.updateRecommendedHeroCopy && next.banners.length > 0) {
        const firstHeroIdx = next.banners.findIndex((b) => b.position === 'hero');
        if (firstHeroIdx >= 0) {
          const hero = next.banners[firstHeroIdx];
          next.banners[firstHeroIdx] = {
            ...hero,
            eyebrow: preset.recommendedSections.heroEyebrow ?? hero.eyebrow,
            titleLine1: preset.recommendedSections.heroLine1 ?? hero.titleLine1,
            titleLine2: preset.recommendedSections.heroLine2 ?? hero.titleLine2,
            subtitle: preset.recommendedSections.heroSubtitle ?? hero.subtitle,
            bgColor: preset.colors.background,
            textColor: preset.colors.primary,
          };
        }
      }

      return next;
    });
  },

  applyStylePresetToDraft(presetKey: StylePreset): StoreAppearanceConfig {
    const styleMeta = STYLE_PRESETS_MAP[presetKey];
    return AppearanceService.patchDraft((current) => ({
      ...current,
      layout: {
        ...current.layout,
        stylePreset: presetKey,
        containerWidth: styleMeta.containerWidth,
        cardRadius: styleMeta.cardRadius,
        buttonRadius: styleMeta.buttonRadius,
        shadowIntensity: styleMeta.shadowIntensity,
        spacingDensity: styleMeta.spacingDensity,
        spacingUnitPx: styleMeta.spacingUnitPx,
      },
    }));
  },
};
