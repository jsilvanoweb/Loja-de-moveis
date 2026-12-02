import { STORE_CONFIG } from './storeConfig';
import type {
  AssemblyServiceConfig,
  CommercialShippingSettings,
  DeliveryOccurrenceReason,
  DeliveryRegion,
  DeliveryStatus,
  FreeShippingCampaign,
  FreightRule,
  LogisticsIntegrationConfig,
  Shipment,
  ShippingMethodConfig,
} from '../types/shipping';
import { formatCentsBRL } from '../services/installmentCalculator';

export const DELIVERY_STATUS_LIST: DeliveryStatus[] = [
  'Aguardando preparação',
  'Aguardando agendamento',
  'Agendada',
  'Em separação',
  'Pronta para envio',
  'Coletada',
  'Em transporte',
  'Saiu para entrega',
  'Entregue',
  'Tentativa de entrega sem sucesso',
  'Reagendada',
  'Devolvida',
  'Cancelada',
];

export const DELIVERY_STATUS_STYLES: Record<DeliveryStatus, string> = {
  'Aguardando preparação': 'bg-amber-50 text-amber-800 border-amber-200',
  'Aguardando agendamento': 'bg-yellow-50 text-yellow-800 border-yellow-200',
  Agendada: 'bg-sky-50 text-sky-700 border-sky-200',
  'Em separação': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Pronta para envio': 'bg-violet-50 text-violet-700 border-violet-200',
  Coletada: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  'Em transporte': 'bg-orange-50 text-orange-800 border-orange-200',
  'Saiu para entrega': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Entregue: 'bg-brand-50 text-brand-900 border-brand-200',
  'Tentativa de entrega sem sucesso': 'bg-rose-50 text-rose-700 border-rose-200',
  Reagendada: 'bg-sky-50 text-sky-800 border-sky-300',
  Devolvida: 'bg-purple-50 text-purple-800 border-purple-200',
  Cancelada: 'bg-stone-100 text-stone-600 border-stone-200',
};

export const DELIVERY_STATUS_COLORS: Record<DeliveryStatus, string> = {
  'Aguardando preparação': '#d97706',
  'Aguardando agendamento': '#eab308',
  Agendada: '#0284c7',
  'Em separação': '#4f46e5',
  'Pronta para envio': '#7c3aed',
  Coletada: '#0891b2',
  'Em transporte': '#ea580c',
  'Saiu para entrega': '#10b981',
  Entregue: '#1b4332',
  'Tentativa de entrega sem sucesso': '#e11d48',
  Reagendada: '#0369a1',
  Devolvida: '#9333ea',
  Cancelada: '#a8a29e',
};

export const ALLOWED_DELIVERY_TRANSITIONS: Record<
  DeliveryStatus,
  DeliveryStatus[]
> = {
  'Aguardando preparação': [
    'Aguardando agendamento',
    'Agendada',
    'Em separação',
    'Cancelada',
  ],
  'Aguardando agendamento': ['Agendada', 'Em separação', 'Cancelada'],
  Agendada: [
    'Em separação',
    'Pronta para envio',
    'Saiu para entrega',
    'Reagendada',
    'Cancelada',
  ],
  'Em separação': [
    'Pronta para envio',
    'Agendada',
    'Coletada',
    'Em transporte',
    'Cancelada',
  ],
  'Pronta para envio': [
    'Coletada',
    'Em transporte',
    'Saiu para entrega',
    'Cancelada',
  ],
  Coletada: ['Em transporte', 'Saiu para entrega', 'Cancelada'],
  'Em transporte': [
    'Saiu para entrega',
    'Entregue',
    'Tentativa de entrega sem sucesso',
    'Devolvida',
  ],
  'Saiu para entrega': [
    'Entregue',
    'Tentativa de entrega sem sucesso',
    'Reagendada',
  ],
  Entregue: ['Devolvida'],
  'Tentativa de entrega sem sucesso': [
    'Reagendada',
    'Saiu para entrega',
    'Devolvida',
    'Cancelada',
  ],
  Reagendada: [
    'Em separação',
    'Pronta para envio',
    'Saiu para entrega',
    'Entregue',
    'Cancelada',
  ],
  Devolvida: [],
  Cancelada: [],
};

export const DELIVERY_OCCURRENCE_REASONS: DeliveryOccurrenceReason[] = [
  'Cliente ausente',
  'Endereço incorreto',
  'Produto avariado',
  'Entrega recusada',
  'Dificuldade de acesso',
  'Necessidade de reagendamento',
];

