import {
  INITIAL_ADMIN_ACTIVITIES,
  INITIAL_IMMUTABLE_AUDIT_LOGS,
} from '../data/securitySeed';
import type {
  AdminActivityRecord,
  ImmutableAuditRecord,
} from '../types/security';

const ACTIVITIES_KEY = 'meular_demo_sec_activities_v1';
const AUDIT_KEY = 'meular_demo_sec_immutable_audit_v1';

export const SECURITY_UPDATED_EVENT = 'meular:security-updated';

export function emitSecurityUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SECURITY_UPDATED_EVENT));
  }
}

function readList<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const cloned = structuredClone(fallback);
      localStorage.setItem(key, JSON.stringify(cloned));
      return cloned;
    }
    return JSON.parse(raw) as T[];
  } catch {
    return structuredClone(fallback);
  }
}

function writeList<T>(key: string, list: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // noop
  }
  emitSecurityUpdated();
}

export const AuditService = {
  getActivities(): AdminActivityRecord[] {
    return readList<AdminActivityRecord>(
      ACTIVITIES_KEY,
      INITIAL_ADMIN_ACTIVITIES
    ).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },

  logActivity(
    entry: Omit<AdminActivityRecord, 'id' | 'timestamp'>
  ): AdminActivityRecord {
    const list = this.getActivities();
    const record: AdminActivityRecord = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString().slice(0, 19),
      ...entry,
    };
    writeList(ACTIVITIES_KEY, [record, ...list].slice(0, 300));
    return record;
  },

  /**
   * Trilha de auditoria somente leitura: não existe operação de exclusão pela interface.
   */
  getImmutableAudits(): ImmutableAuditRecord[] {
    return readList<ImmutableAuditRecord>(
      AUDIT_KEY,
      INITIAL_IMMUTABLE_AUDIT_LOGS
    ).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },

  appendImmutableAudit(
    entry: Omit<ImmutableAuditRecord, 'id' | 'timestamp' | 'immutable'>
  ): ImmutableAuditRecord {
    const list = this.getImmutableAudits();
    const record: ImmutableAuditRecord = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString().slice(0, 19),
      immutable: true,
      ...entry,
    };
    writeList(AUDIT_KEY, [record, ...list].slice(0, 300));
    return record;
  },
};
