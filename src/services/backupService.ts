import { INITIAL_DEMO_BACKUPS } from '../data/settingsSeed';
import type { BackupCategoryKey, BackupRecordItem } from '../types/settings';
import { AuditService } from './auditService';

const BACKUPS_HISTORY_KEY = 'meular_demo_backups_history_v1';

export const BACKUP_CATEGORY_MAP: Record<
  BackupCategoryKey,
  { label: string; storageKeys: string[]; description: string }
> = {
  settings: {
    label: 'Configurações Gerais',
    storageKeys: ['meular_demo_platform_settings_v1', 'meular_demo_integrations_v1'],
    description: 'Dados empresariais, loja, vendas, notificações, localização e integrações públicas.',
  },
  products: {
    label: 'Produtos',
    storageKeys: ['meular_moveis_products_v1'],
    description: 'Catálogo de produtos e variações cadastradas no navegador.',
  },
  categories: {
    label: 'Categorias e Subcategorias',
    storageKeys: ['meular_moveis_categories_v1'],
    description: 'Árvore de categorias e subcategorias da loja.',
  },
  customers: {
    label: 'Clientes',
    storageKeys: ['meular_demo_customers_v1'],
    description: 'Clientes demonstrativos (sem senhas ou tokens privados).',
  },
  orders: {
    label: 'Pedidos',
    storageKeys: ['meular_demo_orders_v1'],
    description: 'Histórico demonstrativo de pedidos.',
  },
  inventory: {
    label: 'Estoque',
    storageKeys: ['meular_moveis_stock_movements_v1'],
    description: 'Movimentações e ajustes registrados no estoque demonstrativo.',
  },
  finance: {
    label: 'Financeiro',
    storageKeys: [
      'meular_demo_fin_accounts_v1',
      'meular_demo_fin_categories_v1',
      'meular_demo_fin_cost_centers_v1',
      'meular_demo_fin_settings_v1',
    ],
    description: 'Contas, categorias, centros de custo e parâmetros financeiros.',
  },
  store_content: {
    label: 'Conteúdo e Aparência da Loja',
    storageKeys: [
      'meular_demo_appearance_draft_v1',
      'meular_demo_appearance_published_v1',
    ],
    description: 'Tema, banners, vitrines e páginas institucionais.',
  },
};

export interface DemoBackupFilePayload {
  schema: 'meular_demo_backup_v1';
  exportedAt: string;
  note: string;
  categories: BackupCategoryKey[];
  data: Record<string, unknown>;
}

export interface RestorePreviewResult {
  valid: boolean;
  error?: string;
  exportedAt?: string;
  categories: BackupCategoryKey[];
  keysToRestore: string[];
  estimatedSizeBytes: number;
}

