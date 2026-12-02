export type WhatsAppSectionTab =
  | 'overview'
  | 'conversations'
  | 'attendance'
  | 'customers'
  | 'quick-messages'
  | 'templates'
  | 'order-notifications'
  | 'cart-recovery'
  | 'campaigns'
  | 'automations'
  | 'queues'
  | 'teams'
  | 'settings'
  | 'history'
  | 'reports';

export type ConversationStatus =
  | 'Nova'
  | 'Aguardando atendimento'
  | 'Em atendimento'
  | 'Aguardando cliente'
  | 'Resolvida'
  | 'Encerrada';

export type ConversationPriority = 'Normal' | 'Alta' | 'Urgente';

export interface ConversationMessage {
  id: string;
  senderType: 'customer' | 'agent' | 'system_demo';
  senderName: string;
  body: string;
  attachmentLabel?: string;
  timestamp: string;
  deliveryStatus:
    | 'Rascunho'
    | 'Aguardando envio'
    | 'Enviado (Demo)'
    | 'Entregue (Demo)'
    | 'Lido (Demo)'
    | 'Falhou (Demo)'
    | 'Cancelado';
  isDemoRecord: true;
}

export interface WhatsAppConversation {
  id: string;
  customerId?: string;
  customerName: string;
  customerAvatar?: string;
  normalizedPhone: string;
  maskedPhone: string;
  customerEmail?: string;
  status: ConversationStatus;
  priority: ConversationPriority;
  teamId: string;
  teamName: string;
  departmentName: string;
  assignedUserId?: string;
  assignedUserName?: string;
  unreadCount: number;
  isImportant: boolean;
  isRestrictedTeamOnly: boolean;
  tags: string[];
  internalNotes: string[];
  relatedOrderIds: string[];
  lastMessagePreview: string;
  lastMessageAt: string;
  firstResponseSeconds?: number;
  resolutionMinutes?: number;
  messages: ConversationMessage[];
  createdAt: string;
  isDemoRecord: true;
}

export interface SupportTeam {
  id: string;
  name: string;
  departmentName: string;
  description: string;
  leaderUserId: string;
  memberUserIds: string[];
  serviceHoursSummary: string;
  queueMode: 'manual' | 'round_robin_future' | 'priority_queue';
  restrictedAccess: boolean;
  active: boolean;
}

export type QuickMessageCategory =
  | 'Saudação'
  | 'Pedidos'
  | 'Pagamentos'
  | 'Entregas'
  | 'Ofertas'
  | 'Encerramento';

export interface QuickMessageItem {
  id: string;
  title: string;
  category: QuickMessageCategory;
  shortcut: string;
  content: string;
  active: boolean;
  updatedAt: string;
}

export type TemplateCategory =
  | 'Atendimento'
  | 'Pedidos'
  | 'Pagamentos'
  | 'Entregas'
  | 'Pós-venda'
  | 'Promoções'
  | 'Recuperação de carrinho'
  | 'Datas comemorativas';

export interface WhatsAppTemplateRecord {
  id: string;
  internalName: string;
  category: TemplateCategory;
  language: 'pt_BR' | 'en_US' | 'es';
  purpose: string;
  content: string;
  variables: string[];
  demoStatus: 'Rascunho (Demo)' | 'Pendente submissão Meta';
  updatedAt: string;
}

export type OrderNotifyEventKey =
  | 'order_received'
  | 'order_confirmed'
  | 'payment_approved'
  | 'payment_refused'
  | 'order_preparing'
  | 'order_shipped'
  | 'order_out_for_delivery'
  | 'order_delivered'
  | 'order_cancelled'
  | 'refund_processed';

export type PaymentNotifyEventKey =
  | 'pix_generated'
  | 'payment_confirmed'
  | 'payment_pending'
  | 'boleto_issued'
  | 'payment_refused'
  | 'payment_refunded';

export type DeliveryNotifyEventKey =
  | 'delivery_separated'
  | 'delivery_packed'
  | 'delivery_shipped'
  | 'tracking_available'
  | 'delivery_in_progress'
  | 'delivery_completed'
  | 'delivery_failed_attempt'
  | 'delivery_eta_updated';

export interface TransactionalNotificationRule<K extends string = string> {
  eventKey: K;
  label: string;
  description: string;
  enabled: boolean;
  templateId: string;
  customMessagePreview: string;
}

export type CartRecoveryStatus =
  | 'Pendente'
  | 'Recuperado (Demo)'
  | 'Expirado'
  | 'Sem consentimento'
  | 'Não elegível';

export interface AbandonedCartRecord {
  id: string;
  customerId?: string;
  customerName: string;
  maskedPhone: string;
  normalizedPhone: string;
  hasPromotionalConsent: boolean;
  itemsSummary: string[];
  totalItems: number;
  cartValueCents: number;
  lastActivityAt: string;
  hoursAbandoned: number;
  status: CartRecoveryStatus;
  attemptsCount: number;
  recoveryLinkPath: string;
  isDemoRecord: true;
}

export interface CartRecoveryConfig {
  enabled: boolean;
  firstAttemptHours: number;
  secondAttemptHours: number;
  finalAttemptHours: number;
  templateId: string;
  includeCartLink: boolean;
}

export type CampaignAudienceFilter =
  | 'all_consented'
  | 'vip_customers'
  | 'recurring_customers'
  | 'inactive_customers'
  | 'by_tag'
  | 'by_group';

export interface WhatsAppCampaignRecord {
  id: string;
  name: string;
  audienceType: CampaignAudienceFilter;
  audienceTagOrGroup?: string;
  selectedCustomerIds: string[];
  eligibleConsentedCount: number;
  templateId: string;
  messageBody: string;
  couponCode?: string;
  destinationLink: string;
  scheduledAt: string;
  status: 'Rascunho' | 'Planejada (Demo)' | 'Pausada';
  createdAt: string;
}

