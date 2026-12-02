import { INITIAL_WHATSAPP_BUNDLE } from '../data/whatsappSeed';
import type { WhatsAppModuleBundle } from '../types/whatsapp';

const WHATSAPP_STORAGE_KEY = 'meular_demo_whatsapp_bundle_v1';

export const WHATSAPP_UPDATED_EVENT = 'meular:whatsapp-updated';

export function emitWhatsAppUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(WHATSAPP_UPDATED_EVENT));
  }
}

export function normalizeWhatsAppPhone(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export function maskPhonePartial(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length < 8) return raw || 'Não informado';
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  const ddd = local.slice(0, 2);
  const last4 = local.slice(-4);
  return `(${ddd}) 9****-${last4}`;
}

export function readWhatsAppBundle(): WhatsAppModuleBundle {
  try {
    const raw = localStorage.getItem(WHATSAPP_STORAGE_KEY);
    if (!raw) {
      const seed = structuredClone(INITIAL_WHATSAPP_BUNDLE);
      localStorage.setItem(WHATSAPP_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<WhatsAppModuleBundle>;
    const base = structuredClone(INITIAL_WHATSAPP_BUNDLE);
    return {
      ...base,
      ...parsed,
      conversations: Array.isArray(parsed.conversations)
        ? parsed.conversations
        : base.conversations,
      teams: Array.isArray(parsed.teams) ? parsed.teams : base.teams,
      quickMessages: Array.isArray(parsed.quickMessages)
        ? parsed.quickMessages
        : base.quickMessages,
      templates: Array.isArray(parsed.templates) ? parsed.templates : base.templates,
      orderNotifications: Array.isArray(parsed.orderNotifications)
        ? parsed.orderNotifications
        : base.orderNotifications,
      paymentNotifications: Array.isArray(parsed.paymentNotifications)
        ? parsed.paymentNotifications
        : base.paymentNotifications,
      deliveryNotifications: Array.isArray(parsed.deliveryNotifications)
        ? parsed.deliveryNotifications
        : base.deliveryNotifications,
      abandonedCarts: Array.isArray(parsed.abandonedCarts)
        ? parsed.abandonedCarts
        : base.abandonedCarts,
      cartRecoveryConfig: {
        ...base.cartRecoveryConfig,
        ...(parsed.cartRecoveryConfig ?? {}),
      },
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : base.campaigns,
      automations: Array.isArray(parsed.automations)
        ? parsed.automations
        : base.automations,
      businessHours: {
        ...base.businessHours,
        ...(parsed.businessHours ?? {}),
      },
      floatingWidget: {
        ...base.floatingWidget,
        ...(parsed.floatingWidget ?? {}),
      },
      postSale: {
        ...base.postSale,
        ...(parsed.postSale ?? {}),
      },
      surveys: Array.isArray(parsed.surveys) ? parsed.surveys : base.surveys,
      consents: Array.isArray(parsed.consents) ? parsed.consents : base.consents,
      messageHistory: Array.isArray(parsed.messageHistory)
        ? parsed.messageHistory
        : base.messageHistory,
      metaApi: {
        ...base.metaApi,
        ...(parsed.metaApi ?? {}),
      },
    };
  } catch {
    return structuredClone(INITIAL_WHATSAPP_BUNDLE);
  }
}

export function writeWhatsAppBundle(next: WhatsAppModuleBundle): WhatsAppModuleBundle {
  try {
    localStorage.setItem(WHATSAPP_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  emitWhatsAppUpdated();
  return next;
}
