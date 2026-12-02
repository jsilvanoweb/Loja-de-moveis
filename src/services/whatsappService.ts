import type { Product } from '../types';
import type {
  CustomerConsentRecord,
  FloatingWhatsAppConfig,
  MetaOfficialApiConfig,
  WhatsAppConversation,
} from '../types/whatsapp';
import { AuditService } from './auditService';
import { ConfigurationService } from './configurationService';
import {
  maskPhonePartial,
  normalizeWhatsAppPhone,
  readWhatsAppBundle,
  writeWhatsAppBundle,
} from './whatsappStorage';

export interface WhatsAppDashboardKPIs {
  totalConversations: number;
  openConversations: number;
  waitingAttendance: number;
  inProgress: number;
  closedConversations: number;
  receivedMessagesDemo: number;
  sentMessagesDemo: number;
  customersServed: number;
  avgFirstResponseMinutes: number;
  avgHandlingMinutes: number;
  unansweredConversations: number;
  ordersOriginatedDemo: number;
  cartsRecoveredDemo: number;
  dailySeries: Array<{
    date: string;
    recebidas: number;
    enviadas: number;
    encerradas: number;
  }>;
}

export const WhatsAppService = {
  getFloatingConfig(): FloatingWhatsAppConfig {
    return readWhatsAppBundle().floatingWidget;
  },

  saveFloatingConfig(
    config: FloatingWhatsAppConfig,
    actorName = 'Ana Paula Silva (Demo)'
  ): FloatingWhatsAppConfig {
    const bundle = readWhatsAppBundle();
    writeWhatsAppBundle({ ...bundle, floatingWidget: config });
    AuditService.logActivity({
      userId: 'usr-whatsapp-actor',
      userName: actorName,
      activityType: 'Configuração de Botão Flutuante WhatsApp',
      module: 'whatsapp',
      description: `Botão flutuante ${config.enabled ? 'ativado' : 'desativado'} (${config.position}).`,
      outcome: 'Sucesso',
    });
    return config;
  },

  getLinkTemplates() {
    const bundle = readWhatsAppBundle();
    return {
      productCustomMessageTemplate: bundle.productCustomMessageTemplate,
      checkoutCustomMessageTemplate: bundle.checkoutCustomMessageTemplate,
    };
  },

  saveLinkTemplates(patch: {
    productCustomMessageTemplate: string;
    checkoutCustomMessageTemplate: string;
  }) {
    const bundle = readWhatsAppBundle();
    writeWhatsAppBundle({
      ...bundle,
      productCustomMessageTemplate: patch.productCustomMessageTemplate,
      checkoutCustomMessageTemplate: patch.checkoutCustomMessageTemplate,
    });
  },

  buildOfficialWhatsAppUrl(phoneRaw: string, message: string): string {
    const digits = normalizeWhatsAppPhone(phoneRaw) || '5511972078988';
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  },

  buildProductWhatsAppUrl(params: {
    product: Product;
    effectivePriceText: string;
    storeName?: string;
    productUrl?: string;
  }): string {
    const bundle = readWhatsAppBundle();
    const settings = ConfigurationService.getSettings();
    const storeName = params.storeName || settings.business.storeName || 'Loja';
    const phone =
      bundle.floatingWidget.phoneNumber || settings.business.commercialWhatsapp;
    const link =
      params.productUrl ||
      (typeof window !== 'undefined'
        ? `${window.location.origin}/produto/${params.product.slug}`
        : `/produto/${params.product.slug}`);

    const text = bundle.productCustomMessageTemplate
      .replaceAll('{{nome_produto}}', params.product.name)
      .replaceAll('{{codigo_produto}}', params.product.sku)
      .replaceAll('{{preco_atual}}', params.effectivePriceText)
      .replaceAll('{{nome_loja}}', storeName)
      .replaceAll('{{link_produto}}', link);

    return this.buildOfficialWhatsAppUrl(phone, text);
  },

  buildCheckoutWhatsAppUrl(params: {
    topicLabel: string;
    itemsCount: number;
    cartTotalText: string;
    orderRef?: string;
  }): string {
    const bundle = readWhatsAppBundle();
    const settings = ConfigurationService.getSettings();
    const storeName = settings.business.storeName || 'Loja';
    const phone =
      bundle.floatingWidget.phoneNumber || settings.business.commercialWhatsapp;

    let text = bundle.checkoutCustomMessageTemplate
      .replaceAll('{{nome_loja}}', storeName)
      .replaceAll('{{qtd_itens}}', String(params.itemsCount))
      .replaceAll('{{valor_carrinho}}', params.cartTotalText)
      .replaceAll('{{assunto}}', params.topicLabel);

    if (params.orderRef) {
      text += ` Referência: ${params.orderRef}.`;
    }

    return this.buildOfficialWhatsAppUrl(phone, text);
  },

  getMetaApiConfig(): MetaOfficialApiConfig {
    return readWhatsAppBundle().metaApi;
  },

  saveMetaApiConfig(
    metaApi: MetaOfficialApiConfig,
    actorName = 'Ana Paula Silva (Demo)'
  ): MetaOfficialApiConfig {
    const bundle = readWhatsAppBundle();
    // Nunca afirmar que API está conectada sem handshake real no Laravel backend
    const safeStatus: MetaOfficialApiConfig['connectionStatus'] =
      metaApi.businessAccountId.trim() && metaApi.phoneNumberId.trim()
        ? 'prepared_pending_laravel'
        : 'not_connected_demo';

    const next: MetaOfficialApiConfig = {
      ...metaApi,
      connectionStatus: safeStatus,
      lastUpdatedAt: new Date().toISOString().slice(0, 19),
    };
    writeWhatsAppBundle({ ...bundle, metaApi: next });
    AuditService.logActivity({
      userId: 'usr-whatsapp-actor',
      userName: actorName,
      activityType: 'Configuração Meta API Oficial (Pública)',
      module: 'whatsapp',
      description: 'Parâmetros públicos da Meta Cloud API preparados para Laravel Backend.',
      outcome: 'Sucesso',
    });
    return next;
  },

  getConsents(): CustomerConsentRecord[] {
    return readWhatsAppBundle().consents;
  },

  upsertConsent(
    input: {
      customerId: string;
      customerName: string;
      phone: string;
      transactionalOptIn: boolean;
      promotionalOptIn: boolean;
      purpose: string;
      origin: string;
      requestUnsubscribe?: boolean;
    },
    actorName = 'Operador Demo'
  ): CustomerConsentRecord[] {
    const bundle = readWhatsAppBundle();
    const normalizedPhone = normalizeWhatsAppPhone(input.phone);
    const now = new Date().toISOString().slice(0, 19);
    const existing = bundle.consents.find((c) => c.customerId === input.customerId);

    const record: CustomerConsentRecord = {
      customerId: input.customerId,
      customerName: input.customerName,
      normalizedPhone,
      maskedPhone: maskPhonePartial(normalizedPhone),
      transactionalOptIn: input.transactionalOptIn,
      promotionalOptIn: input.requestUnsubscribe ? false : input.promotionalOptIn,
      purpose: input.purpose,
      origin: input.origin,
      consentDate: existing?.consentDate ?? now,
      unsubscribeRequestedAt: input.requestUnsubscribe ? now : undefined,
      changeHistory: [
        {
          id: `ch-${Date.now()}`,
          timestamp: now,
          actor: actorName,
          summary: input.requestUnsubscribe
            ? 'Descadastramento promocional registrado (LGPD).'
            : `Transacional: ${input.transactionalOptIn ? 'Sim' : 'Não'} • Promocional: ${input.promotionalOptIn ? 'Sim' : 'Não'}`,
        },
        ...(existing?.changeHistory ?? []),
      ].slice(0, 20),
    };

    const next = existing
      ? bundle.consents.map((c) => (c.customerId === input.customerId ? record : c))
      : [record, ...bundle.consents];

    // Sincroniza status nos carrinhos abandonados se houver
    const nextCarts = bundle.abandonedCarts.map((cart) =>
      cart.customerId === input.customerId
        ? {
            ...cart,
            hasPromotionalConsent: record.promotionalOptIn && !record.unsubscribeRequestedAt,
            status:
              record.promotionalOptIn && !record.unsubscribeRequestedAt
                ? cart.status === 'Sem consentimento'
                  ? ('Pendente' as const)
                  : cart.status
                : ('Sem consentimento' as const),
          }
        : cart
    );

    writeWhatsAppBundle({ ...bundle, consents: next, abandonedCarts: nextCarts });
    return next;
  },

  computeMetrics(filters?: {
    userId?: string;
    teamId?: string;
    startDate?: string;
    endDate?: string;
  }): WhatsAppDashboardKPIs {
    const bundle = readWhatsAppBundle();
    const filteredConvs: WhatsAppConversation[] = bundle.conversations.filter((c) => {
      if (filters?.userId && filters.userId !== 'all' && c.assignedUserId !== filters.userId) {
        return false;
      }
      if (filters?.teamId && filters.teamId !== 'all' && c.teamId !== filters.teamId) {
        return false;
      }
      if (filters?.startDate && c.createdAt.slice(0, 10) < filters.startDate) {
        return false;
      }
      if (filters?.endDate && c.createdAt.slice(0, 10) > filters.endDate) {
        return false;
      }
      return true;
    });

    const totalConversations = filteredConvs.length;
    const closedConversations = filteredConvs.filter(
      (c) => c.status === 'Encerrada' || c.status === 'Resolvida'
    ).length;
    const waitingAttendance = filteredConvs.filter(
      (c) => c.status === 'Nova' || c.status === 'Aguardando atendimento'
    ).length;
    const inProgress = filteredConvs.filter(
      (c) => c.status === 'Em atendimento' || c.status === 'Aguardando cliente'
    ).length;
    const openConversations = totalConversations - closedConversations;

    const allMsgs = filteredConvs.flatMap((c) => c.messages);
    const receivedMessagesDemo = allMsgs.filter((m) => m.senderType === 'customer').length;
    const sentMessagesDemo = allMsgs.filter((m) => m.senderType === 'agent').length;
    const unansweredConversations = filteredConvs.filter(
      (c) => !c.messages.some((m) => m.senderType === 'agent')
    ).length;

    const respValues = filteredConvs
      .map((c) => c.firstResponseSeconds)
      .filter((v): v is number => typeof v === 'number');
    const avgFirstResponseMinutes =
      respValues.length > 0
        ? Number((respValues.reduce((a, b) => a + b, 0) / respValues.length / 60).toFixed(1))
        : 0;

    const handleValues = filteredConvs
      .map((c) => c.resolutionMinutes)
      .filter((v): v is number => typeof v === 'number');
    const avgHandlingMinutes =
      handleValues.length > 0
        ? Number((handleValues.reduce((a, b) => a + b, 0) / handleValues.length).toFixed(1))
        : 0;

    const customersServed = new Set(
      filteredConvs.map((c) => c.normalizedPhone || c.customerName)
    ).size;

    const ordersOriginatedDemo = filteredConvs.filter(
      (c) => c.relatedOrderIds.length > 0
    ).length;
    const cartsRecoveredDemo = bundle.abandonedCarts.filter(
      (c) => c.status === 'Recuperado (Demo)'
    ).length;

    const byDay = new Map<
      string,
      { date: string; recebidas: number; enviadas: number; encerradas: number }
    >();
    filteredConvs.forEach((conv) => {
      conv.messages.forEach((m) => {
        const d = m.timestamp.slice(0, 10);
        const cur = byDay.get(d) ?? { date: d, recebidas: 0, enviadas: 0, encerradas: 0 };
        if (m.senderType === 'customer') cur.recebidas += 1;
        if (m.senderType === 'agent') cur.enviadas += 1;
        byDay.set(d, cur);
      });
      if (conv.status === 'Encerrada' || conv.status === 'Resolvida') {
        const d = conv.lastMessageAt.slice(0, 10);
        const cur = byDay.get(d) ?? { date: d, recebidas: 0, enviadas: 0, encerradas: 0 };
        cur.encerradas += 1;
        byDay.set(d, cur);
      }
    });

    const dailySeries = Array.from(byDay.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    return {
      totalConversations,
      openConversations,
      waitingAttendance,
      inProgress,
      closedConversations,
      receivedMessagesDemo,
      sentMessagesDemo,
      customersServed,
      avgFirstResponseMinutes,
      avgHandlingMinutes,
      unansweredConversations,
      ordersOriginatedDemo,
      cartsRecoveredDemo,
      dailySeries,
    };
  },
};
