import { INITIAL_MAINTENANCE_STATE } from '../data/settingsSeed';
import type { MaintenanceSettingsState } from '../types/settings';
import { AuditService } from './auditService';
import { ConfigurationService } from './configurationService';

const MAINTENANCE_KEY = 'meular_demo_maintenance_v1';

const EPHEMERAL_CACHE_PREFIXES = [
  'meular_ui_recent_search',
  'meular_ui_dismissed_banner',
  'meular_temp_',
];

export interface IntegrityCheckReport {
  checkedAt: string;
  healthy: boolean;
  checks: Array<{
    area: string;
    ok: boolean;
    detail: string;
  }>;
}

function readState(): MaintenanceSettingsState {
  try {
    const raw = localStorage.getItem(MAINTENANCE_KEY);
    if (!raw) {
      const seed = structuredClone(INITIAL_MAINTENANCE_STATE);
      localStorage.setItem(MAINTENANCE_KEY, JSON.stringify(seed));
      return seed;
    }
    return {
      ...structuredClone(INITIAL_MAINTENANCE_STATE),
      ...(JSON.parse(raw) as Partial<MaintenanceSettingsState>),
    };
  } catch {
    return structuredClone(INITIAL_MAINTENANCE_STATE);
  }
}

function writeState(state: MaintenanceSettingsState) {
  try {
    localStorage.setItem(MAINTENANCE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota error
  }
}

export const MaintenanceService = {
  getState(): MaintenanceSettingsState {
    return readState();
  },

  saveState(
    patch: Partial<MaintenanceSettingsState>,
    actorName = 'Ana Paula Silva (Demo)',
    actionLabel = 'Atualização de manutenção'
  ): MaintenanceSettingsState {
    const current = readState();
    const now = new Date().toISOString().slice(0, 19);
    const next: MaintenanceSettingsState = {
      ...current,
      ...patch,
      history: [
        {
          id: `mnt-${Date.now()}`,
          timestamp: now,
          actor: actorName,
          action: actionLabel,
          details:
            patch.maintenanceMode !== undefined
              ? `Modo de manutenção ${patch.maintenanceMode ? 'ATIVADO' : 'DESATIVADO'} na vitrine pública (painel /admin preservado).`
              : 'Parâmetros de manutenção atualizados.',
        },
        ...current.history,
      ].slice(0, 30),
    };

    writeState(next);

    // Sincroniza flag com Configurações da Loja
    if (patch.maintenanceMode !== undefined) {
      const settings = ConfigurationService.getSettings();
      const targetStatus = patch.maintenanceMode
        ? 'maintenance'
        : settings.storeOperation.operationalStatus === 'maintenance'
          ? 'open'
          : settings.storeOperation.operationalStatus;

      ConfigurationService.updateSection(
        'storeOperation',
        {
          ...settings.storeOperation,
          operationalStatus: targetStatus,
        },
        actorName,
        `Status operacional sincronizado para "${targetStatus}".`
      );
    }

    AuditService.logActivity({
      userId: 'usr-settings-actor',
      userName: actorName,
      activityType: actionLabel,
      module: 'configuracoes',
      description: `Ação de manutenção: ${actionLabel}`,
      outcome: 'Sucesso',
    });

    return next;
  },

  /**
   * Remove EXCLUSIVAMENTE preferências temporárias de interface — nunca remove
   * pedidos, clientes, financeiro, estoque, produtos ou logs.
   */
  clearTemporaryUiDataOnly(actorName = 'Ana Paula Silva (Demo)'): {
    removedKeysCount: number;
  } {
    let removedKeysCount = 0;
    try {
      const keys = Object.keys(localStorage);
      keys.forEach((k) => {
        if (EPHEMERAL_CACHE_PREFIXES.some((prefix) => k.startsWith(prefix))) {
          localStorage.removeItem(k);
          removedKeysCount += 1;
        }
      });
    } catch {
      // ignore
    }

    const current = readState();
    const now = new Date().toISOString().slice(0, 19);
    writeState({
      ...current,
      lastCacheCleanupAt: now,
      history: [
        {
          id: `mnt-${Date.now()}`,
          timestamp: now,
          actor: actorName,
          action: 'Limpeza de dados temporários',
          details: `${removedKeysCount} chave(s) temporária(s) de interface removida(s). Pedidos, clientes, estoque e financeiro preservados.`,
        },
        ...current.history,
      ].slice(0, 30),
    });

    return { removedKeysCount };
  },

  runInterfaceIntegrityCheck(
    actorName = 'Ana Paula Silva (Demo)'
  ): IntegrityCheckReport {
    const checkJsonKey = (key: string): boolean => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return true;
        JSON.parse(raw);
        return true;
      } catch {
        return false;
      }
    };

    const checks = [
      {
        area: 'Configurações Centrais',
        ok: checkJsonKey('meular_demo_platform_settings_v1'),
        detail: 'Estrutura JSON de configurações gerais validada.',
      },
      {
        area: 'Catálogo e Categorias',
        ok:
          checkJsonKey('meular_moveis_products_v1') &&
          checkJsonKey('meular_moveis_categories_v1'),
        detail: 'Repositórios locais de produtos e categorias consistentes.',
      },
      {
        area: 'Pedidos, Clientes e Financeiro',
        ok:
          checkJsonKey('meular_demo_orders_v1') &&
          checkJsonKey('meular_demo_customers_v1') &&
          checkJsonKey('meular_demo_fin_accounts_v1'),
        detail: 'Dados comerciais históricos íntegros e sem corrupção.',
      },
      {
        area: 'Aparência e Tema Publicado',
        ok: checkJsonKey('meular_demo_appearance_published_v1'),
        detail: 'Configuração visual publicada válida.',
      },
      {
        area: 'Usuários, Perfis e Auditoria',
        ok: checkJsonKey('meular_demo_sec_immutable_audit_v1'),
        detail: 'Trilha imutável e estrutura RBAC preservadas.',
      },
    ];

    const healthy = checks.every((c) => c.ok);
    const checkedAt = new Date().toISOString().slice(0, 19);

    const current = readState();
    writeState({
      ...current,
      history: [
        {
          id: `mnt-${Date.now()}`,
          timestamp: checkedAt,
          actor: actorName,
          action: 'Verificação de integridade da interface',
          details: healthy
            ? 'Todos os blocos locais verificados com sucesso.'
            : 'Inconsistência detectada em um ou mais blocos locais.',
        },
        ...current.history,
      ].slice(0, 30),
    });

    return { checkedAt, healthy, checks };
  },
};
