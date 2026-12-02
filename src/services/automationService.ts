import type {
  AbandonedCartRecord,
  AutomationRuleRecord,
  BusinessHoursConfig,
  CartRecoveryConfig,
  PostSaleAndSurveyConfig,
  WhatsAppCampaignRecord,
} from '../types/whatsapp';
import { AuditService } from './auditService';
import { ConfigurationService } from './configurationService';
import { customerRepository } from './customerRepository';
import {
  readWhatsAppBundle,
  writeWhatsAppBundle,
} from './whatsappStorage';

export const AutomationService = {
  getAutomations(): AutomationRuleRecord[] {
    return readWhatsAppBundle().automations;
  },

  upsertAutomation(rule: AutomationRuleRecord): AutomationRuleRecord[] {
    const bundle = readWhatsAppBundle();
    const exists = bundle.automations.some((a) => a.id === rule.id);
    const next = exists
      ? bundle.automations.map((a) => (a.id === rule.id ? rule : a))
      : [rule, ...bundle.automations];
    writeWhatsAppBundle({ ...bundle, automations: next });
    return next;
  },

  toggleAutomation(id: string): AutomationRuleRecord[] {
    const bundle = readWhatsAppBundle();
    const next = bundle.automations.map((a) =>
      a.id === id ? { ...a, active: !a.active } : a
    );
    writeWhatsAppBundle({ ...bundle, automations: next });
    return next;
  },

  getCartRecovery(): {
    carts: AbandonedCartRecord[];
    config: CartRecoveryConfig;
  } {
    const bundle = readWhatsAppBundle();
    return { carts: bundle.abandonedCarts, config: bundle.cartRecoveryConfig };
  },

  saveCartRecoveryConfig(config: CartRecoveryConfig): CartRecoveryConfig {
    const bundle = readWhatsAppBundle();
    writeWhatsAppBundle({ ...bundle, cartRecoveryConfig: config });
    return config;
  },

  registerDemoRecoveryAttempt(
    cartId: string,
    actorName = 'Operador Demo'
  ): AbandonedCartRecord[] {
    const bundle = readWhatsAppBundle();
    const target = bundle.abandonedCarts.find((c) => c.id === cartId);
    if (!target) return bundle.abandonedCarts;
    if (!target.hasPromotionalConsent) {
      throw new Error(
        'Bloqueado pela LGPD: cliente não possui consentimento promocional para recuperação.'
      );
    }
    const next = bundle.abandonedCarts.map((c) =>
      c.id === cartId
        ? {
            ...c,
            attemptsCount: c.attemptsCount + 1,
          }
        : c
    );
    const now = new Date().toISOString().slice(0, 19);
    writeWhatsAppBundle({
      ...bundle,
      abandonedCarts: next,
      messageHistory: [
        {
          id: `hist-${Date.now()}`,
          customerName: target.customerName,
          maskedPhone: target.maskedPhone,
          messagePreview: `Lembrete de carrinho preparado (não enviado no frontend): ${target.itemsSummary.join(', ')}`,
          messageType: 'Recuperação (Demo)',
          templateName: 'carrinho_abandono_lembrete_v1',
          timestamp: now,
          status: 'Aguardando envio',
          responsibleName: actorName,
          isDemoRecord: true,
        },
        ...bundle.messageHistory,
      ],
    });
    return next;
  },

  getCampaigns(): WhatsAppCampaignRecord[] {
    return readWhatsAppBundle().campaigns;
  },

  saveCampaign(
    campaign: WhatsAppCampaignRecord,
    actorName = 'Operador Demo'
  ): WhatsAppCampaignRecord[] {
    const bundle = readWhatsAppBundle();
    const consentedIds = new Set(
      bundle.consents
        .filter((c) => c.promotionalOptIn && !c.unsubscribeRequestedAt)
        .map((c) => c.customerId)
    );
    const customers = customerRepository.getAll();
    const eligibleCount = customers.filter((c) => {
      if (!c.privacy.marketingOptIn && !consentedIds.has(c.id)) return false;
      if (campaign.audienceType === 'vip_customers') {
        return c.tagIds.some((t) => t.toLowerCase().includes('vip'));
      }
      if (campaign.audienceType === 'recurring_customers') {
        return c.ordersCount > 1;
      }
      if (campaign.audienceType === 'inactive_customers') {
        return c.status === 'inactive';
      }
      return true;
    }).length;

    const prepared: WhatsAppCampaignRecord = {
      ...campaign,
      eligibleConsentedCount: Math.max(eligibleCount, campaign.selectedCustomerIds.length),
      status: campaign.status === 'Pausada' ? 'Pausada' : 'Planejada (Demo)',
    };

    const exists = bundle.campaigns.some((c) => c.id === prepared.id);
    const next = exists
      ? bundle.campaigns.map((c) => (c.id === prepared.id ? prepared : c))
      : [prepared, ...bundle.campaigns];

    writeWhatsAppBundle({ ...bundle, campaigns: next });
    AuditService.logActivity({
      userId: 'usr-whatsapp-actor',
      userName: actorName,
      activityType: 'Planejamento de Campanha WhatsApp (Demo)',
      module: 'whatsapp',
      description: `Campanha "${prepared.name}" salva (sem disparos em massa no frontend).`,
      targetRecordId: prepared.id,
      outcome: 'Sucesso',
    });
    return next;
  },

  getBusinessHours(): { schedule: BusinessHoursConfig; timezone: string } {
    const bundle = readWhatsAppBundle();
    const timezone = ConfigurationService.getSettings().localization.timezone;
    return { schedule: bundle.businessHours, timezone };
  },

  saveBusinessHours(schedule: BusinessHoursConfig): BusinessHoursConfig {
    const bundle = readWhatsAppBundle();
    writeWhatsAppBundle({ ...bundle, businessHours: schedule });
    return schedule;
  },

  isWithinBusinessHours(referenceDate = new Date()): boolean {
    const { schedule, timezone } = this.getBusinessHours();
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone || 'America/Sao_Paulo',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const parts = formatter.formatToParts(referenceDate);
      const wk = (parts.find((p) => p.type === 'weekday')?.value || 'Mon')
        .toLowerCase()
        .slice(0, 3);
      const hr = parts.find((p) => p.type === 'hour')?.value || '12';
      const min = parts.find((p) => p.type === 'minute')?.value || '00';
      const currentHm = `${hr}:${min}`;

      const dayConfig = schedule.days.find((d) => d.day === wk);
      if (!dayConfig || !dayConfig.enabled) return false;
      return dayConfig.intervals.some(
        (iv) => currentHm >= iv.start && currentHm <= iv.end
      );
    } catch {
      return true;
    }
  },

  getPostSaleAndSurveys() {
    const bundle = readWhatsAppBundle();
    return { postSale: bundle.postSale, surveys: bundle.surveys };
  },

  savePostSaleConfig(postSale: PostSaleAndSurveyConfig): PostSaleAndSurveyConfig {
    const bundle = readWhatsAppBundle();
    writeWhatsAppBundle({ ...bundle, postSale });
    return postSale;
  },
};
