import type { FinancialSettingsConfig } from './finance';
import type { OrderStatus } from './order';
import type {
  ApprovalRuleConfig,
  PasswordPolicyDemoConfig,
} from './security';

export type SettingsTabKey =
  | 'overview'
  | 'company'
  | 'business'
  | 'store-operation'
  | 'sales'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'payments'
  | 'delivery'
  | 'financial'
  | 'customers'
  | 'notifications'
  | 'email'
  | 'security'
  | 'seo'
  | 'localization'
  | 'currency-taxes'
  | 'integrations'
  | 'backup'
  | 'maintenance'
  | 'system-preferences';

export interface CompanyProfileSettings {
  legalName: string; // Razão social
  tradeName: string; // Nome fantasia
  commercialName: string; // Nome comercial
  cnpj: string;
  stateRegistration: string; // Inscrição estadual
  municipalRegistration: string; // Inscrição municipal
  phone: string;
  whatsapp: string;
  commercialEmail: string;
  financialEmail: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  logoUrl: string;
  backendDocumentValidationNote: string;
}

export interface BusinessCommercialSettings {
  storeName: string;
  slogan: string;
  commercialDescription: string;
  businessSegment: string;
  serviceHours: string;
  servicePhone: string;
  commercialWhatsapp: string;
  serviceEmail: string;
  serviceAddress: string;
  socialLinks: {
    instagram: string;
    facebook: string;
    youtube: string;
    pinterest: string;
    tiktok: string;
  };
  servicePolicy: string;
  additionalInfo: string;
}

export type StoreOperationalStatus = 'open' | 'temp_closed' | 'maintenance';

export interface StoreOperationSettings {
  operationalStatus: StoreOperationalStatus;
  closedNoticeMessage: string;
  allowPurchases: boolean;
  allowCustomerRegistration: boolean;
  allowGuestOrders: boolean;
  showPrices: boolean;
  showAvailability: boolean;
  showOutOfStockProducts: boolean;
  allowFavorites: boolean;
  enableReviews: boolean;
  enableNewsletter: boolean;
}

export interface SalesRulesSettings {
  minOrderValueCents: number;
  maxProductsPerOrder: number;
  maxQuantityPerProduct: number;
  allowMadeToOrderSales: boolean;
  allowOutOfStockSales: boolean;
  requireRegistrationToBuy: boolean;
  allowGuestPurchases: boolean;
  productReservationMinutes: number;
  cancellationPolicy: string;
  availabilityRulesNote: string;
}

export interface OrderConfigurationSettings {
  numberPrefix: string;
  nextSequentialNumber: number;
  initialStatus: OrderStatus;
  paymentDeadlineHours: number;
  preparationDays: number;
  autoCancelExpiredPayments: boolean;
  cancellationRulesNote: string;
  requireAdminConfirmation: boolean;
  statusDisplayNames: Record<OrderStatus, string>;
  statusCustomerMessages: Record<OrderStatus, string>;
  defaultOrderNotes: string;
  preserveHistoricalOrders: true;
}

export type ProductSortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'newest'
  | 'best_rated';

export interface ProductDisplaySettings {
  showPrices: boolean;
  showStockCount: boolean;
  showBrands: boolean;
  showReviews: boolean;
  showSpecifications: boolean;
  showRelatedProducts: boolean;
  showRecommendedProducts: boolean;
  productsPerPage: number;
  defaultSort: ProductSortOption;
  enabledFilters: {
    category: boolean;
    priceRange: boolean;
    material: boolean;
    availability: boolean;
    rating: boolean;
  };
  featuredShowcaseRule: string;
}

export type InventoryValuationMethod =
  | 'weighted_average'
  | 'fifo'
  | 'last_purchase_cost';

export interface InventoryPolicySettings {
  defaultMinStock: number;
  lowStockAlertsEnabled: boolean;
  allowNegativeStock: boolean;
  allowMadeToOrderProducts: boolean;
  controlByVariation: boolean;
  enableStockReservation: boolean;
  reservationDurationMinutes: number;
  outOfStockWarningsEnabled: boolean;
  valuationMethod: InventoryValuationMethod;
  preserveHistoricalMovements: true;
}

