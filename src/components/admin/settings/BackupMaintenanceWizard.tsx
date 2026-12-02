import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Layers,
  RefreshCw,
  Rocket,
  Save,
  Server,
  ShieldCheck,
  SkipForward,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LARAVEL_SETTINGS_CONTRACT } from '../../../data/settingsSeed';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  useBackupsQuery,
  useMaintenanceQuery,
  usePlatformSettingsQuery,
  useSettingsMutationHelper,
} from '../../../hooks/useSettings';
import {
  BACKUP_CATEGORY_MAP,
  BackupService,
  type RestorePreviewResult,
} from '../../../services/backupService';
import { ConfigurationService } from '../../../services/configurationService';
import {
  MaintenanceService,
  type IntegrityCheckReport,
} from '../../../services/maintenanceService';
import type {
  BackupCategoryKey,
  MaintenanceSettingsState,
  SettingsTabKey,
  SystemPreferencesConfig,
} from '../../../types/settings';

interface BackupMaintenanceWizardProps {
  mode: 'backup' | 'maintenance' | 'system-preferences' | 'wizard';
  onNavigateTab: (tab: SettingsTabKey) => void;
}

const ALL_BACKUP_CATEGORIES = Object.keys(BACKUP_CATEGORY_MAP) as BackupCategoryKey[];