export const INITIAL_SHIPPING_METHODS: ShippingMethodConfig[] = [
  {
    id: 'meth-own',
    code: 'own_delivery',
    name: 'Entrega Própria MeuLar',
    description:
      'Frota especializada para móveis com manuseio cuidadoso na Grande São Paulo e região.',
    orderDeliveryType: 'Entrega própria',
    minDays: 2,
    maxDays: 5,
    basePriceCents: 6900,
    supportedRegionIds: ['reg-sp-capital', 'reg-sp-interior'],
    maxWeightKg: 600,
    maxDimensionsCm: { height: 240, width: 320, depth: 160 },
    enabled: true,
    displayOrder: 1,
    requiresAddress: true,
    includesAssemblyOption: true,
  },
  {
    id: 'meth-assembly',
    code: 'assembly_delivery',
    name: 'Entrega com Montagem Inclusa',
    description:
      'Transporte próprio + montagem básica realizada no endereço pela equipe técnica.',
    orderDeliveryType: 'Entrega própria',
    minDays: 3,
    maxDays: 7,
    basePriceCents: 14900,
    supportedRegionIds: ['reg-sp-capital'],
    maxWeightKg: 600,
    maxDimensionsCm: { height: 240, width: 320, depth: 160 },
    enabled: true,
    displayOrder: 2,
    requiresAddress: true,
    includesAssemblyOption: true,
  },
  {
    id: 'meth-carrier',
    code: 'carrier',
    name: 'Transportadora Nacional',
    description:
      'Parceiros logísticos especializados em móveis e cargas volumosas para todo o Brasil.',
    orderDeliveryType: 'Transportadora',
    minDays: 5,
    maxDays: 12,
    basePriceCents: 9900,
    supportedRegionIds: ['reg-sp-capital', 'reg-sp-interior', 'reg-brasil'],
    maxWeightKg: 1000,
    maxDimensionsCm: { height: 250, width: 350, depth: 180 },
    enabled: true,
    displayOrder: 3,
    requiresAddress: true,
    includesAssemblyOption: false,
  },
  {
    id: 'meth-express',
    code: 'express',
    name: 'Entrega Expressa Regional',
    description: 'Prioridade de rota para entrega rápida em capitais atendidas.',
    orderDeliveryType: 'Entrega própria',
    minDays: 1,
    maxDays: 2,
    basePriceCents: 12900,
    supportedRegionIds: ['reg-sp-capital'],
    maxWeightKg: 280,
    maxDimensionsCm: { height: 210, width: 250, depth: 120 },
    enabled: true,
    displayOrder: 4,
    requiresAddress: true,
    includesAssemblyOption: true,
  },
  {
    id: 'meth-scheduled',
    code: 'scheduled',
    name: 'Entrega Agendada (Turno)',
    description:
      'Escolha a melhor data e período (manhã/tarde) para receber seu pedido.',
    orderDeliveryType: 'Entrega própria',
    minDays: 3,
    maxDays: 8,
    basePriceCents: 8900,
    supportedRegionIds: ['reg-sp-capital', 'reg-sp-interior'],
    maxWeightKg: 500,
    maxDimensionsCm: { height: 240, width: 300, depth: 150 },
    enabled: true,
    displayOrder: 5,
    requiresAddress: true,
    includesAssemblyOption: true,
  },
  {
    id: 'meth-correios',
    code: 'correios',
    name: 'Correios (Volumes Pequenos)',
    description:
      'Disponível apenas para itens leves e compactos (decoração, luminárias, banquetas).',
    orderDeliveryType: 'Transportadora',
    minDays: 4,
    maxDays: 9,
    basePriceCents: 3900,
    supportedRegionIds: ['reg-sp-capital', 'reg-sp-interior', 'reg-brasil'],
    maxWeightKg: 30,
    maxDimensionsCm: { height: 100, width: 100, depth: 100 },
    enabled: true,
    displayOrder: 6,
    requiresAddress: true,
    includesAssemblyOption: false,
  },
  {
    id: 'meth-pickup',
    code: 'store_pickup',
    name: 'Retirada na Loja Física',
    description: `Retire gratuitamente no showroom (${STORE_CONFIG.address}).`,
    orderDeliveryType: 'Retirada na loja',
    minDays: 1,
    maxDays: 2,
    basePriceCents: 0,
    supportedRegionIds: ['reg-sp-capital', 'reg-sp-interior', 'reg-brasil'],
    maxWeightKg: 2000,
    maxDimensionsCm: { height: 300, width: 400, depth: 300 },
    enabled: true,
    displayOrder: 7,
    requiresAddress: false,
    includesAssemblyOption: false,
  },
];

