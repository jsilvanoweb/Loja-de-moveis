export type SupplierStatus = 'active' | 'inactive';

export interface SupplierRating {
  quality: number;
  deadlines: number;
  service: number;
  commercialTerms: number;
}

export interface SupplierInternalNote {
  id: string;
  author: string;
  type: 'comentario' | 'ocorrencia';
  text: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  companyName: string;
  tradeName: string;
  cnpj: string;
  stateRegistration: string;
  segment: string;
  status: SupplierStatus;

  contactName: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  zipCode: string;
  city: string;
  state: string;

  avgDeliveryDays: number;
  paymentConditions: string;
  minOrderValue: number;
  paymentTerm: string;
  commercialNotes: string;

  rating: SupplierRating;
  internalNotes: SupplierInternalNote[];
  createdAt: string;
}

export interface SupplierUpsertPayload {
  companyName: string;
  tradeName: string;
  cnpj: string;
  stateRegistration: string;
  segment: string;
  status: SupplierStatus;
  contactName: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  zipCode: string;
  city: string;
  state: string;
  avgDeliveryDays: number;
  paymentConditions: string;
  minOrderValue: number;
  paymentTerm: string;
  commercialNotes: string;
}
