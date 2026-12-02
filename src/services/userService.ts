import {
  INITIAL_ADMIN_USERS,
  INITIAL_APPROVAL_REQUESTS,
  INITIAL_APPROVAL_RULES,
  INITIAL_DEMO_SESSIONS,
  INITIAL_DEPARTMENTS,
  INITIAL_JOB_POSITIONS,
  INITIAL_LOGIN_ATTEMPTS,
  INITIAL_PASSWORD_POLICY,
} from '../data/securitySeed';
import type {
  AdminUserRecord,
  AdminUserStatus,
  ApprovalRequestRecord,
  ApprovalRuleConfig,
  DemoLoginAttemptRecord,
  DemoSessionRecord,
  DepartmentRecord,
  JobPositionRecord,
  PasswordPolicyDemoConfig,
  SecurityAlertRecord,
} from '../types/security';
import { AuditService, emitSecurityUpdated } from './auditService';
import { PermissionService } from './permissionService';

const KEYS = {
  users: 'meular_demo_sec_users_v1',
  departments: 'meular_demo_sec_departments_v1',
  jobs: 'meular_demo_sec_jobs_v1',
  sessions: 'meular_demo_sec_sessions_v1',
  attempts: 'meular_demo_sec_attempts_v1',
  policy: 'meular_demo_sec_password_policy_v1',
  approvalRules: 'meular_demo_sec_approval_rules_v1',
  approvals: 'meular_demo_sec_approvals_v1',
  activeDemoUserId: 'meular_demo_active_operator_id_v1',
};

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const cloned = structuredClone(fallback);
      localStorage.setItem(key, JSON.stringify(cloned));
      return cloned;
    }
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(fallback);
  }
}

function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // noop
  }
  emitSecurityUpdated();
}

