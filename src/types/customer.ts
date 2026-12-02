export type PersonType = 'PF' | 'PJ';

export type CustomerStatus = 'active' | 'inactive';

export type ContactPreference = 'WhatsApp' | 'Telefone' | 'E-mail';

export type TagColorKey =
  | 'emerald'
  | 'gold'
  | 'sky'
  | 'purple'
  | 'amber'
  | 'stone'
  | 'rose';

export interface CustomerTag {
  id: string;
  name: string;
  color: TagColorKey;
  description?: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  zipCode: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  reference?: string;
  isPrimary: boolean;
  isBilling: boolean;
  isDelivery: boolean;
}

export interface CustomerSupportLog {
  id: string;
  channel: ContactPreference | 'Presencial';
  subject: string;
  notes: string;
  agentName: string;
  createdAt: string;
}

export interface CustomerActivityLog {
  id: string;
  action: string;
  actor: string;
  createdAt: string;
}

export interface CustomerPrivacySettings {
  marketingOptIn: boolean;
  preferredChannel: ContactPreference;
  updateRequestedAt?: string;
  anonymizationRequestedAt?: string;
}

export interface CustomerDemoOrderRecord {
  id: string;
  orderNumber: string;
  date: string;
  total: number;
  status: string;
  paymentMethod: string;
}

export interface CustomerDemoFinancialRecord {
  id: string;
  description: string;
  dueDate: string;
  amount: number;
  status: 'Pago' | 'Pendente';
  method: string;
}

export interface Customer {
  id: string;
  code: string;
  avatar?: string;
  personType: PersonType;
  name: string;
  tradeName?: string;
  document: string;
  birthDate?: string;
  stateRegistration?: string;
  status: CustomerStatus;

  phone: string;
  secondaryPhone?: string;
  whatsapp: string;
  email: string;
  contactPreference: ContactPreference;

  addresses: CustomerAddress[];

  origin: string;
  internalNotes: string;
  purchasePreferences: string;
  tagIds: string[];

  ordersCount: number;
  totalSpent: number;
  lastPurchaseDate?: string;

  demoOrders: CustomerDemoOrderRecord[];
  demoFinancials: CustomerDemoFinancialRecord[];

  supportLogs: CustomerSupportLog[];
  activities: CustomerActivityLog[];
  privacy: CustomerPrivacySettings;
  createdAt: string;
}

export interface CustomerUpsertPayload {
  personType: PersonType;
  name: string;
  tradeName?: string;
  document: string;
  birthDate?: string;
  stateRegistration?: string;
  status: CustomerStatus;
  phone: string;
  secondaryPhone?: string;
  whatsapp: string;
  email: string;
  contactPreference: ContactPreference;
  addresses: CustomerAddress[];
  origin: string;
  internalNotes: string;
  purchasePreferences: string;
  marketingOptIn: boolean;
  tagIds: string[];
}

export interface CustomerDashboardMetrics {
  totalCustomers: number;
  newThisMonth: number;
  activeCustomers: number;
  inactiveCustomers: number;
  recurringCustomers: number;
  withoutPurchases: number;
  averageTicket: number;
  totalSales: number;
}