export function BackupMaintenanceWizard({
  mode,
  onNavigateTab,
}: BackupMaintenanceWizardProps) {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useSettingsMutationHelper();

  const { data: settings } = usePlatformSettingsQuery();
  const { data: backups = [] } = useBackupsQuery();
  const { data: maintenanceData } = useMaintenanceQuery();

  // Estados Backup / Restauração
  const [selectedCats, setSelectedCats] = useState<BackupCategoryKey[]>([
    'settings',
    'products',
    'categories',
  ]);
  const [backupNote, setBackupNote] = useState('');
  const [restoreJsonInput, setRestoreJsonInput] = useState('');
  const [restorePreview, setRestorePreview] = useState<RestorePreviewResult | null>(null);
  const [confirmRestoreModal, setConfirmRestoreModal] = useState(false);

  // Estados Manutenção
  const [maintForm, setMaintForm] = useState<MaintenanceSettingsState | null>(null);
  const [integrityReport, setIntegrityReport] = useState<IntegrityCheckReport | null>(null);
  const [confirmCacheClear, setConfirmCacheClear] = useState(false);

  // Estados Preferências do Sistema
  const [sysForm, setSysForm] = useState<SystemPreferencesConfig | null>(null);

  useEffect(() => {
    if (maintenanceData) setMaintForm(maintenanceData);
  }, [maintenanceData]);

  useEffect(() => {
    if (settings) setSysForm(settings.systemPreferences);
  }, [settings]);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const handleExportSnapshot = () => {
    if (selectedCats.length === 0) {
      showToast('Selecione ao menos uma categoria para exportar.', 'error');
      return;
    }
    mut.mutate(
      () => BackupService.generateSnapshot(selectedCats, backupNote, actorName),
      {
        onSuccess: (result) => {
          const { jsonString, record } = result as ReturnType<
            typeof BackupService.generateSnapshot
          >;
          const blob = new Blob([jsonString], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `meular-demo-backup-${record.id}.json`;
          a.click();
          URL.revokeObjectURL(url);
          setBackupNote('');
          showToast(
            `Snapshot demonstrativo exportado (${record.recordCount} registros).`,
            'success'
          );
        },
      }
    );
  };

  const handlePreviewRestore = () => {
    const preview = BackupService.previewRestoreJson(restoreJsonInput);
    setRestorePreview(preview);
    if (!preview.valid) {
      showToast(preview.error || 'Arquivo inválido.', 'error');
    }
  };

  const handleConfirmRestore = () => {
    mut.mutate(() => BackupService.applyConfirmedRestore(restoreJsonInput, actorName), {
      onSuccess: () => {
        setConfirmRestoreModal(false);
        setRestoreJsonInput('');
        setRestorePreview(null);
        showToast(
          'Restauração demonstrativa aplicada nos blocos locais autorizados.',
          'success'
        );
      },
    });
  };

  const handleSaveMaintenance = () => {
    if (!maintForm) return;
    mut.mutate(
      () =>
        MaintenanceService.saveState(
          {
            maintenanceMode: maintForm.maintenanceMode,
            publicTitle: maintForm.publicTitle,
            publicMessage: maintForm.publicMessage,
            expectedReturnText: maintForm.expectedReturnText,
            showAdminBypassNotice: maintForm.showAdminBypassNotice,
            adminNotice: maintForm.adminNotice,
          },
          actorName,
          maintForm.maintenanceMode
            ? 'Ativação do Modo de Manutenção'
            : 'Atualização de Manutenção'
        ),
      {
        onSuccess: () => {
          showToast('Configurações de manutenção salvas.', 'success');
        },
      }
    );
  };

  const handleClearTempUiCache = () => {
    mut.mutate(() => MaintenanceService.clearTemporaryUiDataOnly(actorName), {
      onSuccess: (res) => {
        const out = res as ReturnType<typeof MaintenanceService.clearTemporaryUiDataOnly>;
        setConfirmCacheClear(false);
        showToast(
          `Limpeza segura concluída (${out.removedKeysCount} item(ns) temporário(s)). Pedidos, clientes e financeiro intactos.`,
          'success'
        );
      },
    });
  };

  const handleRunIntegrity = () => {
    mut.mutate(() => MaintenanceService.runInterfaceIntegrityCheck(actorName), {
      onSuccess: (report) => {
        setIntegrityReport(report as IntegrityCheckReport);
        showToast('Diagnóstico local da interface concluído.', 'info');
      },
    });
  };

  const handleSaveSystemPrefs = () => {
    if (!sysForm) return;
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'systemPreferences',
          sysForm,
          actorName,
          'Preferências globais do sistema atualizadas.'
        ),
      {
        onSuccess: () => {
          showToast('Preferências do sistema atualizadas.', 'success');
        },
      }
    );
  };

  if (mode === 'backup') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle size={18} className="shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Backup Demonstrativo (Não substitui backup de servidor):</strong> Esta
            ferramenta exporta e restaura apenas snapshots locais em JSON do navegador para fins de
            teste. O backup oficial e criptografado do banco MySQL 8.4 e mídias será executado no
            servidor Laravel / infraestrutura de hospedagem.
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Exportação */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
              <Download size={17} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                Exportar Snapshot Demonstrativo
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {ALL_BACKUP_CATEGORIES.map((cat) => {
                const info = BACKUP_CATEGORY_MAP[cat];
                const checked = selectedCats.includes(cat);
                return (
                  <label
                    key={cat}
                    className="flex items-start gap-2 p-3 rounded-xl border border-stone-200 bg-stone-50/80 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedCats((prev) =>
                          e.target.checked
                            ? [...prev, cat]
                            : prev.filter((c) => c !== cat)
                        )
                      }
                      className="mt-0.5 rounded border-stone-300 text-brand-900"
                    />
                    <div>
                      <p className="font-bold text-stone-900">{info.label}</p>
                      <p className="text-[10px] text-stone-500">{info.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-stone-700">Observação do snapshot</span>
              <input
                type="text"
                value={backupNote}
                onChange={(e) => setBackupNote(e.target.value)}
                placeholder="Ex.: Antes de testar novos valores de entrega..."
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <button
              type="button"
              onClick={handleExportSnapshot}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Download size={14} /> Gerar e Baixar Backup JSON (Demo)
            </button>
          </div>

          {/* Pré-visualização e Restauração */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
              <Upload size={17} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                Pré-visualizar e Restaurar Snapshot (Demo)
              </h3>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-stone-700">
                Selecione um arquivo <code>.json</code> exportado ou cole o conteúdo abaixo
              </span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then((txt) => {
                    setRestoreJsonInput(txt);
                    setRestorePreview(BackupService.previewRestoreJson(txt));
                  });
                }}
                className="block w-full text-xs text-stone-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-stone-200 file:bg-stone-100 file:text-stone-800 file:font-semibold"
              />
            </label>

            <textarea
              rows={5}
              value={restoreJsonInput}
              onChange={(e) => {
                setRestoreJsonInput(e.target.value);
                setRestorePreview(null);
              }}
              placeholder='Cole aqui o JSON schema "meular_demo_backup_v1"...'
              className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono text-[11px]"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePreviewRestore}
                disabled={!restoreJsonInput.trim()}
                className="px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
              >
                Pré-visualizar Conteúdo
              </button>
              {restorePreview?.valid && (
                <button
                  type="button"
                  onClick={() => setConfirmRestoreModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                >
                  Restaurar (Exige Confirmação)
                </button>
              )}
            </div>

            {restorePreview && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  restorePreview.valid
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                {restorePreview.valid ? (
                  <div className="space-y-1">
                    <p className="font-bold">Snapshot válido para restauração:</p>
                    <p>Exportado em: {restorePreview.exportedAt || 'N/D'}</p>
                    <p>
                      Categorias:{' '}
                      {restorePreview.categories
                        .map((c) => BACKUP_CATEGORY_MAP[c]?.label || c)
                        .join(', ')}
                    </p>
                    <p>Blocos reconhecidos: {restorePreview.keysToRestore.length}</p>
                  </div>
                ) : (
                  <p>{restorePreview.error}</p>
                )}
              </div>
            )}

            {confirmRestoreModal && (
              <div className="p-4 rounded-xl border-2 border-rose-300 bg-rose-50 space-y-3 text-xs">
                <p className="font-bold text-rose-900">
                  Confirmar substituição dos dados locais demonstrativos?
                </p>
                <p className="text-rose-800">
                  Esta operação substituirá os dados atuais das categorias incluídas no snapshot.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmRestore}
                    className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    Sim, Confirmar Restauração
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRestoreModal(false)}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Histórico de backups */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 flex items-center gap-2">
            <HardDrive size={16} className="text-brand-800" />
            <h3 className="text-sm font-bold text-stone-900">
              Histórico de Snapshots Gerados ({backups.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Data / Responsável</th>
                  <th className="px-4 py-3 font-semibold">Conteúdo Incluído</th>
                  <th className="px-4 py-3 font-semibold">Tamanho / Itens</th>
                  <th className="px-4 py-3 font-semibold">Observação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {backups.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-[11px] text-stone-800">
                        {b.createdAt.replace('T', ' ').slice(0, 16)}
                      </p>
                      <p className="text-[11px] text-stone-500">{b.createdBy}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {b.categories.map((c) => (
                          <span
                            key={c}
                            className="px-2 py-0.5 rounded-md bg-stone-100 text-[11px] font-medium"
                          >
                            {BACKUP_CATEGORY_MAP[c]?.label || c}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      {(b.sizeBytes / 1024).toFixed(1)} KB • {b.recordCount} item(ns)
                    </td>
                    <td className="px-4 py-3 text-stone-600">{b.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'maintenance') {
    if (!maintForm) return null;

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Wrench size={17} className="text-brand-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Controle de Manutenção da Loja Pública
                </h3>
                <p className="text-[11px] text-stone-500">
                  Versão: <span className="font-mono">{maintForm.appVersion}</span> •{' '}
                  {maintForm.environmentStatusLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveMaintenance}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Manutenção
            </button>
          </div>

          <label className="flex items-center justify-between gap-4 p-4 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer text-xs">
            <div>
              <p className="font-bold text-stone-900">
                Ativar Modo de Manutenção na Vitrine Pública
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                {maintForm.adminNotice}
              </p>
            </div>
            <input
              type="checkbox"
              checked={maintForm.maintenanceMode}
              onChange={(e) =>
                setMaintForm({ ...maintForm, maintenanceMode: e.target.checked })
              }
              className="h-5 w-5 rounded border-stone-300 text-brand-900"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Título da tela pública</span>
              <input
                type="text"
                value={maintForm.publicTitle}
                onChange={(e) =>
                  setMaintForm({ ...maintForm, publicTitle: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Previsão de retorno</span>
              <input
                type="text"
                value={maintForm.expectedReturnText}
                onChange={(e) =>
                  setMaintForm({ ...maintForm, expectedReturnText: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-stone-700">Mensagem pública aos visitantes</span>
              <textarea
                rows={2}
                value={maintForm.publicMessage}
                onChange={(e) =>
                  setMaintForm({ ...maintForm, publicMessage: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-stone-700">Aviso interno administrativo</span>
              <input
                type="text"
                value={maintForm.adminNotice}
                onChange={(e) =>
                  setMaintForm({ ...maintForm, adminNotice: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>
          </div>
        </div>

        {/* Ferramentas Seguras */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3 text-xs">
            <h4 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Trash2 size={16} className="text-brand-800" />
              Limpeza Segura de Dados Temporários de Interface
            </h4>
            <p className="text-stone-600 leading-relaxed">
              Remove exclusivamente caches efêmeros de interface (preferências temporárias de busca
              e avisos dispensados). <strong>Nunca</strong> remove pedidos, clientes, produtos,
              estoque, financeiro ou auditoria.
            </p>
            {!confirmCacheClear ? (
              <button
                type="button"
                onClick={() => setConfirmCacheClear(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 font-semibold text-stone-800 cursor-pointer"
              >
                <Trash2 size={13} /> Limpar Apenas Cache Temporário UI
              </button>
            ) : (
              <div className="p-3 rounded-xl border border-amber-300 bg-amber-50 space-y-2">
                <p className="font-bold text-amber-950">
                  Confirmar limpeza somente de chaves temporárias de interface?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleClearTempUiCache}
                    className="px-3 py-1.5 rounded-lg bg-brand-900 text-white font-bold cursor-pointer"
                  >
                    Confirmar Limpeza Segura
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCacheClear(false)}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3 text-xs">
            <h4 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <RefreshCw size={16} className="text-brand-800" />
              Verificação de Integridade da Interface
            </h4>
            <p className="text-stone-600 leading-relaxed">
              Valida a consistência JSON dos repositórios locais de configurações, catálogo,
              pedidos, finanças e segurança.
            </p>
            <button
              type="button"
              onClick={handleRunIntegrity}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-900 text-white font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <ShieldCheck size={14} /> Executar Diagnóstico Local
            </button>

            {integrityReport && (
              <div className="space-y-1.5 pt-2">
                {integrityReport.checks.map((c) => (
                  <div
                    key={c.area}
                    className="flex items-center justify-between p-2 rounded-lg bg-stone-50 border border-stone-100"
                  >
                    <span className="font-semibold text-stone-800">{c.area}</span>
                    <span
                      className={`text-[11px] font-bold ${
                        c.ok ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {c.ok ? 'Íntegro' : 'Verificar'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Histórico de Manutenção */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100">
            <h3 className="text-sm font-bold text-stone-900">
              Histórico de Manutenção ({maintForm.history.length})
            </h3>
          </div>
          <div className="divide-y divide-stone-100 text-xs">
            {maintForm.history.slice(0, 10).map((h) => (
              <div key={h.id} className="px-5 py-3 flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-bold text-stone-900">{h.action}</p>
                  <p className="text-stone-600">{h.details}</p>
                </div>
                <div className="text-right text-[11px] text-stone-500">
                  <p>{h.timestamp.replace('T', ' ').slice(0, 16)}</p>
                  <p>{h.actor}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'wizard') {
    if (!settings) return null;
    const steps = settings.setupWizardSteps;
    const doneCount = steps.filter((s) => s.completed || (s.optional && s.skipped)).length;
    const pct = Math.round((doneCount / steps.length) * 100);

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <Rocket size={17} className="text-brand-800" />
                Assistente de Configuração Inicial da Loja (10 Etapas)
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Salve e retome a qualquer momento — o painel administrativo nunca é bloqueado
                enquanto o assistente estiver pendente.
              </p>
            </div>
            <div className="text-right">
              <p className="text-xl font-extrabold text-brand-900">{pct}%</p>
              <p className="text-[11px] text-stone-500">
                {doneCount} de {steps.length} etapas concluídas/puladas
              </p>
            </div>
          </div>

          <div className="w-full h-2.5 rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full bg-brand-800 rounded-full transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="space-y-2.5 pt-2">
            {steps.map((step) => (
              <div
                key={step.id}
                className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold shrink-0 ${
                      step.completed
                        ? 'bg-emerald-600 text-white'
                        : step.skipped
                          ? 'bg-stone-300 text-stone-700'
                          : 'bg-brand-900 text-white'
                    }`}
                  >
                    {step.order}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-stone-900">{step.title}</p>
                      {step.optional && (
                        <span className="px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 text-[10px] font-semibold">
                          Opcional
                        </span>
                      )}
                      {step.completed && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold inline-flex items-center gap-1">
                          <CheckCircle2 size={10} /> Concluída
                        </span>
                      )}
                      {!step.completed && step.skipped && (
                        <span className="px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 text-[10px] font-bold">
                          Pulada
                        </span>
                      )}
                    </div>
                    <p className="text-stone-600 mt-0.5">{step.description}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {step.targetTab === 'appearance-external' ? (
                    <Link
                      to="/admin/aparencia"
                      className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white font-semibold text-stone-800 hover:bg-stone-100"
                    >
                      Configurar Aparência
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigateTab(step.targetTab as SettingsTabKey)}
                      className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white font-semibold text-stone-800 hover:bg-stone-100 cursor-pointer"
                    >
                      Abrir Etapa
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      mut.mutate(() =>
                        ConfigurationService.updateWizardStep(
                          step.id,
                          { completed: !step.completed, skipped: false },
                          actorName
                        )
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                      step.completed
                        ? 'bg-stone-200 text-stone-800'
                        : 'bg-brand-900 text-white'
                    }`}
                  >
                    {step.completed ? 'Reabrir' : 'Marcar Concluída'}
                  </button>

                  {step.optional && !step.completed && (
                    <button
                      type="button"
                      onClick={() =>
                        mut.mutate(() =>
                          ConfigurationService.updateWizardStep(
                            step.id,
                            { skipped: !step.skipped },
                            actorName
                          )
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 cursor-pointer"
                    >
                      <SkipForward size={12} /> {step.skipped ? 'Desfazer Pulo' : 'Pular'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // mode === 'system-preferences' (Preferências do sistema + Configurações por Módulo + Contrato Hotmart/Laravel)
  if (!sysForm || !settings) return null;

  const modulePreferencesMatrix: Array<{
    module: string;
    summary: string;
    tab: SettingsTabKey | 'appearance-external';
  }> = [
    {
      module: 'Produtos',
      summary: `${settings.products.productsPerPage}/pág • Ordenação: ${settings.products.defaultSort}`,
      tab: 'products',
    },
    {
      module: 'Estoque',
      summary: `Mín. padrão: ${settings.inventory.defaultMinStock} • Valorização: ${settings.inventory.valuationMethod}`,
      tab: 'inventory',
    },
    {
      module: 'Pedidos',
      summary: `Prefixo ${settings.orders.numberPrefix} • Prazo pgto ${settings.orders.paymentDeadlineHours}h`,
      tab: 'orders',
    },
    {
      module: 'Pagamentos',
      summary: 'Modalidades, parcelamento e descontos integrados à Etapa 10',
      tab: 'payments',
    },
    {
      module: 'Logística e Entregas',
      summary: 'Entrega própria, transportadoras, retirada e regiões da Etapa 11',
      tab: 'delivery',
    },
    {
      module: 'Financeiro',
      summary: `Moeda ${settings.financePrefs.primaryCurrency} • Arredondamento ${settings.financePrefs.roundingMode}`,
      tab: 'financial',
    },
    {
      module: 'Clientes & LGPD',
      summary: `Cadastro: ${settings.customers.registrationRequirement}`,
      tab: 'customers',
    },
    {
      module: 'Usuários & Segurança',
      summary: `Sessão ${settings.securityExtended.sessionTimeoutMinutes} min • Auditoria imutável`,
      tab: 'security',
    },
    {
      module: 'Aparência e Temas',
      summary: 'Tema, cores, banners e SEO na Etapa 13',
      tab: 'appearance-external',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Preferências do Sistema & Arquitetura White-Label Hotmart */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Layers size={17} className="text-brand-800" />
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Preferências do Sistema e Arquitetura Reutilizável (Multi-segmento / Hotmart)
              </h3>
              <p className="text-[11px] text-stone-500">
                Separação entre configurações personalizáveis e regras de negócio para futuras
                instalações independentes sem dependência fixa de móveis.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveSystemPrefs}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <Save size={14} /> Salvar Preferências
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {(
            [
              [
                'whiteLabelMode',
                'Modo White-Label (personalização completa de marca e segmento sem código fixo)',
              ],
              [
                'showDemoEducationalBanners',
                'Exibir avisos informativos sobre preparação para Laravel API + MySQL 8.4',
              ],
              ['compactAdminTables', 'Preferir tabelas compactas nos módulos administrativos'],
              ['enableKeyboardShortcuts', 'Habilitar atalhos rápidos de navegação no painel'],
            ] as const
          ).map(([field, label]) => (
            <label
              key={field}
              className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={sysForm[field]}
                onChange={(e) => setSysForm({ ...sysForm, [field]: e.target.checked })}
                className="rounded border-stone-300 text-brand-900"
              />
              <span className="font-semibold text-stone-800">{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Registro Centralizado de Preferências por Módulo */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-stone-900">
          Registro Centralizado de Configurações por Módulo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {modulePreferencesMatrix.map((item) => (
            <div
              key={item.module}
              className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 flex flex-col justify-between gap-2"
            >
              <div>
                <p className="font-bold text-stone-900">{item.module}</p>
                <p className="text-[11px] text-stone-600 mt-0.5">{item.summary}</p>
              </div>
              {item.tab === 'appearance-external' ? (
                <Link
                  to="/admin/aparencia"
                  className="text-[11px] font-bold text-brand-900 hover:underline"
                >
                  Configurar no módulo Aparência →
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigateTab(item.tab as SettingsTabKey)}
                  className="text-left text-[11px] font-bold text-brand-900 hover:underline cursor-pointer"
                >
                  Ajustar preferência →
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Contrato Laravel API + MySQL 8.4 */}
      <div className="bg-brand-950 text-white rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Server size={18} className="text-gold-400" />
          <div>
            <h3 className="text-sm font-bold">
              Contrato Backend Laravel API + PHP + MySQL 8.4 (Configurações)
            </h3>
            <p className="text-xs text-emerald-100/75">
              Estruturado para criptografia de segredos, versionamento, rollback, multi-segmento e licenciamento futuro.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-1.5">
            <p className="font-bold text-gold-400">Endpoints REST Previstos</p>
            <ul className="font-mono text-[11px] text-emerald-100/85 space-y-1">
              {Object.entries(LARAVEL_SETTINGS_CONTRACT.endpoints).map(([k, v]) => (
                <li key={k} className="truncate" title={v}>
                  {v}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-2">
            <p className="font-bold text-gold-400 flex items-center gap-1.5">
              <Database size={13} /> Tabelas MySQL 8.4
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LARAVEL_SETTINGS_CONTRACT.tables.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded-md bg-white/10 font-mono text-[11px]"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-1.5">
            <p className="font-bold text-gold-400">Requisitos de Produção</p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-emerald-100/85">
              {LARAVEL_SETTINGS_CONTRACT.productionRequirements.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
