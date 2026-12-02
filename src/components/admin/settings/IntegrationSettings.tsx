import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Plug,
  PowerOff,
  Save,
  Settings2,
  ShieldAlert,
} from 'lucide-react';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  useIntegrationsQuery,
  useSettingsMutationHelper,
} from '../../../hooks/useSettings';
import { IntegrationService } from '../../../services/integrationService';
import type { ExternalIntegrationConfig } from '../../../types/settings';

export function IntegrationSettings() {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useSettingsMutationHelper();
  const { data: integrations = [] } = useIntegrationsQuery();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [identifierInput, setIdentifierInput] = useState('');
  const [endpointInput, setEndpointInput] = useState('');

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const openEditor = (item: ExternalIntegrationConfig) => {
    setEditingId(item.id);
    setIdentifierInput(item.publicIdentifierValue);
    setEndpointInput(item.endpointOrDocsHint);
  };

  const handleSaveIntegration = (id: string) => {
    mut.mutate(
      () =>
        IntegrationService.configureIntegration(
          id,
          {
            publicIdentifierValue: identifierInput,
            endpointOrDocsHint: endpointInput,
          },
          actorName
        ),
      {
        onSuccess: () => {
          setEditingId(null);
          showToast(
            'Identificador público salvo. Conexão efetiva ocorrerá via Laravel Backend.',
            'success'
          );
        },
      }
    );
  };

  const handleDisconnect = (id: string, name: string) => {
    mut.mutate(() => IntegrationService.disconnectIntegration(id, actorName), {
      onSuccess: () => {
        if (editingId === id) setEditingId(null);
        showToast(`Integração "${name}" desconectada na base demonstrativa.`, 'info');
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
        <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-700" />
        <div>
          <strong>Sem Conexões Reais ou Chaves Privadas no Navegador:</strong> Nenhuma integração
          abaixo está conectada em tempo real nem realiza testes fictícios de conexão. Informe
          apenas identificadores públicos (ex.: Measurement ID, Container ID, remetente). Tokens e
          segredos deverão residir exclusivamente no backend <strong>Laravel + .env/Vault</strong>.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {integrations.map((item) => {
          const isEditing = editingId === item.id;
          const isPrepared = item.status === 'configured_backend_pending';

          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-brand-900/10 text-brand-900 flex items-center justify-center shrink-0">
                    <Plug size={17} />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-stone-900">{item.name}</h4>
                    <p className="text-[11px] text-stone-500 mt-0.5">{item.description}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isPrepared
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {isPrepared ? (
                    <>
                      <CheckCircle2 size={11} /> Preparada (Aguarda Laravel)
                    </>
                  ) : (
                    <>
                      <AlertCircle size={11} /> Não Conectada
                    </>
                  )}
                </span>
              </div>

              <div className="text-[11px] text-stone-600 space-y-1 bg-stone-50 p-3 rounded-xl border border-stone-100">
                <p>
                  <strong>Tipo de conexão:</strong> {item.connectionType}
                </p>
                <p>
                  <strong>Campos requeridos no servidor:</strong>{' '}
                  {item.requiredSettingsLabels.join(', ')}
                </p>
                {item.publicIdentifierValue && (
                  <p className="font-mono text-stone-800">
                    <strong>Identificador público:</strong> {item.publicIdentifierValue}
                  </p>
                )}
                <p className="font-mono text-stone-500 truncate" title={item.endpointOrDocsHint}>
                  Referência API: {item.endpointOrDocsHint}
                </p>
              </div>

              {isEditing && (
                <div className="p-3.5 rounded-xl border border-brand-800/30 bg-brand-50/20 space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="font-semibold text-stone-700">
                      Identificador público (nunca insira tokens privados ou senhas)
                    </span>
                    <input
                      type="text"
                      value={identifierInput}
                      onChange={(e) => setIdentifierInput(e.target.value)}
                      placeholder="Ex.: G-XXXXXXXXXX ou domínio público"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-stone-700">
                      Endpoint / Referência Backend Laravel
                    </span>
                    <input
                      type="text"
                      value={endpointInput}
                      onChange={(e) => setEndpointInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white font-mono"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveIntegration(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-900 text-white font-semibold hover:bg-brand-800 cursor-pointer"
                    >
                      <Save size={13} /> Salvar Parâmetros Públicos
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditor(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50 cursor-pointer"
                  >
                    <Settings2 size={13} /> Configurar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDisconnect(item.id, item.name)}
                    disabled={!isPrepared && !item.publicIdentifierValue}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
                  >
                    <PowerOff size={13} /> Desconectar
                  </button>
                </div>
                {item.lastUpdatedAt && (
                  <span className="text-[10px] text-stone-400 inline-flex items-center gap-1">
                    <Clock size={11} /> {item.lastUpdatedAt.replace('T', ' ').slice(0, 16)}
                  </span>
                )}
              </div>

              {item.history.length > 0 && (
                <div className="pt-2 border-t border-stone-100 space-y-1 text-[11px] text-stone-500">
                  <p className="font-semibold text-stone-700">Histórico recente:</p>
                  {item.history.slice(0, 2).map((h) => (
                    <p key={h.id}>
                      {h.timestamp.replace('T', ' ').slice(0, 16)} — <strong>{h.action}</strong>{' '}
                      ({h.actor})
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
