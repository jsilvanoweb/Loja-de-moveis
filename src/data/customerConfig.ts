import type { ContactPreference, CustomerTag, TagColorKey } from '../types/customer';
import { STORE_CONFIG } from './storeConfig';

/**
 * Configurações reutilizáveis do módulo de clientes.
 * Centralizadas para permitir uso em diferentes segmentos comerciais além de móveis.
 */
export const CUSTOMER_MODULE_CONFIG = {
  codePrefix: 'CLI',
  origins: [
    'Loja Virtual',
    'WhatsApp',
    'Instagram',
    'Indicação',
    'Loja Física',
    'Importação CSV',
  ],
  contactPreferences: ['WhatsApp', 'Telefone', 'E-mail'] as ContactPreference[],
  whatsappTemplates: (customerName: string) => [
    {
      id: 'welcome',
      label: 'Boas-vindas / Atendimento',
      text: `Olá, ${customerName}! Aqui é da equipe ${STORE_CONFIG.name}. Como podemos ajudar hoje?`,
    },
    {
      id: 'followup',
      label: 'Acompanhamento de interesse',
      text: `Olá, ${customerName}! Passando para saber se você precisa de mais detalhes ou condições especiais na ${STORE_CONFIG.name}.`,
    },
    {
      id: 'update',
      label: 'Atualização cadastral',
      text: `Olá, ${customerName}! Gostaríamos de confirmar seus dados e endereço de entrega na ${STORE_CONFIG.name}.`,
    },
  ],
};

export const TAG_COLOR_STYLES: Record<
  TagColorKey,
  { label: string; badgeClass: string; dotClass: string }
> = {
  emerald: {
    label: 'Verde Institucional',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  gold: {
    label: 'Dourado',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    dotClass: 'bg-amber-500',
  },
  sky: {
    label: 'Azul',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  purple: {
    label: 'Roxo',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    dotClass: 'bg-purple-500',
  },
  amber: {
    label: 'Âmbar',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    dotClass: 'bg-orange-500',
  },
  stone: {
    label: 'Neutro',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
    dotClass: 'bg-stone-500',
  },
  rose: {
    label: 'Rosa / Alerta',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

export const INITIAL_CUSTOMER_TAGS: CustomerTag[] = [
  { id: 'tag-new', name: 'Novo cliente', color: 'sky' },
  { id: 'tag-recurring', name: 'Cliente recorrente', color: 'emerald' },
  { id: 'tag-vip', name: 'Cliente VIP', color: 'gold' },
  { id: 'tag-potential', name: 'Cliente potencial', color: 'purple' },
  { id: 'tag-inactive', name: 'Cliente inativo', color: 'stone' },
  { id: 'tag-pj', name: 'Pessoa jurídica', color: 'amber' },
  { id: 'tag-reseller', name: 'Revendedor', color: 'rose' },
];