export type AutomationTriggerKey =
  | 'first_contact_welcome'
  | 'outside_business_hours'
  | 'receipt_confirmation'
  | 'conversation_distribution'
  | 'department_routing'
  | 'initial_response'
  | 'new_order_created'
  | 'payment_status_changed'
  | 'delivery_status_changed'
  | 'abandoned_cart_detected';

export interface AutomationRuleRecord {
  id: string;
  name: string;
  trigger: AutomationTriggerKey;
  conditionSummary: string;
  actionType: string;
  targetTeamId?: string;
  templateId?: string;
  scheduleScope: 'always' | 'business_hours_only' | 'out_of_hours_only';
  active: boolean;
  demoOnlyNote: string;
}

export type DayOfWeekKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface DayScheduleInterval {
  start: string;
  end: string;
}

export interface DayScheduleConfig {
  day: DayOfWeekKey;
  label: string;
  enabled: boolean;
  intervals: DayScheduleInterval[];
}

export interface SpecialDateSchedule {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  closedAllDay: boolean;
  intervals: DayScheduleInterval[];
}

export interface BusinessHoursConfig {
  days: DayScheduleConfig[];
  specialDates: SpecialDateSchedule[];
  outOfHoursMessage: string;
}

export interface FloatingWhatsAppConfig {
  enabled: boolean;
  phoneNumber: string;
  initialMessage: string;
  greetingText: string;
  buttonColor: string;
  position: 'bottom-right' | 'bottom-left';
  size: 'sm' | 'md' | 'lg';
  iconStyle: 'message' | 'headphones' | 'sparkles';
  displayScope: 'all_public' | 'home_and_catalog' | 'product_and_checkout';
  businessHoursSummary: string;
  outOfHoursNotice: string;
}

export interface PostSaleAndSurveyConfig {
  thankYouEnabled: boolean;
  deliveryConfirmEnabled: boolean;
  surveyEnabled: boolean;
  reviewRequestEnabled: boolean;
  assemblyGuideEnabled: boolean;
  warrantyInfoEnabled: boolean;
  daysAfterDeliveryToSend: number;
  surveyQuestion: string;
  surveyMessageTemplate: string;
  allowFiveStarAndComment: boolean;
}

export interface SatisfactionSurveyModelRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  question: string;
  ratingDemo?: 1 | 2 | 3 | 4 | 5;
  commentDemo?: string;
  status: 'Aguardando resposta (Demo)' | 'Modelo demonstrativo' | 'Pronto p/ avaliação Etapa 13';
  createdAt: string;
  isDemoRecord: true;
}

export interface CustomerConsentRecord {
  customerId: string;
  customerName: string;
  normalizedPhone: string;
  maskedPhone: string;
  transactionalOptIn: boolean;
  promotionalOptIn: boolean;
  purpose: string;
  origin: string;
  consentDate: string;
  unsubscribeRequestedAt?: string;
  changeHistory: Array<{
    id: string;
    timestamp: string;
    actor: string;
    summary: string;
  }>;
}

export interface MessageHistoryRecord {
  id: string;
  customerName: string;
  maskedPhone: string;
  messagePreview: string;
  messageType: 'Atendimento' | 'Transacional (Demo)' | 'Recuperação (Demo)' | 'Campanha (Demo)' | 'Pós-venda (Demo)';
  templateName?: string;
  timestamp: string;
  status:
    | 'Rascunho'
    | 'Aguardando envio'
    | 'Enviado (Demo)'
    | 'Entregue (Demo)'
    | 'Lido (Demo)'
    | 'Falhou (Demo)'
    | 'Cancelado';
  responsibleName: string;
  relatedOrderNumber?: string;
  isDemoRecord: true;
}

export interface MetaOfficialApiConfig {
  businessAccountId: string;
  phoneNumberId: string;
  appId: string;
  webhookCallbackHint: string;
  apiVersion: string;
  connectionStatus: 'not_connected_demo' | 'prepared_pending_laravel';
  receiveTextMessages: boolean;
  receiveStatusWebhooks: boolean;
  enableQueueRetries: boolean;
  enableIdempotencyKeys: boolean;
  lastUpdatedAt?: string;
}

export interface WhatsAppModuleBundle {
  conversations: WhatsAppConversation[];
  teams: SupportTeam[];
  quickMessages: QuickMessageItem[];
  templates: WhatsAppTemplateRecord[];
  orderNotifications: TransactionalNotificationRule<OrderNotifyEventKey>[];
  paymentNotifications: TransactionalNotificationRule<PaymentNotifyEventKey>[];
  deliveryNotifications: TransactionalNotificationRule<DeliveryNotifyEventKey>[];
  abandonedCarts: AbandonedCartRecord[];
  cartRecoveryConfig: CartRecoveryConfig;
  campaigns: WhatsAppCampaignRecord[];
  automations: AutomationRuleRecord[];
  businessHours: BusinessHoursConfig;
  floatingWidget: FloatingWhatsAppConfig;
  postSale: PostSaleAndSurveyConfig;
  surveys: SatisfactionSurveyModelRecord[];
  consents: CustomerConsentRecord[];
  messageHistory: MessageHistoryRecord[];
  metaApi: MetaOfficialApiConfig;
  productCustomMessageTemplate: string;
  checkoutCustomMessageTemplate: string;
}

export interface LaravelWhatsAppContract {
  endpoints: Record<string, string>;
  tables: string[];
  officialApiRequirements: string[];
}
