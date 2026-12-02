export type SecuritySectionTab =
  | 'overview'
  | 'users'
  | 'create-user'
  | 'roles-departments'
  | 'groups'
  | 'access-profiles'
  | 'permissions'
  | 'sessions'
  | 'activities'
  | 'audit'
  | 'security-settings';

export type AdminModuleKey =
  | 'dashboard'
  | 'produtos'
  | 'categorias'
  | 'estoque'
  | 'fornecedores'
  | 'clientes'
  | 'pedidos'
  | 'pagamentos'
  | 'entregas'
  | 'aparencia'
  | 'promocoes'
  | 'financeiro'
  | 'relatorios'
  | 'usuarios'
  | 'configuracoes'
  | 'whatsapp';

export type PermissionActionKey =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'export'
  | 'print'
  | 'configure';

export type PermissionKey =
  | `${AdminModuleKey}.${PermissionActionKey}`
  | 'produtos.change_price'
  | 'produtos.manage_categories'
  | 'estoque.entry'
  | 'estoque.exit'
  | 'estoque.adjust'
  | 'estoque.inventory'
  | 'estoque.history'
  | 'pedidos.cancel'
  | 'pedidos.approve'
  | 'financeiro.revenue'
  | 'financeiro.cashflow'
  | 'financeiro.payable'
  | 'financeiro.receivable'
  | 'financeiro.costs'
  | 'financeiro.margins'
  | 'financeiro.operating_result'
  | 'financeiro.dre'
  | 'financeiro.reports'
  | 'financeiro.settings'
  | 'financeiro.cash_close'
  | 'usuarios.block'
  | 'usuarios.roles'
  | 'usuarios.permissions'
  | 'whatsapp.view_conversations'
  | 'whatsapp.reply'
  | 'whatsapp.assign'
  | 'whatsapp.close'
  | 'whatsapp.manage_templates'
  | 'whatsapp.manage_campaigns'
  | 'whatsapp.configure_automations'
  | 'whatsapp.view_reports'
  | 'whatsapp.configure_integration';

export interface PermissionCatalogItem {
  key: PermissionKey;
  module: AdminModuleKey;
  label: string;
  description: string;
  actionGroup: PermissionActionKey;
  isSensitive?: boolean;
}

export interface AccessRoleProfile {
  id: string;
  slug: string;
  name: string;
  description: string;
  badgeColor: string;
  isSystemOwner?: boolean;
  isEditable: boolean;
  permissions: PermissionKey[];
  createdAt: string;
}

export interface DepartmentRecord {
  id: string;
  name: string;
  description: string;
  active: boolean;
}

export interface JobPositionRecord {
  id: string;
  title: string;
  departmentId: string;
  departmentName: string;
  active: boolean;
}

export interface UserGroupRecord {
  id: string;
  name: string;
  description: string;
  defaultRoleId: string;
  memberUserIds: string[];
  extraPermissions: PermissionKey[];
  active: boolean;
}

export type AdminUserStatus = 'active' | 'inactive' | 'blocked' | 'invited';

export interface AdminUserRecord {
  id: string;
  fullName: string;
  displayName: string;
  email: string;
  phone: string;
  avatar?: string;
  jobTitleId: string;
  jobTitleName: string;
  departmentId: string;
  departmentName: string;
  groupIds: string[];
  roleId: string;
  roleName: string;
  directPermissions: PermissionKey[];
  status: AdminUserStatus;
  lastAccessAt?: string;
  notes: string;
  createdAt: string;
}

export interface DemoSessionRecord {
  id: string;
  sessionTokenLabel: string;
  userId: string;
  userName: string;
  roleName: string;
  deviceLabel: string;
  browserLabel: string;
  startedAt: string;
  lastActivityAt: string;
  status: 'active' | 'terminated' | 'expired';
}

export interface DemoLoginAttemptRecord {
  id: string;
  email: string;
  success: boolean;
  reason: string;
  timestamp: string;
}

export interface AdminActivityRecord {
  id: string;
  userId: string;
  userName: string;
  activityType: string;
  module: AdminModuleKey | 'autenticacao';
  description: string;
  targetRecordId?: string;
  outcome: 'Sucesso' | 'Negado (Demo)' | 'Pendente Aprovação';
  timestamp: string;
}

export interface ImmutableAuditRecord {
  id: string;
  actorId: string;
  actorName: string;
  timestamp: string;
  module: AdminModuleKey;
  operationType:
    | 'PRICE_CHANGE'
    | 'STOCK_ADJUST'
    | 'PAYMENT_UPDATE'
    | 'REFUND'
    | 'EXPENSE_UPDATE'
    | 'FINANCIAL_ACCOUNT'
    | 'PERMISSION_CHANGE'
    | 'USER_STATUS'
    | 'STORE_SETTINGS';
  previousValue: string;
  newValue: string;
  reason: string;
  immutable: true;
}

export interface PasswordPolicyDemoConfig {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  passwordHistoryCount: number;
  expirationDays: number | null;
  maxFailedAttemptsBeforeLock: number;
  lockDurationMinutes: number;
}

export type SensitiveOperationType =
  | 'discount_above_limit'
  | 'price_change'
  | 'order_cancel'
  | 'payment_refund'
  | 'stock_adjustment'
  | 'record_delete'
  | 'permission_change'
  | 'financial_closing';

export interface ApprovalRuleConfig {
  operation: SensitiveOperationType;
  label: string;
  requiresApproval: boolean;
  thresholdNote: string;
}

export interface ApprovalRequestRecord {
  id: string;
  operation: SensitiveOperationType;
  operationLabel: string;
  requesterUserId: string;
  requesterName: string;
  requestedAt: string;
  amountOrScope: string;
  justification: string;
  status: 'Pendente' | 'Aprovada' | 'Rejeitada';
  decidedBy?: string;
  decidedAt?: string;
  decisionNote?: string;
}

export interface SecurityAlertRecord {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  timestamp: string;
  targetTab: SecuritySectionTab;
}

export interface DangerousPermissionAlert {
  roleId: string;
  roleName: string;
  description: string;
  severity: 'high' | 'medium';
}

export interface LaravelSecuritySyncContract {
  endpoints: Record<string, string>;
  tables: string[];
  securityGuarantees: string[];
}
