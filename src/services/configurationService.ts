import { INITIAL_PLATFORM_SETTINGS } from '../data/settingsSeed';
import type {
  PlatformSettingsBundle,
  SettingsPendingOverview,
  SettingsTabKey,
  SetupWizardStepState,
} from '../types/settings';
import { AppearanceService } from './appearanceService';
import { AuditService } from './auditService';
import { IntegrationService } from './integrationService';

const SETTINGS_STORAGE_KEY = 'meular_demo_platform_settings_v1';

export const SETTINGS_UPDATED_EVENT = 'meular:settings-updated';

function emitSettingsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SETTINGS_UPDATED_EVENT));
  }
}

function deepMergeSettings(
  raw: Partial<PlatformSettingsBundle> | null
): PlatformSettingsBundle {
  const base = structuredClone(INITIAL_PLATFORM_SETTINGS);
  if (!raw || typeof raw !== 'object') return base;

  return {
    ...base,
    ...raw,
    company: { ...base.company, ...(raw.company ?? {}) },
    business: {
      ...base.business,
      ...(raw.business ?? {}),
      socialLinks: {
        ...base.business.socialLinks,
        ...(raw.business?.socialLinks ?? {}),
      },
    },
    storeOperation: { ...base.storeOperation, ...(raw.storeOperation ?? {}) },
    sales: { ...base.sales, ...(raw.sales ?? {}) },
    orders: {
      ...base.orders,
      ...(raw.orders ?? {}),
      statusDisplayNames: {
        ...base.orders.statusDisplayNames,
        ...(raw.orders?.statusDisplayNames ?? {}),
      },
      statusCustomerMessages: {
        ...base.orders.statusCustomerMessages,
        ...(raw.orders?.statusCustomerMessages ?? {}),
      },
    },
    products: {
      ...base.products,
      ...(raw.products ?? {}),
      enabledFilters: {
        ...base.products.enabledFilters,
        ...(raw.products?.enabledFilters ?? {}),
      },
    },
    inventory: { ...base.inventory, ...(raw.inventory ?? {}) },
    financePrefs: { ...base.financePrefs, ...(raw.financePrefs ?? {}) },
    customers: {
      ...base.customers,
      ...(raw.customers ?? {}),
      requiredFields: {
        ...base.customers.requiredFields,
        ...(raw.customers?.requiredFields ?? {}),
      },
      optionalFields: {
        ...base.customers.optionalFields,
        ...(raw.customers?.optionalFields ?? {}),
      },
    },
    notifications: Array.isArray(raw.notifications)
      ? raw.notifications
      : base.notifications,
    email: {
      ...base.email,
      ...(raw.email ?? {}),
      templates: Array.isArray(raw.email?.templates)
        ? raw.email.templates
        : base.email.templates,
    },
    securityExtended: {
      ...base.securityExtended,
      ...(raw.securityExtended ?? {}),
    },
    localization: { ...base.localization, ...(raw.localization ?? {}) },
    currencyAndTax: { ...base.currencyAndTax, ...(raw.currencyAndTax ?? {}) },
    systemPreferences: {
      ...base.systemPreferences,
      ...(raw.systemPreferences ?? {}),
    },
    setupWizardSteps: Array.isArray(raw.setupWizardSteps)
      ? raw.setupWizardSteps
      : base.setupWizardSteps,
  };
}

export function isValidCnpjFormat(cnpj: string): boolean {
  const digits = cnpj.replace(/\D/g, '');
  return digits.length === 14;
}

export function isValidZipCodeFormat(zip: string): boolean {
  const digits = zip.replace(/\D/g, '');
  return digits.length === 8;
}

