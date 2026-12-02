import { INITIAL_EXTERNAL_INTEGRATIONS } from '../data/settingsSeed';
import type { ExternalIntegrationConfig } from '../types/settings';
import { AuditService } from './auditService';

const INTEGRATIONS_STORAGE_KEY = 'meular_demo_integrations_v1';

export const INTEGRATIONS_UPDATED_EVENT = 'meular:integrations-updated';

function emitIntegrationsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(INTEGRATIONS_UPDATED_EVENT));
  }
}

function readList(): ExternalIntegrationConfig[] {
  try {
    const raw = localStorage.getItem(INTEGRATIONS_STORAGE_KEY);
    if (!raw) {
      const seed = structuredClone(INITIAL_EXTERNAL_INTEGRATIONS);
      localStorage.setItem(INTEGRATIONS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as ExternalIntegrationConfig[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : structuredClone(INITIAL_EXTERNAL_INTEGRATIONS);
  } catch {
    return structuredClone(INITIAL_EXTERNAL_INTEGRATIONS);
  }
}

function writeList(list: ExternalIntegrationConfig[]) {
  try {
    localStorage.setItem(INTEGRATIONS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
  emitIntegrationsUpdated();
}

export const IntegrationService = {
  getIntegrations(): ExternalIntegrationConfig[] {
    return readList();
  },

  configureIntegration(
    integrationId: string,
    payload: {
      publicIdentifierValue: string;
      endpointOrDocsHint?: string;
    },
    actorName = 'Ana Paula Silva (Demo)'
  ): ExternalIntegrationConfig {
    const list = readList();
    const target = list.find((i) => i.id === integrationId);
    if (!target) throw new Error('Integração não encontrada.');

    const now = new Date().toISOString().slice(0, 19);
    const updated: ExternalIntegrationConfig = {
      ...target,
      publicIdentifierValue: payload.publicIdentifierValue.trim(),
      endpointOrDocsHint:
        payload.endpointOrDocsHint?.trim() || target.endpointOrDocsHint,
      status: payload.publicIdentifierValue.trim()
        ? 'configured_backend_pending'
        : 'not_connected_demo',
      lastUpdatedAt: now,
      history: [
        {
          id: `ih-${Date.now()}`,
          timestamp: now,
          actor: actorName,
          action: 'Parâmetros públicos preparados',
          note: 'Identificador salvo para sincronização futura no backend Laravel. Nenhuma chave privada armazenada no navegador.',
        },
        ...target.history,
      ].slice(0, 15),
    };

    writeList(list.map((i) => (i.id === integrationId ? updated : i)));
    AuditService.logActivity({
      userId: 'usr-settings-actor',
      userName: actorName,
      activityType: 'Configuração de Integração',
      module: 'configuracoes',
      description: `Integração "${target.name}" preparada para conexão no backend Laravel.`,
      targetRecordId: target.id,
      outcome: 'Sucesso',
    });
    return updated;
  },

  disconnectIntegration(
    integrationId: string,
    actorName = 'Ana Paula Silva (Demo)'
  ): ExternalIntegrationConfig {
    const list = readList();
    const target = list.find((i) => i.id === integrationId);
    if (!target) throw new Error('Integração não encontrada.');

    const now = new Date().toISOString().slice(0, 19);
    const updated: ExternalIntegrationConfig = {
      ...target,
      publicIdentifierValue: '',
      status: 'not_connected_demo',
      lastUpdatedAt: now,
      history: [
        {
          id: `ih-${Date.now()}`,
          timestamp: now,
          actor: actorName,
          action: 'Integração desconectada (Demo)',
          note: 'Identificadores locais removidos.',
        },
        ...target.history,
      ].slice(0, 15),
    };

    writeList(list.map((i) => (i.id === integrationId ? updated : i)));
    AuditService.logActivity({
      userId: 'usr-settings-actor',
      userName: actorName,
      activityType: 'Desconexão de Integração',
      module: 'configuracoes',
      description: `Integração "${target.name}" redefinida para não conectada.`,
      targetRecordId: target.id,
      outcome: 'Sucesso',
    });
    return updated;
  },
};
