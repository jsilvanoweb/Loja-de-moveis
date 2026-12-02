import { AlertTriangle, CheckCircle2, Palette, RotateCcw, Sparkles, Type } from 'lucide-react';
import {
  FONT_FAMILY_OPTIONS,
  STYLE_PRESETS_MAP,
  THEME_PRESETS,
} from '../../../data/themesSeed';
import { getContrastRatio } from '../../../services/appearanceService';
import type {
  BorderRadiusScale,
  ContainerMaxWidth,
  LayoutVisualSettings,
  ShadowIntensity,
  SpacingDensity,
  StylePreset,
  ThemeColorTokens,
  TypographySettings,
} from '../../../types/appearance';

interface ColorSettingsProps {
  colors: ThemeColorTokens;
  typography: TypographySettings;
  layout: LayoutVisualSettings;
  onChangeColors: (next: ThemeColorTokens) => void;
  onChangeTypography: (next: TypographySettings) => void;
  onChangeLayout: (next: LayoutVisualSettings) => void;
  onApplyStylePreset: (preset: StylePreset) => void;
}

const COLOR_FIELDS: { key: keyof ThemeColorTokens; label: string; group: string }[] = [
  { key: 'primary', label: 'Cor Primária', group: 'Identidade' },
  { key: 'primaryDark', label: 'Primária Escura (Top/Footer)', group: 'Identidade' },
  { key: 'secondary', label: 'Cor Secundária (Detalhes)', group: 'Identidade' },
  { key: 'accent', label: 'Cor de Destaque (Dourado/Badge)', group: 'Identidade' },
  { key: 'button', label: 'Fundo dos Botões (CTA)', group: 'Interação' },
  { key: 'buttonText', label: 'Texto dos Botões', group: 'Interação' },
  { key: 'link', label: 'Cor dos Links', group: 'Interação' },
  { key: 'price', label: 'Cor dos Preços', group: 'Interação' },
  { key: 'headerBg', label: 'Fundo do Cabeçalho', group: 'Estrutura' },
  { key: 'headerText', label: 'Texto do Cabeçalho', group: 'Estrutura' },
  { key: 'footerBg', label: 'Fundo do Rodapé', group: 'Estrutura' },
  { key: 'footerText', label: 'Texto do Rodapé', group: 'Estrutura' },
  { key: 'background', label: 'Fundo Geral da Vitrine', group: 'Superfícies' },
  { key: 'cardBg', label: 'Fundo dos Cards', group: 'Superfícies' },
  { key: 'border', label: 'Bordas e Divisores', group: 'Superfícies' },
  { key: 'headingText', label: 'Cor dos Títulos', group: 'Tipografia' },
  { key: 'bodyText', label: 'Texto Principal', group: 'Tipografia' },
  { key: 'promoBadgeBg', label: 'Fundo Badge Promocional', group: 'Tipografia' },
  { key: 'promoBadgeText', label: 'Texto Badge Promocional', group: 'Tipografia' },
];