export const ConfigurationService = {
  getSettings(): PlatformSettingsBundle {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) {
        const seeded = structuredClone(INITIAL_PLATFORM_SETTINGS);
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      return deepMergeSettings(JSON.parse(raw) as Partial<PlatformSettingsBundle>);
    } catch {
      return structuredClone(INITIAL_PLATFORM_SETTINGS);
    }
  },

  saveSettings(
    next: PlatformSettingsBundle,
    actorName = 'Ana Paula Silva (Demo)',
    changeDescription = 'Configurações administrativas atualizadas',
    recordImmutable = false
  ): PlatformSettingsBundle {
    const now = new Date().toISOString().slice(0, 19);
    const stamped: PlatformSettingsBundle = {
      ...next,
      systemPreferences: {
        ...next.systemPreferences,
        lastUpdatedAt: now,
        lastUpdatedBy: actorName,
      },
    };

    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(stamped));
    } catch {
      // ignore quota error
    }

    // Sincroniza dados centrais da empresa e comércio com Aparência sem duplicação
    try {
      AppearanceService.patchDraft((app) => ({
        ...app,
        brand: {
          ...app.brand,
          storeName: stamped.business.storeName || stamped.company.tradeName,
          shortName: stamped.business.storeName || stamped.company.tradeName,
          slogan: stamped.business.slogan,
          segment: stamped.business.businessSegment,
          description: stamped.business.commercialDescription,
          phone: stamped.business.servicePhone || stamped.company.phone,
          whatsapp: stamped.business.commercialWhatsapp || stamped.company.whatsapp,
          email: stamped.business.serviceEmail || stamped.company.commercialEmail,
          cnpj: stamped.company.cnpj,
          address: stamped.business.serviceAddress,
        },
        social: {
          ...app.social,
          facebookUrl: stamped.business.socialLinks.facebook,
          instagramUrl: stamped.business.socialLinks.instagram,
          youtubeUrl: stamped.business.socialLinks.youtube,
          pinterestUrl: stamped.business.socialLinks.pinterest,
          tiktokUrl: stamped.business.socialLinks.tiktok,
          whatsappWidget: {
            ...app.social.whatsappWidget,
            phoneNumber: stamped.business.commercialWhatsapp || stamped.company.whatsapp,
          },
        },
        footer: {
          ...app.footer,
          businessHours: stamped.business.serviceHours,
          showNewsletterInFooter: stamped.storeOperation.enableNewsletter,
        },
      }));
      AppearanceService.publishDraft(changeDescription);
    } catch {
      // mantém isolamento seguro caso Aparência ainda não esteja populada
    }

    AuditService.logActivity({
      userId: 'usr-settings-actor',
      userName: actorName,
      activityType: 'Alteração de Configurações',
      module: 'configuracoes',
      description: changeDescription,
      outcome: 'Sucesso',
    });

    if (recordImmutable) {
      AuditService.appendImmutableAudit({
        actorId: 'usr-settings-actor',
        actorName,
        module: 'configuracoes',
        operationType: 'STORE_SETTINGS',
        previousValue: 'Configuração anterior preservada em histórico',
        newValue: changeDescription,
        reason: 'Atualização via Central de Configurações Gerais',
      });
    }

    emitSettingsUpdated();
    return stamped;
  },

  updateSection<K extends keyof PlatformSettingsBundle>(
    section: K,
    value: PlatformSettingsBundle[K],
    actorName = 'Ana Paula Silva (Demo)',
    label?: string,
    recordImmutable = false
  ): PlatformSettingsBundle {
    const current = this.getSettings();
    const updated: PlatformSettingsBundle = {
      ...current,
      [section]: value,
    };
    return this.saveSettings(
      updated,
      actorName,
      label || `Seção "${String(section)}" atualizada.`,
      recordImmutable
    );
  },

  updateWizardStep(
    stepId: string,
    patch: Partial<Pick<SetupWizardStepState, 'completed' | 'skipped'>>,
    actorName = 'Ana Paula Silva (Demo)'
  ): PlatformSettingsBundle {
    const current = this.getSettings();
    const nextSteps = current.setupWizardSteps.map((s) =>
      s.id === stepId ? { ...s, ...patch } : s
    );
    return this.updateSection(
      'setupWizardSteps',
      nextSteps,
      actorName,
      `Etapa do assistente inicial "${stepId}" atualizada.`
    );
  },

  getPendingOverview(): SettingsPendingOverview {
    const settings = this.getSettings();
    const integrations = IntegrationService.getIntegrations();
    const configuredIntegrationsCount = integrations.filter(
      (i) => i.status === 'configured_backend_pending'
    ).length;
    const unconfiguredIntegrationsCount = integrations.length - configuredIntegrationsCount;

    const totalSteps = settings.setupWizardSteps.length;
    const doneSteps = settings.setupWizardSteps.filter(
      (s) => s.completed || (s.optional && s.skipped)
    ).length;
    const completionPercent = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 100;

    const pendingItems: Array<{
      id: string;
      title: string;
      reason: string;
      targetTab: SettingsTabKey;
    }> = [];

    if (
      settings.company.cnpj === '00.000.000/0001-00' ||
      !settings.company.legalName.trim()
    ) {
      pendingItems.push({
        id: 'pend-company-cnpj',
        title: 'Validar CNPJ e dados empresariais oficiais',
        reason: 'O cadastro atual usa CNPJ demonstrativo (00.000.000/0001-00).',
        targetTab: 'company',
      });
    }

    if (settings.storeOperation.operationalStatus === 'maintenance') {
      pendingItems.push({
        id: 'pend-maintenance-on',
        title: 'Loja pública em Modo de Manutenção',
        reason: 'Visitantes visualizam a página de manutenção enquanto /admin segue ativo.',
        targetTab: 'maintenance',
      });
    }

    if (settings.currencyAndTax.taxRegime === 'A definir no backend') {
      pendingItems.push({
        id: 'pend-tax-regime',
        title: 'Definir regime tributário referencial',
        reason: 'Configure o enquadramento para preparação fiscal futura no Laravel.',
        targetTab: 'currency-taxes',
      });
    }

    if (unconfiguredIntegrationsCount > 0) {
      pendingItems.push({
        id: 'pend-integrations',
        title: `${unconfiguredIntegrationsCount} integração(ões) aguardando conexão backend`,
        reason: 'WhatsApp, gateways e analytics não possuem conexão ativa sem servidor.',
        targetTab: 'integrations',
      });
    }

    settings.setupWizardSteps
      .filter((s) => !s.completed && !s.skipped)
      .slice(0, 3)
      .forEach((step) => {
        if (step.targetTab !== 'appearance-external') {
          pendingItems.push({
            id: `pend-wiz-${step.id}`,
            title: `Assistente Inicial — ${step.title}`,
            reason: step.description,
            targetTab: step.targetTab,
          });
        }
      });

    return {
      completionPercent,
      pendingItems,
      configuredIntegrationsCount,
      unconfiguredIntegrationsCount,
    };
  },

  /**
   * Registro centralizado de preferências para consumo direto por qualquer módulo
   * sem duplicar regras.
   */
  getModulePreferencesSummary() {
    const s = this.getSettings();
    return {
      produtos: s.products,
      estoque: s.inventory,
      pedidos: s.orders,
      vendas: s.sales,
      financeiro: s.financePrefs,
      clientes: s.customers,
      notificacoes: s.notifications,
      localizacao: s.localization,
      moedaTributos: s.currencyAndTax,
      segurancaExtra: s.securityExtended,
    };
  },
};

export const SettingsService = ConfigurationService;