function readHistory(): BackupRecordItem[] {
  try {
    const raw = localStorage.getItem(BACKUPS_HISTORY_KEY);
    if (!raw) {
      const seed = structuredClone(INITIAL_DEMO_BACKUPS);
      localStorage.setItem(BACKUPS_HISTORY_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as BackupRecordItem[];
    return Array.isArray(parsed) ? parsed : structuredClone(INITIAL_DEMO_BACKUPS);
  } catch {
    return structuredClone(INITIAL_DEMO_BACKUPS);
  }
}

function writeHistory(items: BackupRecordItem[]) {
  try {
    localStorage.setItem(BACKUPS_HISTORY_KEY, JSON.stringify(items));
  } catch {
    // ignore quota error
  }
}

export const BackupService = {
  getBackupHistory(): BackupRecordItem[] {
    return readHistory();
  },

  generateSnapshot(
    categories: BackupCategoryKey[],
    note: string,
    actorName = 'Ana Paula Silva (Demo)'
  ): { payload: DemoBackupFilePayload; record: BackupRecordItem; jsonString: string } {
    const data: Record<string, unknown> = {};
    let recordCount = 0;

    categories.forEach((cat) => {
      const info = BACKUP_CATEGORY_MAP[cat];
      if (!info) return;
      info.storageKeys.forEach((key) => {
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw) as unknown;
            data[key] = parsed;
            recordCount += Array.isArray(parsed) ? parsed.length : 1;
          }
        } catch {
          // ignore malformed entry
        }
      });
    });

    const exportedAt = new Date().toISOString().slice(0, 19);
    const payload: DemoBackupFilePayload = {
      schema: 'meular_demo_backup_v1',
      exportedAt,
      note: note.trim() || 'Exportação demonstrativa via Central de Configurações',
      categories,
      data,
    };

    const jsonString = JSON.stringify(payload, null, 2);
    const record: BackupRecordItem = {
      id: `bkp-${Date.now()}`,
      createdAt: exportedAt,
      createdBy: actorName,
      categories,
      recordCount,
      sizeBytes: new Blob([jsonString]).size,
      note: payload.note,
      isDemoSnapshot: true,
    };

    writeHistory([record, ...readHistory()].slice(0, 20));
    AuditService.logActivity({
      userId: 'usr-settings-actor',
      userName: actorName,
      activityType: 'Exportação de Backup (Demo)',
      module: 'configuracoes',
      description: `Snapshot demonstrativo gerado (${categories.join(', ')}) — ${recordCount} item(ns).`,
      outcome: 'Sucesso',
    });

    return { payload, record, jsonString };
  },

  previewRestoreJson(jsonText: string): RestorePreviewResult {
    try {
      const parsed = JSON.parse(jsonText) as Partial<DemoBackupFilePayload>;
      if (parsed.schema !== 'meular_demo_backup_v1' || !parsed.data || typeof parsed.data !== 'object') {
        return {
          valid: false,
          error:
            'Arquivo JSON inválido para restauração demonstrativa (schema esperado: meular_demo_backup_v1).',
          categories: [],
          keysToRestore: [],
          estimatedSizeBytes: 0,
        };
      }

      const allowedKeys = new Set(
        Object.values(BACKUP_CATEGORY_MAP).flatMap((c) => c.storageKeys)
      );
      const keysToRestore = Object.keys(parsed.data).filter((k) => allowedKeys.has(k));

      return {
        valid: keysToRestore.length > 0,
        error:
          keysToRestore.length === 0
            ? 'Nenhuma chave reconhecida e autorizada encontrada no arquivo.'
            : undefined,
        exportedAt: parsed.exportedAt,
        categories: Array.isArray(parsed.categories) ? parsed.categories : [],
        keysToRestore,
        estimatedSizeBytes: new Blob([jsonText]).size,
      };
    } catch {
      return {
        valid: false,
        error: 'Não foi possível interpretar o conteúdo como JSON válido.',
        categories: [],
        keysToRestore: [],
        estimatedSizeBytes: 0,
      };
    }
  },

  applyConfirmedRestore(
    jsonText: string,
    actorName = 'Ana Paula Silva (Demo)'
  ): { restoredKeys: string[] } {
    const preview = this.previewRestoreJson(jsonText);
    if (!preview.valid) {
      throw new Error(preview.error || 'Snapshot inválido para restauração.');
    }

    const parsed = JSON.parse(jsonText) as DemoBackupFilePayload;
    preview.keysToRestore.forEach((key) => {
      try {
        localStorage.setItem(key, JSON.stringify(parsed.data[key]));
      } catch {
        // ignore quota error
      }
    });

    AuditService.logActivity({
      userId: 'usr-settings-actor',
      userName: actorName,
      activityType: 'Restauração Demonstrativa',
      module: 'configuracoes',
      description: `Restauração aplicada para ${preview.keysToRestore.length} bloco(s) de armazenamento local.`,
      outcome: 'Sucesso',
    });

    return { restoredKeys: preview.keysToRestore };
  },
};