export const INITIAL_DELIVERY_REGIONS: DeliveryRegion[] = [
  {
    id: 'reg-sp-capital',
    name: 'São Paulo Capital & Grande SP',
    scopeType: 'zip_range',
    state: 'SP',
    city: 'São Paulo',
    zipStart: '01000000',
    zipEnd: '09999999',
    priority: 100,
    fixedFeeCents: 4900,
    perKgCents: 80,
    perCubicMeterCents: 2500,
    minDays: 2,
    maxDays: 5,
    minOrderCents: 5000,
    maxWeightKg: 800,
    availableMethodIds: [
      'meth-own',
      'meth-assembly',
      'meth-express',
      'meth-scheduled',
      'meth-carrier',
      'meth-correios',
      'meth-pickup',
    ],
    assemblyAvailable: true,
    freeShippingMinCents: 249900,
    status: 'active',
  },
  {
    id: 'reg-sp-interior',
    name: 'Interior e Litoral de São Paulo',
    scopeType: 'zip_range',
    state: 'SP',
    zipStart: '11000000',
    zipEnd: '19999999',
    priority: 80,
    fixedFeeCents: 7900,
    perKgCents: 120,
    perCubicMeterCents: 3500,
    minDays: 3,
    maxDays: 7,
    minOrderCents: 10000,
    maxWeightKg: 800,
    availableMethodIds: [
      'meth-own',
      'meth-scheduled',
      'meth-carrier',
      'meth-correios',
      'meth-pickup',
    ],
    assemblyAvailable: false,
    freeShippingMinCents: 299900,
    status: 'active',
  },
  {
    id: 'reg-brasil',
    name: 'Demais Regiões do Brasil (Nacional)',
    scopeType: 'custom',
    priority: 10,
    fixedFeeCents: 11900,
    perKgCents: 190,
    perCubicMeterCents: 5000,
    minDays: 6,
    maxDays: 14,
    minOrderCents: 10000,
    maxWeightKg: 1000,
    availableMethodIds: ['meth-carrier', 'meth-correios', 'meth-pickup'],
    assemblyAvailable: false,
    freeShippingMinCents: 399900,
    status: 'active',
  },
];

export const INITIAL_FREIGHT_RULES: FreightRule[] = [
  {
    id: 'rule-pickup-free',
    name: 'Retirada gratuita na loja',
    type: 'free_pickup',
    active: true,
    priority: 100,
    baseFeeCents: 0,
    extraFeeCents: 0,
    methodIds: ['meth-pickup'],
    description: 'Zera qualquer cobrança de frete ao retirar na loja.',
  },
  {
    id: 'rule-heavy-tier',
    name: 'Adicional cargas acima de 120 kg',
    type: 'weight_range',
    active: true,
    priority: 60,
    minWeightKg: 120,
    maxWeightKg: 2000,
    baseFeeCents: 0,
    extraFeeCents: 4500,
    methodIds: ['meth-own', 'meth-carrier', 'meth-scheduled'],
    description:
      'Acréscimo logístico demonstrativo para móveis de grande porte acima de 120 kg.',
  },
  {
    id: 'rule-volume-tier',
    name: 'Cubagem elevada (> 1,5 m³)',
    type: 'volume',
    active: true,
    priority: 50,
    minVolumeM3: 1.5,
    baseFeeCents: 0,
    extraFeeCents: 3500,
    methodIds: ['meth-carrier', 'meth-own'],
    description: 'Ajuste demonstrativo por ocupação volumétrica no caminhão.',
  },
];

export const INITIAL_FREE_SHIPPING_CAMPAIGNS: FreeShippingCampaign[] = [
  {
    id: 'camp-frete-2499',
    name: 'Frete Grátis Grande SP acima de R$ 2.499,00',
    active: true,
    minOrderCents: 249900,
    productIds: [],
    categorySlugs: [],
    regionIds: ['reg-sp-capital', 'reg-sp-interior'],
    methodIds: ['meth-own', 'meth-carrier', 'meth-scheduled'],
    startDate: '2026-01-01',
    endDate: '2026-12-31',
  },
];

