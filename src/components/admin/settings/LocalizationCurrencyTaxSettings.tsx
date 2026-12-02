import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Globe,
  Save,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  usePlatformSettingsQuery,
  useSettingsMutationHelper,
} from '../../../hooks/useSettings';
import { AppearanceService } from '../../../services/appearanceService';
import { ConfigurationService } from '../../../services/configurationService';
import type { SEOSettings } from '../../../types/appearance';
import type {
  CurrencyAndTaxSettings,
  LocalizationSettings,
} from '../../../types/settings';

interface LocalizationCurrencyTaxSettingsProps {
  mode: 'localization' | 'currency-taxes' | 'seo';
}

export function LocalizationCurrencyTaxSettings({
  mode,
}: LocalizationCurrencyTaxSettingsProps) {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useSettingsMutationHelper();
  const { data: settings } = usePlatformSettingsQuery();

  const [locForm, setLocForm] = useState<LocalizationSettings | null>(null);
  const [currTaxForm, setCurrTaxForm] = useState<CurrencyAndTaxSettings | null>(null);
  const [seoForm, setSeoForm] = useState<SEOSettings | null>(null);

  useEffect(() => {
    if (settings) {
      setLocForm(settings.localization);
      setCurrTaxForm(settings.currencyAndTax);
    }
    setSeoForm(AppearanceService.getPublishedConfig().seo);
  }, [settings]);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const handleSaveLocalization = () => {
    if (!locForm) return;
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'localization',
          locForm,
          actorName,
          `Idioma (${locForm.defaultLanguage}) e fuso horário (${locForm.timezone}) atualizados.`
        ),
      {
        onSuccess: () => {
          showToast(
            'Preferências de idioma e localização salvas preservando datas históricas.',
            'success'
          );
        },
      }
    );
  };

  const handleSaveCurrencyTaxes = () => {
    if (!currTaxForm) return;
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'currencyAndTax',
          currTaxForm,
          actorName,
          `Moeda (${currTaxForm.currencyCode}) e parâmetros tributários referenciais atualizados.`,
          true
        ),
      {
        onSuccess: () => {
          showToast(
            'Parâmetros monetários e referências fiscais salvos.',
            'success'
          );
        },
      }
    );
  };

  const handleSaveSeo = () => {
    if (!seoForm) return;
    mut.mutate(
      () => {
        AppearanceService.patchDraft((curr) => ({ ...curr, seo: seoForm }));
        AppearanceService.publishDraft('SEO atualizado via Central de Configurações');
      },
      {
        onSuccess: () => {
          showToast('Configurações de SEO publicadas na camada Aparência.', 'success');
        },
      }
    );
  };

  if (mode === 'localization') {
    if (!locForm) return null;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
          <strong>Preservação de Datas Históricas:</strong> Alterar o fuso horário ou formato de
          exibição ajusta apenas a formatação visual futura — os timestamps originais gravados em
          pedidos, auditoria e financeiro permanecem intactos.
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Globe size={17} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                Idioma, Formatos Regionais e Fuso Horário Centralizados
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSaveLocalization}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Localização
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Idioma padrão</span>
              <select
                value={locForm.defaultLanguage}
                onChange={(e) =>
                  setLocForm({ ...locForm, defaultLanguage: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="pt-BR">Português Brasileiro (pt-BR)</option>
                <option value="en-US">English (en-US) — futuro</option>
                <option value="es-ES">Español (es-ES) — futuro</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Fuso horário</span>
              <select
                value={locForm.timezone}
                onChange={(e) => setLocForm({ ...locForm, timezone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="America/Sao_Paulo">America/Sao_Paulo (Brasília)</option>
                <option value="America/Manaus">America/Manaus (Amazonas)</option>
                <option value="America/Recife">America/Recife (Nordeste)</option>
                <option value="UTC">UTC</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Formato de data</span>
              <select
                value={locForm.dateFormat}
                onChange={(e) =>
                  setLocForm({
                    ...locForm,
                    dateFormat: e.target.value as LocalizationSettings['dateFormat'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Formato de horário</span>
              <select
                value={locForm.timeFormat}
                onChange={(e) =>
                  setLocForm({
                    ...locForm,
                    timeFormat: e.target.value as LocalizationSettings['timeFormat'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="24h">24 horas</option>
                <option value="12h">12 horas (AM/PM)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Separador decimal / milhares</span>
              <div className="flex gap-2">
                <select
                  value={locForm.decimalSeparator}
                  onChange={(e) =>
                    setLocForm({
                      ...locForm,
                      decimalSeparator: e.target.value as ',' | '.',
                    })
                  }
                  className="flex-1 px-2.5 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value=",">Decimal: Vírgula (,)</option>
                  <option value=".">Decimal: Ponto (.)</option>
                </select>
                <select
                  value={locForm.thousandsSeparator}
                  onChange={(e) =>
                    setLocForm({
                      ...locForm,
                      thousandsSeparator: e.target.value as '.' | ',',
                    })
                  }
                  className="flex-1 px-2.5 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value=".">Milhar: Ponto (.)</option>
                  <option value=",">Milhar: Vírgula (,)</option>
                </select>
              </div>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">País / Estado padrão</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={locForm.country}
                  onChange={(e) => setLocForm({ ...locForm, country: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200"
                />
                <input
                  type="text"
                  maxLength={2}
                  value={locForm.defaultState}
                  onChange={(e) =>
                    setLocForm({ ...locForm, defaultState: e.target.value.toUpperCase() })
                  }
                  className="w-16 px-3 py-2 rounded-xl border border-stone-200"
                />
              </div>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Máscara de CEP</span>
              <input
                type="text"
                value={locForm.zipMask}
                onChange={(e) => setLocForm({ ...locForm, zipMask: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Máscara de Telefone</span>
              <input
                type="text"
                value={locForm.phoneMask}
                onChange={(e) => setLocForm({ ...locForm, phoneMask: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </label>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'currency-taxes') {
    if (!currTaxForm) return null;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle size={18} className="shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Aviso Fiscal Obrigatório:</strong> {currTaxForm.fiscalIntegrationDisclaimer}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Coins size={17} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                Moeda Principal e Parâmetros Tributários Referenciais
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSaveCurrencyTaxes}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Moeda e Impostos
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Moeda principal</span>
              <select
                value={currTaxForm.currencyCode}
                onChange={(e) =>
                  setCurrTaxForm({ ...currTaxForm, currencyCode: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="BRL">BRL — Real Brasileiro</option>
                <option value="USD">USD — Dólar (futuro)</option>
                <option value="EUR">EUR — Euro (futuro)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Símbolo monetário</span>
              <input
                type="text"
                value={currTaxForm.currencySymbol}
                onChange={(e) =>
                  setCurrTaxForm({ ...currTaxForm, currencySymbol: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Casas decimais</span>
              <input
                type="number"
                min={0}
                max={4}
                value={currTaxForm.decimalPlaces}
                onChange={(e) =>
                  setCurrTaxForm({
                    ...currTaxForm,
                    decimalPlaces: Math.min(4, Math.max(0, Number(e.target.value) || 2)),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Posição do símbolo</span>
              <select
                value={currTaxForm.symbolPosition}
                onChange={(e) =>
                  setCurrTaxForm({
                    ...currTaxForm,
                    symbolPosition: e.target.value as 'before' | 'after',
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="before">Antes (R$ 100,00)</option>
                <option value="after">Depois (100,00 R$)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Regime tributário referencial</span>
              <select
                value={currTaxForm.taxRegime}
                onChange={(e) =>
                  setCurrTaxForm({
                    ...currTaxForm,
                    taxRegime: e.target.value as CurrencyAndTaxSettings['taxRegime'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="A definir no backend">A definir no backend</option>
                <option value="Simples Nacional">Simples Nacional (referência)</option>
                <option value="Lucro Presumido">Lucro Presumido (referência)</option>
                <option value="Lucro Real">Lucro Real (referência)</option>
                <option value="MEI">MEI (referência)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">CNAE principal (referência)</span>
              <input
                type="text"
                value={currTaxForm.cnaeCode}
                onChange={(e) =>
                  setCurrTaxForm({ ...currTaxForm, cnaeCode: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">
                Alíquota referencial demonstrativa (%)
              </span>
              <input
                type="number"
                min={0}
                max={60}
                step={0.1}
                value={currTaxForm.demoRatePercent}
                onChange={(e) =>
                  setCurrTaxForm({
                    ...currTaxForm,
                    demoRatePercent: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="flex items-center gap-2 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
              <input
                type="checkbox"
                checked={currTaxForm.showEstimatedTaxNoticeOnCheckout}
                onChange={(e) =>
                  setCurrTaxForm({
                    ...currTaxForm,
                    showEstimatedTaxNoticeOnCheckout: e.target.checked,
                  })
                }
                className="rounded border-stone-300 text-brand-900"
              />
              <span className="font-semibold text-stone-800">
                Exibir nota informativa referencial
              </span>
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-stone-700">
              Observações e classificações fiscais futuras (NCM/CFOP via backend/ERP)
            </span>
            <textarea
              rows={2}
              value={currTaxForm.taxClassificationNote}
              onChange={(e) =>
                setCurrTaxForm({ ...currTaxForm, taxClassificationNote: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>
      </div>
    );
  }

  // mode === 'seo'
  if (!seoForm) return null;

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <Search size={17} className="text-brand-800" />
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Configurações de SEO e Indexação
            </h3>
            <p className="text-[11px] text-stone-500">
              Sincronizado diretamente com o módulo Aparência da Loja (sem segunda cópia).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/admin/aparencia?aba=seo"
            className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            Abrir em Aparência
          </Link>
          <button
            type="button"
            onClick={handleSaveSeo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <Save size={14} /> Publicar SEO
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1 md:col-span-2">
          <span className="font-semibold text-stone-700">Título SEO da Home</span>
          <input
            type="text"
            value={seoForm.homeTitle}
            onChange={(e) => setSeoForm({ ...seoForm, homeTitle: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-stone-200"
          />
        </label>

        <label className="space-y-1 md:col-span-2">
          <span className="font-semibold text-stone-700">Meta Description da Home</span>
          <textarea
            rows={2}
            value={seoForm.homeDescription}
            onChange={(e) => setSeoForm({ ...seoForm, homeDescription: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-stone-200"
          />
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Sufixo padrão dos títulos</span>
          <input
            type="text"
            value={seoForm.defaultTitleSuffix}
            onChange={(e) =>
              setSeoForm({ ...seoForm, defaultTitleSuffix: e.target.value })
            }
            className="w-full px-3 py-2 rounded-xl border border-stone-200"
          />
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-stone-700">Diretiva Robots</span>
          <input
            type="text"
            value={seoForm.robotsDirective}
            onChange={(e) => setSeoForm({ ...seoForm, robotsDirective: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
          />
        </label>

        <label className="space-y-1 md:col-span-2">
          <span className="font-semibold text-stone-700">Palavras-chave (Keywords)</span>
          <input
            type="text"
            value={seoForm.keywords}
            onChange={(e) => setSeoForm({ ...seoForm, keywords: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-stone-200"
          />
        </label>
      </div>
    </div>
  );
}