export function ColorSettings({
  colors,
  typography,
  layout,
  onChangeColors,
  onChangeTypography,
  onChangeLayout,
  onApplyStylePreset,
}: ColorSettingsProps) {
  const contrastChecks = [
    {
      label: 'Texto principal x Fundo da Loja',
      fg: colors.bodyText,
      bg: colors.background,
      ratio: getContrastRatio(colors.bodyText, colors.background),
      min: 4.5,
    },
    {
      label: 'Texto do Botão x Fundo do Botão',
      fg: colors.buttonText,
      bg: colors.button,
      ratio: getContrastRatio(colors.buttonText, colors.button),
      min: 3.0,
    },
    {
      label: 'Texto do Cabeçalho x Fundo Header',
      fg: colors.headerText,
      bg: colors.headerBg,
      ratio: getContrastRatio(colors.headerText, colors.headerBg),
      min: 4.5,
    },
    {
      label: 'Texto do Rodapé x Fundo Footer',
      fg: colors.footerText,
      bg: colors.footerBg,
      ratio: getContrastRatio(colors.footerText, colors.footerBg),
      min: 4.5,
    },
  ];

  function handleResetColors() {
    onChangeColors({ ...THEME_PRESETS.furniture.colors });
  }

  return (
    <div className="space-y-6">
      {/* Estilização pronta */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Sparkles size={17} className="text-brand-800" />
              Estilos Visuais Prontos
            </h3>
            <p className="text-xs text-stone-500">
              Ajusta largura, arredondamento, sombras e respiro em 1 clique sem afetar seus dados.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {(Object.keys(STYLE_PRESETS_MAP) as StylePreset[]).map((key) => {
            const preset = STYLE_PRESETS_MAP[key];
            const isActive = layout.stylePreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onApplyStylePreset(key)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-brand-900 bg-brand-50 ring-2 ring-brand-700/20'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <p className="text-xs font-extrabold text-stone-900">{preset.label}</p>
                <p className="text-[11px] text-stone-500 mt-1 leading-snug">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Paleta de Cores */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Palette size={17} className="text-brand-800" />
              Paleta de Cores da Vitrine
            </h3>
            <p className="text-xs text-stone-500">
              Aplicada exclusivamente à loja pública via variáveis CSS — o painel administrativo permanece intacto.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetColors}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <RotateCcw size={14} />
            Restaurar Paleta MeuLar
          </button>
        </div>

        {/* Validação de Contraste WCAG */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
          {contrastChecks.map((check) => {
            const ok = check.ratio >= check.min;
            return (
              <div
                key={check.label}
                className="bg-white rounded-xl p-3 border border-stone-200 flex items-start gap-2.5"
              >
                {ok ? (
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-stone-800 leading-tight">
                    {check.label}
                  </p>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Contraste {check.ratio}:1 ({ok ? 'Legível' : 'Baixo contraste'})
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COLOR_FIELDS.map((field) => {
            const val = colors[field.key];
            return (
              <div
                key={field.key}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50/60"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    {field.group}
                  </span>
                  <p className="text-xs font-bold text-stone-800 truncate">{field.label}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : '#103b24'}
                    onChange={(e) =>
                      onChangeColors({ ...colors, [field.key]: e.target.value })
                    }
                    aria-label={`Selecionar ${field.label}`}
                    className="w-8 h-8 rounded-lg border border-stone-200 cursor-pointer bg-white p-0.5"
                  />
                  <input
                    type="text"
                    value={val}
                    onChange={(e) =>
                      onChangeColors({ ...colors, [field.key]: e.target.value })
                    }
                    maxLength={7}
                    className="w-20 h-8 px-2 rounded-lg border border-stone-200 bg-white font-mono text-xs uppercase"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tipografia e Medidas */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div>
          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <Type size={17} className="text-brand-800" />
            Tipografia, Espaçamento & Arredondamento
          </h3>
          <p className="text-xs text-stone-500">
            Controle fontes, pesos, largura máxima do container, sombras e cantos dos elementos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Fonte dos Títulos
            </label>
            <select
              value={typography.headingFont}
              onChange={(e) =>
                onChangeTypography({ ...typography, headingFont: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              {FONT_FAMILY_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Fonte dos Textos
            </label>
            <select
              value={typography.bodyFont}
              onChange={(e) =>
                onChangeTypography({ ...typography, bodyFont: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              {FONT_FAMILY_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Tamanho Base do Texto ({typography.bodySizePx}px)
            </label>
            <input
              type="range"
              min={13}
              max={18}
              value={typography.bodySizePx}
              onChange={(e) =>
                onChangeTypography({
                  ...typography,
                  bodySizePx: Number(e.target.value),
                })
              }
              className="w-full accent-brand-900 mt-2"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Largura Máxima do Container
            </label>
            <select
              value={layout.containerWidth}
              onChange={(e) =>
                onChangeLayout({
                  ...layout,
                  containerWidth: e.target.value as ContainerMaxWidth,
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value="1200px">1200px (Compacto Editorial)</option>
              <option value="1280px">1280px (Padrão MeuLar)</option>
              <option value="1440px">1440px (Amplo Varejo)</option>
              <option value="100%">100% (Largura Total)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Arredondamento dos Cards
            </label>
            <select
              value={layout.cardRadius}
              onChange={(e) =>
                onChangeLayout({
                  ...layout,
                  cardRadius: e.target.value as BorderRadiusScale,
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value="none">Reto (0px)</option>
              <option value="sm">Suave (6px)</option>
              <option value="md">Médio (12px)</option>
              <option value="lg">Arredondado (16px — Padrão)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Intensidade de Sombras
            </label>
            <select
              value={layout.shadowIntensity}
              onChange={(e) =>
                onChangeLayout({
                  ...layout,
                  shadowIntensity: e.target.value as ShadowIntensity,
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value="none">Sem sombras (Flat)</option>
              <option value="subtle">Sutil (Padrão)</option>
              <option value="medium">Média</option>
              <option value="strong">Marcante</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Densidade de Espaçamento
            </label>
            <select
              value={layout.spacingDensity}
              onChange={(e) =>
                onChangeLayout({
                  ...layout,
                  spacingDensity: e.target.value as SpacingDensity,
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value="compact">Compacto</option>
              <option value="comfortable">Confortável (Padrão)</option>
              <option value="spacious">Espaçoso</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Peso dos Títulos
            </label>
            <select
              value={typography.headingWeight}
              onChange={(e) =>
                onChangeTypography({
                  ...typography,
                  headingWeight: Number(e.target.value) as 600 | 700 | 800,
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value={600}>Semibold (600)</option>
              <option value={700}>Bold (700)</option>
              <option value={800}>Extra Bold (800 — Padrão)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Altura de Linha ({typography.lineHeight})
            </label>
            <input
              type="range"
              min={1.25}
              max={1.85}
              step={0.05}
              value={typography.lineHeight}
              onChange={(e) =>
                onChangeTypography({
                  ...typography,
                  lineHeight: Number(e.target.value),
                })
              }
              className="w-full accent-brand-900 mt-2"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