export const UserService = {
  // === USUÁRIO OPERADOR DEMONSTRATIVO ATIVO ===
  getActiveDemoUserId(): string | null {
    try {
      const saved = localStorage.getItem(KEYS.activeDemoUserId);
      if (saved === 'LOGGED_OUT') return null;
      return saved || 'usr-owner';
    } catch {
      return 'usr-owner';
    }
  },

  setActiveDemoUser(userId: string | null): void {
    try {
      localStorage.setItem(
        KEYS.activeDemoUserId,
        userId === null ? 'LOGGED_OUT' : userId
      );
    } catch {
      // noop
    }
    if (userId) {
      const user = this.getUsers().find((u) => u.id === userId);
      if (user) {
        this.recordLoginAttempt(
          user.email,
          true,
          `Sessão demonstrativa alternada para ${user.displayName} (${user.roleName})`
        );
      }
    }
    emitSecurityUpdated();
  },

  // === USUÁRIOS ADMINISTRATIVOS ===
  getUsers(): AdminUserRecord[] {
    return readStore<AdminUserRecord[]>(KEYS.users, INITIAL_ADMIN_USERS);
  },

  upsertUser(
    input: Omit<AdminUserRecord, 'id' | 'createdAt'> & { id?: string },
    actorName = 'Ana Paula Silva (Demo)'
  ): AdminUserRecord {
    const list = this.getUsers();
    const cleanEmail = input.email.trim().toLowerCase();
    if (!cleanEmail) throw new Error('Informe um e-mail válido.');

    const duplicate = list.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.id !== input.id
    );
    if (duplicate) {
      throw new Error(`Já existe um usuário cadastrado com o e-mail "${cleanEmail}".`);
    }

    const existing = input.id ? list.find((u) => u.id === input.id) : undefined;

    // Proteção: não deixar o sistema sem nenhum Proprietário ativo
    if (existing?.roleId === 'role-owner') {
      const otherActiveOwner = list.some(
        (u) =>
          u.id !== existing.id &&
          u.roleId === 'role-owner' &&
          u.status === 'active'
      );
      if (
        !otherActiveOwner &&
        (input.roleId !== 'role-owner' || input.status !== 'active')
      ) {
        throw new Error(
          'Deve existir pelo menos um usuário PROPRIETÁRIO ativo com acesso completo.'
        );
      }
    }

    const role = PermissionService.getRoleById(input.roleId);
    const record: AdminUserRecord = {
      ...input,
      id: existing?.id ?? `usr-${Date.now()}`,
      email: cleanEmail,
      roleName: role?.name ?? input.roleName,
      createdAt: existing?.createdAt ?? new Date().toISOString().slice(0, 10),
    };

    const next = existing
      ? list.map((u) => (u.id === record.id ? record : u))
      : [record, ...list];
    writeStore(KEYS.users, next);

    AuditService.logActivity({
      userId: existing?.id ?? record.id,
      userName: actorName,
      activityType: existing ? 'Edição de Usuário' : 'Cadastro de Usuário',
      module: 'usuarios',
      description: `${record.fullName} (${record.roleName}) — ${record.email}`,
      targetRecordId: record.id,
      outcome: 'Sucesso',
    });

    if (existing && existing.roleId !== record.roleId) {
      AuditService.appendImmutableAudit({
        actorId: 'usr-owner',
        actorName,
        module: 'usuarios',
        operationType: 'PERMISSION_CHANGE',
        previousValue: `Perfil ${existing.roleName}`,
        newValue: `Perfil ${record.roleName} (${record.fullName})`,
        reason: 'Alteração de perfil de acesso do usuário.',
      });
    }

    return record;
  },

  setUserStatus(
    userId: string,
    status: AdminUserStatus,
    actorName = 'Ana Paula Silva (Demo)'
  ): AdminUserRecord {
    const list = this.getUsers();
    const target = list.find((u) => u.id === userId);
    if (!target) throw new Error('Usuário não encontrado.');

    if (target.roleId === 'role-owner' && status !== 'active') {
      const hasOtherOwner = list.some(
        (u) => u.id !== target.id && u.roleId === 'role-owner' && u.status === 'active'
      );
      if (!hasOtherOwner) {
        throw new Error(
          'Não é possível desativar ou bloquear o único usuário PROPRIETÁRIO ativo.'
        );
      }
    }

    const updated = { ...target, status };
    writeStore(
      KEYS.users,
      list.map((u) => (u.id === userId ? updated : u))
    );

    AuditService.appendImmutableAudit({
      actorId: 'usr-owner',
      actorName,
      module: 'usuarios',
      operationType: 'USER_STATUS',
      previousValue: `${target.fullName}: ${target.status}`,
      newValue: `${target.fullName}: ${status}`,
      reason: 'Alteração administrativa de status do operador.',
    });
    return updated;
  },

  // === DEPARTAMENTOS E CARGOS ===
  getDepartments(): DepartmentRecord[] {
    return readStore<DepartmentRecord[]>(KEYS.departments, INITIAL_DEPARTMENTS);
  },

  saveDepartment(dep: DepartmentRecord): DepartmentRecord {
    const list = this.getDepartments();
    const exists = list.some((d) => d.id === dep.id);
    const next = exists ? list.map((d) => (d.id === dep.id ? dep : d)) : [...list, dep];
    writeStore(KEYS.departments, next);
    return dep;
  },

  getJobPositions(): JobPositionRecord[] {
    return readStore<JobPositionRecord[]>(KEYS.jobs, INITIAL_JOB_POSITIONS);
  },

  saveJobPosition(job: JobPositionRecord): JobPositionRecord {
    const list = this.getJobPositions();
    const exists = list.some((j) => j.id === job.id);
    const next = exists ? list.map((j) => (j.id === job.id ? job : j)) : [...list, job];
    writeStore(KEYS.jobs, next);
    return job;
  },

  // === SESSÕES DEMONSTRATIVAS & TENTATIVAS DE LOGIN ===
  getSessions(): DemoSessionRecord[] {
    return readStore<DemoSessionRecord[]>(KEYS.sessions, INITIAL_DEMO_SESSIONS);
  },

  terminateSession(sessionId: string, actorName = 'Ana Paula Silva (Demo)'): void {
    const list = this.getSessions();
    const target = list.find((s) => s.id === sessionId);
    writeStore(
      KEYS.sessions,
      list.map((s) =>
        s.id === sessionId ? { ...s, status: 'terminated' as const } : s
      )
    );
    if (target) {
      AuditService.logActivity({
        userId: target.userId,
        userName: actorName,
        activityType: 'Encerramento de Sessão',
        module: 'usuarios',
        description: `Sessão demonstrativa ${target.sessionTokenLabel} encerrada.`,
        targetRecordId: sessionId,
        outcome: 'Sucesso',
      });
    }
  },

  terminateAllUserSessions(
    userId: string,
    actorName = 'Ana Paula Silva (Demo)'
  ): void {
    const list = this.getSessions();
    writeStore(
      KEYS.sessions,
      list.map((s) =>
        s.userId === userId ? { ...s, status: 'terminated' as const } : s
      )
    );
    AuditService.logActivity({
      userId,
      userName: actorName,
      activityType: 'Encerramento em Lote',
      module: 'usuarios',
      description: `Todas as sessões demonstrativas do usuário ${userId} foram encerradas.`,
      outcome: 'Sucesso',
    });
  },

  getLoginAttempts(): DemoLoginAttemptRecord[] {
    return readStore<DemoLoginAttemptRecord[]>(
      KEYS.attempts,
      INITIAL_LOGIN_ATTEMPTS
    );
  },

  recordLoginAttempt(
    email: string,
    success: boolean,
    reason: string
  ): DemoLoginAttemptRecord {
    const list = this.getLoginAttempts();
    const rec: DemoLoginAttemptRecord = {
      id: `att-${Date.now()}`,
      email,
      success,
      reason,
      timestamp: new Date().toISOString().slice(0, 19),
    };
    writeStore(KEYS.attempts, [rec, ...list].slice(0, 50));
    AuditService.logActivity({
      userId: 'demo-auth',
      userName: email,
      activityType: success ? 'Login (Demo)' : 'Tentativa de Login Inválida (Demo)',
      module: 'autenticacao',
      description: reason,
      outcome: success ? 'Sucesso' : 'Negado (Demo)',
    });
    return rec;
  },

  // === POLÍTICA DE SENHAS (APENAS CONFIG DEMONSTRATIVA) ===
  getPasswordPolicy(): PasswordPolicyDemoConfig {
    return readStore<PasswordPolicyDemoConfig>(
      KEYS.policy,
      INITIAL_PASSWORD_POLICY
    );
  },

  savePasswordPolicy(policy: PasswordPolicyDemoConfig): PasswordPolicyDemoConfig {
    writeStore(KEYS.policy, policy);
    return policy;
  },

  // === APROVAÇÕES ADMINISTRATIVAS ===
  getApprovalRules(): ApprovalRuleConfig[] {
    return readStore<ApprovalRuleConfig[]>(
      KEYS.approvalRules,
      INITIAL_APPROVAL_RULES
    );
  },

  saveApprovalRules(rules: ApprovalRuleConfig[]): ApprovalRuleConfig[] {
    writeStore(KEYS.approvalRules, rules);
    return rules;
  },

  getApprovals(): ApprovalRequestRecord[] {
    return readStore<ApprovalRequestRecord[]>(
      KEYS.approvals,
      INITIAL_APPROVAL_REQUESTS
    );
  },

  decideApproval(
    requestId: string,
    decision: 'Aprovada' | 'Rejeitada',
    note: string,
    actorName = 'Ana Paula Silva (Demo)'
  ): ApprovalRequestRecord {
    const list = this.getApprovals();
    const target = list.find((a) => a.id === requestId);
    if (!target) throw new Error('Solicitação de aprovação não encontrada.');

    const updated: ApprovalRequestRecord = {
      ...target,
      status: decision,
      decidedBy: actorName,
      decidedAt: new Date().toISOString().slice(0, 19),
      decisionNote: note,
    };
    writeStore(
      KEYS.approvals,
      list.map((a) => (a.id === requestId ? updated : a))
    );
    AuditService.logActivity({
      userId: 'usr-owner',
      userName: actorName,
      activityType: `Solicitação ${decision}`,
      module: 'usuarios',
      description: `${target.operationLabel} — ${note || 'Sem observação'}`,
      targetRecordId: target.id,
      outcome: 'Sucesso',
    });
    return updated;
  },

  // === NOTIFICAÇÕES DE SEGURANÇA ===
  getSecurityAlerts(): SecurityAlertRecord[] {
    const alerts: SecurityAlertRecord[] = [];
    const users = this.getUsers();
    const attempts = this.getLoginAttempts();
    const approvals = this.getApprovals();
    const dangerous = PermissionService.detectDangerousCombinations();

    const blockedCount = users.filter((u) => u.status === 'blocked').length;
    if (blockedCount > 0) {
      alerts.push({
        id: 'sec-al-blocked',
        severity: 'warning',
        title: `${blockedCount} usuário(s) bloqueado(s)`,
        description: 'Verifique a situação de acesso na gestão de usuários.',
        timestamp: 'Recente',
        targetTab: 'users',
      });
    }

    const pendingApprovals = approvals.filter((a) => a.status === 'Pendente');
    if (pendingApprovals.length > 0) {
      alerts.push({
        id: 'sec-al-approvals',
        severity: 'critical',
        title: `${pendingApprovals.length} operação(ões) sensível(is) aguardando aprovação`,
        description: pendingApprovals[0].operationLabel,
        timestamp: 'Pendente',
        targetTab: 'security-settings',
      });
    }

    const failedAttempts = attempts.filter((a) => !a.success);
    if (failedAttempts.length > 0) {
      alerts.push({
        id: 'sec-al-failed-login',
        severity: 'warning',
        title: `${failedAttempts.length} tentativa(s) de login inválida(s) (Demo)`,
        description: `Última: ${failedAttempts[0].email}`,
        timestamp: failedAttempts[0].timestamp.slice(11, 16),
        targetTab: 'sessions',
      });
    }

    if (dangerous.length > 0) {
      alerts.push({
        id: 'sec-al-danger-perm',
        severity: 'info',
        title: `${dangerous.length} alerta(s) na matriz de permissões`,
        description: dangerous[0].description,
        timestamp: 'Matriz RBAC',
        targetTab: 'permissions',
      });
    }

    return alerts;
  },
};
