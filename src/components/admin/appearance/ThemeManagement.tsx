import { useState, type ChangeEvent } from 'react';
import {
  Check,
  Download,
  History,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  useAppearanceMutations,
  useAppearanceVersionsQuery,
} from '../../../hooks/useAppearance';
import { ThemeService } from '../../../services/themeService';
import { AppearanceService } from '../../../services/appearanceService';
import { useToast } from '../../../contexts/ToastContext';
import type { StoreAppearanceConfig, ThemeKey } from '../../../types/appearance';

interface ThemeManagementProps {
  draft: StoreAppearanceConfig;
}

export function ThemeManagement({ draft }: ThemeManagementProps) {
  const { showToast } = useToast();
  const presets = ThemeService.getAllPresets();
  const { data: versions = [] } = useAppearanceVersionsQuery();
  const {
    applyThemeMutation,
    restoreVersionMutation,
  } = useAppearanceMutations();

  const [updateHeroCopy, setUpdateHeroCopy] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');

  async function handleApplyTheme(themeId: ThemeKey) {
    await applyThemeMutation.mutateAsync({
      themeId,
      updateRecommendedHeroCopy: updateHeroCopy,
    });
    showToast(
      'Tema aplicado no Rascunho! Confira na Pré-visualização antes de publicar.',
      'success'
    );
  }

  function handleExportJson(source: 'draft' | 'published') {
    const payload = AppearanceService.exportThemeJson(source);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meular-tema-${payload.config.themeId}-${source}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Configuração de tema exportada em JSON seguro!', 'success');
  }

  function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        try {
          AppearanceService.importThemeJson(reader.result);
          showToast('Tema JSON importado para o Rascunho com validação!', 'success');
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Erro ao importar JSON.',
            'error'
          );
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function handleImportText() {
    if (!importJsonText.trim()) return;
    try {
      AppearanceService.importThemeJson(importJsonText);
      setImportJsonText('');
      showToast('JSON aplicado ao Rascunho com sucesso!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'JSON inválido para importação.',
        'error'
      );
    }
  }

  async function handleRestoreVersion(versionId: string) {
    await restoreVersionMutation.mutateAsync(versionId);
    showToast(
      'Versão restaurada para o Rascunho. Clique em "Publicar Alterações" se desejar ativá-la.',
      'info'
    );
  }

  return (
    <div className="space-y-6">
      {/* Garantia de Preservação dos Dados de Negócio */}
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
        <ShieldCheck size={18} className="text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-950">
          <p className="font-extrabold">Troca de Tema 100% Segura para Seus Dados</p>
          <p className="mt-0.5">
            Aplicar qualquer tema abaixo altera apenas cores, tipografia, espaçamentos e estética da vitrine. Seus produtos, categorias, estoque, clientes, pedidos, entregas, pagamentos e promoções permanecem intocados.
          </p>
        </div>
      </div>

      {/* Galeria de 4 Temas Prontos */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
              <Sparkles size={17} className="text-brand-800" />
              Temas Prontos para Aplicar
            </h3>
            <p className="text-xs text-stone-500">
              Alterne facilmente entre diferentes estilos mantendo toda a estrutura responsiva da loja.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={updateHeroCopy}
              onChange={(e) => setUpdateHeroCopy(e.target.checked)}
              className="accent-brand-900"
            />
            Aplicar também chamada sugerida no Hero Banner
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {presets.map((preset) => {
            const isActive = draft.themeId === preset.id;
            return (
              <article
                key={preset.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                  isActive
                    ? 'border-brand-900 bg-brand-50/40 ring-2 ring-brand-700/15'
                    : 'border-stone-200 bg-white'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                        {preset.segmentLabel}
                      </span>
                      <h4 className="text-sm font-extrabold text-stone-900 mt-0.5">
                        {preset.name}
                      </h4>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-brand-900 text-white'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {isActive ? 'Ativo no Rascunho' : preset.previewBadge}
                    </span>
                  </div>

                  {/* Mini paleta */}
                  <div className="flex items-center gap-2">
                    {[
                      preset.colors.primaryDark,
                      preset.colors.primary,
                      preset.colors.secondary,
                      preset.colors.accent,
                      preset.colors.background,
                    ].map((hex, i) => (
                      <span
                        key={`${preset.id}-${i}`}
                        style={{ backgroundColor: hex }}
                        className="w-7 h-7 rounded-lg border border-stone-200 shadow-2xs"
                        title={hex}
                      />
                    ))}
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleApplyTheme(preset.id)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-brand-900 text-white hover:bg-brand-800'
                  }`}
                >
                  <Check size={14} />
                  {isActive ? 'Reaplicar Este Tema no Rascunho' : 'Aplicar Este Tema no Rascunho'}
                </button>
              </article>
            );
          })}
        </div>
      </div>

      {/* Exportação & Importação JSON */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              Exportação & Importação de Tema (JSON)
            </h3>
            <p className="text-xs text-stone-500">
              Arquivo versionado contendo apenas configurações visuais — sem dados de clientes, pedidos ou segredos.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleExportJson('draft')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-800 hover:bg-stone-50 cursor-pointer"
            >
              <Download size={14} />
              Exportar Rascunho JSON
            </button>
            <button
              type="button"
              onClick={() => handleExportJson('published')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
            >
              <Download size={14} />
              Exportar Publicado JSON
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
          <div className="space-y-2">
            <p className="text-xs font-bold text-stone-700">Importar Arquivo JSON</p>
            <label className="flex items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed border-stone-300 hover:border-brand-700 bg-stone-50 text-xs font-bold text-stone-700 cursor-pointer">
              <Upload size={16} />
              <span>Selecionar arquivo .json exportado</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="sr-only"
              />
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-stone-700">Ou colar JSON de tema</p>
            <textarea
              rows={3}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder='{"format": "meular-theme-export-v1", ...}'
              className="w-full p-2.5 rounded-xl border border-stone-200 font-mono text-[11px]"
            />
            <button
              type="button"
              onClick={handleImportText}
              disabled={!importJsonText.trim()}
              className="px-4 py-2 rounded-xl bg-stone-800 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
            >
              Validar e Carregar no Rascunho
            </button>
          </div>
        </div>
      </div>

      {/* Histórico de Versões Publicadas */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <History size={17} className="text-brand-800" />
          <h3 className="text-base font-extrabold text-stone-900">
            Histórico de Versões Publicadas ({versions.length})
          </h3>
        </div>

        <div className="space-y-2.5">
          {versions.map((ver, index) => (
            <div
              key={ver.id}
              className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-stone-900">
                    {ver.label}
                  </span>
                  {index === 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                      Última Publicada
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-600 mt-0.5">
                  {ver.changeSummary}
                </p>
                <p className="text-[10px] text-stone-400 mt-0.5">
                  Publicado em {new Date(ver.publishedAt).toLocaleString('pt-BR')} • Por {ver.author}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRestoreVersion(ver.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-xs font-bold text-stone-700 shrink-0 cursor-pointer"
              >
                <RotateCcw size={13} />
                Restaurar para Rascunho
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