export const INITIAL_ASSEMBLY_SERVICES: AssemblyServiceConfig[] = [
  {
    id: 'asm-basic',
    name: 'Montagem Padrão de Móvel',
    description:
      'Montagem completa no cômodo escolhido com regulagem de portas e ferragens.',
    priceCents: 12900,
    regionIds: ['reg-sp-capital', 'reg-sp-interior'],
    categorySlugs: [],
    productIds: [],
    extraDays: 1,
    enabled: true,
  },
  {
    id: 'asm-disassembly',
    name: 'Desmontagem de Móvel Antigo',
    description: 'Desmontagem segura para liberação do espaço de instalação.',
    priceCents: 8900,
    regionIds: ['reg-sp-capital'],
    categorySlugs: ['quartos', 'guarda-roupas', 'sala-de-estar'],
    productIds: [],
    extraDays: 0,
    enabled: true,
  },
  {
    id: 'asm-stairs',
    name: 'Içamento / Subida por Escada (Acima 2º andar)',
    description:
      'Equipe adicional para prédios sem elevador ou com acesso restrito.',
    priceCents: 9900,
    regionIds: ['reg-sp-capital', 'reg-sp-interior'],
    categorySlugs: [],
    productIds: [],
    extraDays: 0,
    enabled: true,
  },
];

export const INITIAL_COMMERCIAL_SHIPPING_SETTINGS: CommercialShippingSettings = {
  assemblyServicesModuleEnabled: true,
  storePickupAddress: STORE_CONFIG.address,
  demoDisclaimer:
    'Valores e prazos demonstrativos — cotação definitiva confirmada via backend Laravel.',
  scheduling: {
    availableWeekdays: [1, 2, 3, 4, 5, 6],
    timeSlots: ['08:00 - 12:00', '13:00 - 17:00', '18:00 - 20:00'],
    dailyCapacity: 12,
    blockedDates: [],
  },
};

export const INITIAL_LOGISTICS_INTEGRATIONS: LogisticsIntegrationConfig[] = [
  {
    id: 'correios',
    name: 'Correios (SIGEP / API Contrato)',
    shortLabel: 'CR',
    description:
      'Cotação de PAC/SEDEX e geração de etiquetas para itens compatíveis com limite dos Correios.',
    environment: 'demonstracao',
    activeInDemo: true,
    connectionStatus: 'not_connected_demo',
    endpointHint: '/api/shipping/quotes/correios',
    notes: 'Contrato postal e cartão de postagem armazenados exclusivamente no Laravel.',
  },
  {
    id: 'melhor_envio',
    name: 'Melhor Envio',
    shortLabel: 'ME',
    description:
      'Hub multicotação para múltiplas transportadoras e geração centralizada de etiquetas.',
    environment: 'demonstracao',
    activeInDemo: true,
    connectionStatus: 'not_connected_demo',
    endpointHint: '/api/shipping/quotes/melhor-envio',
    notes: 'OAuth2 e Bearer Token gerenciados exclusivamente no servidor backend.',
  },
  {
    id: 'frenet',
    name: 'Frenet Gateway de Fretes',
    shortLabel: 'FR',
    description:
      'Gateway brasileiro especializado em tabelas de transportadoras de grande porte para móveis.',
    environment: 'demonstracao',
    activeInDemo: true,
    connectionStatus: 'not_connected_demo',
    endpointHint: '/api/shipping/quotes/frenet',
    notes: 'Ideal para móveis pesados com tabelas customizadas por cubagem.',
  },
  {
    id: 'jadlog',
    name: 'Jadlog Transportadora',
    shortLabel: 'JL',
    description: 'Coleta e rastreio fracionado nacional (.Package e .Com).',
    environment: 'demonstracao',
    activeInDemo: false,
    connectionStatus: 'not_connected_demo',
    endpointHint: '/api/shipping/quotes/jadlog',
    notes: 'Credenciais de cliente configuradas no .env do Laravel.',
  },
  {
    id: 'custom_carrier',
    name: 'Transportadoras Personalizadas / Regionais',
    shortLabel: 'TP',
    description:
      'Adaptador plugável para APIs próprias ou tabelas CSV de transportadoras moveleiras.',
    environment: 'demonstracao',
    activeInDemo: true,
    connectionStatus: 'not_connected_demo',
    endpointHint: '/api/shipping/quotes/custom',
    notes: 'Preparado para múltiplos lojistas e segmentos diferentes.',
  },
  {
    id: 'cep_lookup',
    name: 'Consulta de CEP (ViaCEP / BrasilAPI Proxy)',
    shortLabel: 'CEP',
    description:
      'Preenchimento automático de logradouro, bairro, cidade e UF no checkout.',
    environment: 'demonstracao',
    activeInDemo: true,
    connectionStatus: 'not_connected_demo',
    endpointHint: '/api/shipping/cep/{cep}',
    notes: 'Proxy backend recomendado para cache e controle de rate limit.',
  },
  {
    id: 'route_calc',
    name: 'Otimização de Rotas (Frota Própria)',
    shortLabel: 'RT',
    description:
      'Sequenciamento futuro de entregas diárias por motorista e capacidade de caminhão.',
    environment: 'demonstracao',
    activeInDemo: false,
    connectionStatus: 'not_connected_demo',
    endpointHint: '/api/shipping/routes/optimize',
    notes: 'Chaves de mapas mantidas exclusivamente no servidor.',
  },
];