export interface FinanceExtendedPreferences {
  primaryCurrency: string;
  decimalPlaces: number;
  defaultRevenueCategoryId: string;
  defaultExpenseCategoryId: string;
  defaultCostCenterId: string;
  discountPolicyNote: string;
  roundingMode: 'half_up' | 'truncate' | 'bankers';
  reportDefaultPeriod: 'current_month' | 'last_30_days' | 'quarter';
  documentExportFormat: 'csv_utf8' | 'print_pdf' | 'both';
  preserveHistoricalEntries: true;
}

export interface CustomerLgpdSettings {
  registrationRequirement: 'required_at_checkout' | 'optional_guest_allowed';
  requiredFields: {
    fullName: boolean;
    email: boolean;
    phone: boolean;
    documentCpfCnpj: boolean;
    birthDate: boolean;
  };
  optionalFields: {
    secondaryPhone: boolean;
    notes: boolean;
  };
  allowIndividualCpf: boolean;
  allowCorporateCnpj: boolean;
  allowMultipleAddresses: boolean;
  allowSelfProfileEdit: boolean;
  dataDeletionPolicy: string;
  requireCommunicationConsent: boolean;
  privacyNoticeSummary: string;
  lgpdDpoEmail: string;
  enableDataRequestWorkflow: boolean;
}

export type NotificationEventKey =
  | 'new_order'
  | 'order_approved'
  | 'order_cancelled'
  | 'payment_confirmed'
  | 'payment_refused'
  | 'new_purchase'
  | 'low_stock'
  | 'out_of_stock'
  | 'new_review'
  | 'new_customer'
  | 'new_support_request'
  | 'overdue_financial_account'
  | 'admin_change';

export interface NotificationRuleConfig {
  event: NotificationEventKey;
  label: string;
  category: 'Pedidos' | 'Pagamentos' | 'Estoque' | 'Clientes' | 'Financeiro' | 'Sistema';
  enabled: boolean;
  channels: {
    adminPanel: boolean;
    email: boolean;
    whatsapp: boolean;
    externalWebhook: boolean;
  };
  recipientUserIds: string[];
}

export type EmailTemplateKey =
  | 'account_confirmation'
  | 'password_recovery'
  | 'order_confirmation'
  | 'payment_approved'
  | 'order_shipped'
  | 'order_delivered'
  | 'order_cancelled'
  | 'payment_refund';

export interface TransactionalEmailTemplate {
  key: EmailTemplateKey;
  title: string;
  subject: string;
  preheader: string;
  bodyText: string;
  active: boolean;
}

export interface EmailTransactionalSettings {
  senderName: string;
  senderEmail: string;
  replyToEmail: string;
  logoUrl: string;
  signature: string;
  primaryColor: string;
  footerText: string;
  smtpProviderLabel: string;
  smtpHostHint: string;
  smtpPortHint: number;
  smtpEncryptionHint: 'TLS' | 'SSL' | 'STARTTLS';
  templates: TransactionalEmailTemplate[];
}

export interface SecurityExtendedConfig {
  sessionTimeoutMinutes: number;
  twoFactorFutureEnabled: boolean;
  activityLogRetentionDays: number;
  immutableAuditPolicyNote: string;
  securityAlertsEnabled: boolean;
  backendEnforcementNote: string;
}

export interface LocalizationSettings {
  defaultLanguage: string;
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY';
  timeFormat: '24h' | '12h';
  timezone: string;
  decimalSeparator: ',' | '.';
  thousandsSeparator: '.' | ',';
  country: string;
  defaultState: string;
  zipMask: string;
  phoneMask: string;
  preserveHistoricalDates: true;
}

