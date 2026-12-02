import type {
  QuickMessageItem,
  WhatsAppTemplateRecord,
} from '../types/whatsapp';
import { ConfigurationService } from './configurationService';
import {
  readWhatsAppBundle,
  writeWhatsAppBundle,
} from './whatsappStorage';

export const MessageTemplateService = {
  getQuickMessages(): QuickMessageItem[] {
    return readWhatsAppBundle().quickMessages;
  },

  upsertQuickMessage(item: QuickMessageItem): QuickMessageItem[] {
    const bundle = readWhatsAppBundle();
    const exists = bundle.quickMessages.some((q) => q.id === item.id);
    const stamped = {
      ...item,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const next = exists
      ? bundle.quickMessages.map((q) => (q.id === item.id ? stamped : q))
      : [stamped, ...bundle.quickMessages];
    writeWhatsAppBundle({ ...bundle, quickMessages: next });
    return next;
  },

  duplicateQuickMessage(id: string): QuickMessageItem[] {
    const bundle = readWhatsAppBundle();
    const orig = bundle.quickMessages.find((q) => q.id === id);
    if (!orig) return bundle.quickMessages;
    const copy: QuickMessageItem = {
      ...orig,
      id: `qm-${Date.now()}`,
      title: `${orig.title} (Cópia)`,
      shortcut: `${orig.shortcut}-copia`,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const next = [copy, ...bundle.quickMessages];
    writeWhatsAppBundle({ ...bundle, quickMessages: next });
    return next;
  },

  deleteQuickMessage(id: string): QuickMessageItem[] {
    const bundle = readWhatsAppBundle();
    const next = bundle.quickMessages.filter((q) => q.id !== id);
    writeWhatsAppBundle({ ...bundle, quickMessages: next });
    return next;
  },

  getTemplates(): WhatsAppTemplateRecord[] {
    return readWhatsAppBundle().templates;
  },

  upsertTemplate(tpl: WhatsAppTemplateRecord): WhatsAppTemplateRecord[] {
    const bundle = readWhatsAppBundle();
    const cleanName = tpl.internalName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
    // Nunca marcar como aprovado oficialmente pela Meta sem confirmação real
    const safeStatus: WhatsAppTemplateRecord['demoStatus'] =
      tpl.demoStatus === 'Pendente submissão Meta'
        ? 'Pendente submissão Meta'
        : 'Rascunho (Demo)';
    const stamped: WhatsAppTemplateRecord = {
      ...tpl,
      internalName: cleanName || `modelo_${Date.now()}`,
      demoStatus: safeStatus,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const exists = bundle.templates.some((t) => t.id === tpl.id);
    const next = exists
      ? bundle.templates.map((t) => (t.id === tpl.id ? stamped : t))
      : [stamped, ...bundle.templates];
    writeWhatsAppBundle({ ...bundle, templates: next });
    return next;
  },

  deleteTemplate(id: string): WhatsAppTemplateRecord[] {
    const bundle = readWhatsAppBundle();
    const next = bundle.templates.filter((t) => t.id !== id);
    writeWhatsAppBundle({ ...bundle, templates: next });
    return next;
  },

  interpolatePreview(
    rawText: string,
    vars?: Partial<{
      nome_cliente: string;
      numero_pedido: string;
      nome_produto: string;
      valor_pedido: string;
      codigo_rastreamento: string;
      data_entrega: string;
      nome_loja: string;
    }>
  ): string {
    const storeName = ConfigurationService.getSettings().business.storeName;
    const dict: Record<string, string> = {
      '{{nome_cliente}}': vars?.nome_cliente || 'Cliente Exemplo',
      '{{numero_pedido}}': vars?.numero_pedido || 'ML-1024',
      '{{nome_produto}}': vars?.nome_produto || 'Item do Catálogo',
      '{{valor_pedido}}': vars?.valor_pedido || 'R$ 1.890,00',
      '{{codigo_rastreamento}}': vars?.codigo_rastreamento || 'Aguardando postagem',
      '{{data_entrega}}': vars?.data_entrega || 'Em até 5 dias úteis',
      '{{nome_loja}}': vars?.nome_loja || storeName || 'Sua Loja',
    };
    let output = rawText;
    Object.entries(dict).forEach(([token, val]) => {
      output = output.replaceAll(token, val);
    });
    return output;
  },
};