export function buildDeliveryWhatsAppTemplates(shipment: Shipment) {
  const firstName = shipment.customerNameSnapshot.split(' ')[0];
  const etaStr = shipment.estimatedDate
    ? new Date(`${shipment.estimatedDate}T12:00:00`).toLocaleDateString('pt-BR')
    : 'a confirmar';
  const freightStr =
    shipment.freightChargedCents > 0
      ? formatCentsBRL(shipment.freightChargedCents)
      : 'Frete Grátis';

  return [
    {
      id: 'scheduled',
      label: 'Entrega agendada',
      text: `Olá, ${firstName}! A entrega do pedido ${shipment.orderNumber} (${STORE_CONFIG.name}) foi agendada para ${
        shipment.scheduledDate
          ? new Date(`${shipment.scheduledDate}T12:00:00`).toLocaleDateString('pt-BR')
          : etaStr
      }${shipment.scheduledSlot ? ` no período ${shipment.scheduledSlot}` : ''}. Modalidade: ${shipment.methodName}.`,
    },
    {
      id: 'shipped',
      label: 'Pedido enviado',
      text: `Boas notícias, ${firstName}! Seu pedido ${shipment.orderNumber} foi despachado via ${
        shipment.carrierName || shipment.methodName
      }. Código de acompanhamento demonstrativo: ${shipment.trackingCode}. Previsão: ${etaStr}.`,
    },
    {
      id: 'in_transit',
      label: 'Pedido em transporte',
      text: `Olá, ${firstName}! O pedido ${shipment.orderNumber} encontra-se em transporte (${shipment.trackingCode}). Acompanhe o andamento na aba Meus Pedidos da ${STORE_CONFIG.name}.`,
    },
    {
      id: 'out_for_delivery',
      label: 'Saiu para entrega',
      text: `Olá, ${firstName}! Seu pedido ${shipment.orderNumber} saiu para entrega hoje! Responsável: ${
        shipment.driverName || shipment.carrierName || 'Equipe MeuLar'
      }. Por favor, certifique-se de que haverá alguém para o recebimento.`,
    },
    {
      id: 'delivered',
      label: 'Entrega concluída',
      text: `Olá, ${firstName}! Confirmamos a entrega do pedido ${shipment.orderNumber} (${freightStr}). Agradecemos por escolher a ${STORE_CONFIG.name}!`,
    },
    {
      id: 'failed_attempt',
      label: 'Tentativa sem sucesso',
      text: `Olá, ${firstName}. Realizamos uma tentativa de entrega do pedido ${shipment.orderNumber}, mas não foi possível concluir o recebimento. Entre em contato conosco para alinharmos o novo envio.`,
    },
    {
      id: 'rescheduled',
      label: 'Reagendamento',
      text: `Olá, ${firstName}! Confirmamos o reagendamento da entrega do pedido ${shipment.orderNumber} para ${
        shipment.scheduledDate
          ? new Date(`${shipment.scheduledDate}T12:00:00`).toLocaleDateString('pt-BR')
          : etaStr
      }${shipment.scheduledSlot ? ` (${shipment.scheduledSlot})` : ''}. Qualquer dúvida estamos à disposição.`,
    },
  ];
}