export interface CurrencyAndTaxSettings {
  currencyCode: string;
  currencySymbol: string;
  decimalPlaces: number;
  symbolPosition: 'before' | 'after';
  taxRegime:
    | 'Simples Nacional'
    | 'Lucro Presumido'
    | 'Lucro Real'
    | 'MEI'
    | 'A definir no backend';
  taxClassificationNote: string;
  cnaeCode: string;
  demoRatePercent: number;
  showEstimatedTaxNoticeOnCheckout: boolean;
  estimatedTaxDisplayRule: string;
  fiscalIntegrationDisclaimer: string;
}

export type IntegrationCategoryKey =
  | 'whatsapp_business'
  | 'email_service'
  | 'payment_gateway'
  | 'shipping_carrier'
  | 'google_analytics'
  | 'google_tag_manager'
  | 'meta_pixel'
  | 'marketing_tools'
  | 'maps_service'
  | 'cloud_storage'
  | 'external_api';

export interface IntegrationHistoryItem {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  note: string;
}

export interface ExternalIntegrationConfig {
  id: string;
  category: IntegrationCategoryKey;
  name: string;
  description: string;
  connectionType: string;
  status: 'not_connected_demo' | 'configured_backend_pending';
  requiredSettingsLabels: string[];
  publicIdentifierValue: string;
  endpointOrDocsHint: string;
  lastUpdatedAt?: string;
  history: IntegrationHistoryItem[];
}

export type BackupCategoryKey =
  | 'settings'
  | 'products'
  | 'categories'
  | 'customers'
  | 'orders'
  | 'inventory'
  | 'finance'
  | 'store_content';

export interface BackupRecordItem {
  id: string;
  createdAt: string;
  createdBy: string;
  categories: BackupCategoryKey[];
  recordCount: number;
  sizeBytes: number;
  note: string;
  isDemoSnapshot: true;
}

export interface MaintenanceLogItem {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface MaintenanceSettingsState {
  maintenanceMode: boolean;
  publicTitle: string;
  publicMessage: string;
  expectedReturnText: string;
  showAdminBypassNotice: boolean;
  adminNotice: string;
  appVersion: string;
  environmentStatusLabel: string;
  lastCacheCleanupAt?: string;
  history: MaintenanceLogItem[];
}

export interface SetupWizardStepState {
  id: string;
  order: number;
  title: string;
  description: string;
  targetTab: SettingsTabKey | 'appearance-external';
  completed: boolean;
  skipped: boolean;
  optional: boolean;
}

export interface SystemPreferencesConfig {
  whiteLabelMode: boolean;
  defaultSegmentKey: string;
  enableKeyboardShortcuts: boolean;
  compactAdminTables: boolean;
  showDemoEducationalBanners: boolean;
  lastUpdatedAt: string;
  lastUpdatedBy: string;
  lastPublishedAt: string;
}

export interface PlatformSettingsBundle {
  schemaVersion: number;
  company: CompanyProfileSettings;
  business: BusinessCommercialSettings;
  storeOperation: StoreOperationSettings;
  sales: SalesRulesSettings;
  orders: OrderConfigurationSettings;
  products: ProductDisplaySettings;
  inventory: InventoryPolicySettings;
  financePrefs: FinanceExtendedPreferences;
  customers: CustomerLgpdSettings;
  notifications: NotificationRuleConfig[];
  email: EmailTransactionalSettings;
  securityExtended: SecurityExtendedConfig;
  localization: LocalizationSettings;
  currencyAndTax: CurrencyAndTaxSettings;
  systemPreferences: SystemPreferencesConfig;
  setupWizardSteps: SetupWizardStepState[];
}

export interface SettingsPendingOverview {
  completionPercent: number;
  pendingItems: Array<{
    id: string;
    title: string;
    reason: string;
    targetTab: SettingsTabKey;
  }>;
  configuredIntegrationsCount: number;
  unconfiguredIntegrationsCount: number;
}

export interface LaravelSettingsContract {
  endpoints: Record<string, string>;
  tables: string[];
  productionRequirements: string[];
}

export type IntegratedFinanceSettingsSnapshot = FinancialSettingsConfig;
export type IntegratedPasswordPolicySnapshot = PasswordPolicyDemoConfig;
export type IntegratedApprovalRulesSnapshot = ApprovalRuleConfig[];
