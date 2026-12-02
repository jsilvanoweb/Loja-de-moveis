import { Globe, ShieldAlert } from 'lucide-react';
import type { SEOSettings as SEOSettingsType } from '../../../types/appearance';

interface SEOSettingsProps {
  seo: SEOSettingsType;
  storeName: string;
  onChange: (next: SEOSettingsType) => void;
}

export function SEOSettings({ seo, storeName, onChange }: SEOSettingsProps) {
  function updateField<K extends keyof SEOSettingsType>(
    key: K,
    val: SEOSettingsType[K]
  ) {
    onChange({ ...seo, [key]: val });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div>
          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <Globe size={17} className="text-brand-800" />
            SEO, Metadados & Compartilhamento Social
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Configure título, meta descrição, diretivas de indexação e preview nos buscadores.
          </p>
        </div>

        {/* Preview SERP Google */}
        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Prévia nos Buscadores (SERP)
          </span>
          <p className="text-xs text-emerald-700 font-medium">
            https://www.meularmoveis.com.br/
          </p>
          <p className="text-base font-bold text-[#1a0dab] leading-snug">
            {seo.homeTitle || storeName}
          </p>
          <p className="text-xs text-stone-600 leading-relaxed max-w-2xl">
            {seo.homeDescription}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Título da Página Inicial (Meta Title)
            </label>
            <input
              type="text"
              value={seo.homeTitle}
              onChange={(e) => updateField('homeTitle', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Diretiva Robots (Demo usa noindex, nofollow)
            </label>
            <select
              value={seo.robotsDirective}
              onChange={(e) => updateField('robotsDirective', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value="noindex, nofollow">
                noindex, nofollow (Recomendado em Demonstração)
              </option>
              <option value="index, follow">
                index, follow (Produção após deploy oficial)
              </option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            Meta Descrição da Home ({seo.homeDescription.length}/160 caracteres)
          </label>
          <textarea
            rows={2}
            value={seo.homeDescription}
            onChange={(e) => updateField('homeDescription', e.target.value)}
            className="w-full p-3 rounded-xl border border-stone-200 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              OpenGraph Título (Redes Sociais)
            </label>
            <input
              type="text"
              value={seo.ogTitle}
              onChange={(e) => updateField('ogTitle', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Palavras-chave (Keywords)
            </label>
            <input
              type="text"
              value={seo.keywords}
              onChange={(e) => updateField('keywords', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
            />
          </div>
        </div>

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
          <ShieldAlert size={18} className="text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <p className="font-bold">Segurança & Scripts Externos</p>
            <p>
              {seo.analyticsNote} IDs informados abaixo permanecem salvos para futura integração server-side no Laravel, sem execução de scripts arbitrários no navegador.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              ID Google Analytics (Preparação Backend)
            </label>
            <input
              type="text"
              value={seo.googleAnalyticsId}
              onChange={(e) => updateField('googleAnalyticsId', e.target.value)}
              placeholder="Ex: G-XXXXXXXXXX"
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              ID Meta Pixel (Preparação Backend)
            </label>
            <input
              type="text"
              value={seo.metaPixelId}
              onChange={(e) => updateField('metaPixelId', e.target.value)}
              placeholder="Ex: 000000000000000"
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-mono"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
