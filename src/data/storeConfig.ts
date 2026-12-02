import type { StoreInfo } from '../types';

/**
 * Configuração institucional centralizada da loja.
 * Facilita a troca de marca, cores, contatos e integração futura com a API Laravel.
 */
export const STORE_CONFIG: StoreInfo = {
  name: 'MeuLar Móveis',
  tagline: 'Móveis para uma vida melhor',
  phone: '(11) 9 7207-8988',
  whatsapp: '5511972078988',
  email: 'contato@meularmoveis.com.br',
  cnpj: '00.000.000/0001-00',
  address: 'Av. Brasil, 1500 — São Paulo, SP',
  copyrightYear: 2026,
  colors: {
    primaryDark: '#0a2a19',
    primary: '#103b24',
    primaryLight: '#164b2e',
    accentGold: '#e5b528',
    wood: '#9f6d43',
    background: '#faf8f5',
  },
  topBarItems: [
    { id: 'delivery', text: 'Entrega em todo o Brasil', icon: 'truck' },
    { id: 'security', text: 'Compra 100% Segura', icon: 'shield' },
    { id: 'payment', text: 'Pagamento Facilitado', icon: 'card' },
    { id: 'support', text: 'Atendimento: (11) 9 7207 8988', icon: 'headphones' },
  ],
  socialLinks: [
    { name: 'Facebook', href: '#facebook', platform: 'facebook' },
    { name: 'Instagram', href: '#instagram', platform: 'instagram' },
    { name: 'YouTube', href: '#youtube', platform: 'youtube' },
    { name: 'WhatsApp', href: '#whatsapp', platform: 'whatsapp' },
  ],
};

export const STORE_BENEFITS = [
  {
    id: 'secure',
    title: 'Compra Segura',
    subtitle: 'Seus dados protegidos',
    icon: 'shield' as const,
  },
  {
    id: 'payment',
    title: 'Pagamento Facilitado',
    subtitle: 'Pix, Cartão ou Boleto',
    icon: 'card' as const,
  },
  {
    id: 'shipping',
    title: 'Entrega Rápida',
    subtitle: 'Para todo o Brasil',
    icon: 'truck' as const,
  },
  {
    id: 'support',
    title: 'Suporte Especializado',
    subtitle: 'Estamos prontos para ajudar',
    icon: 'headphones' as const,
  },
];
