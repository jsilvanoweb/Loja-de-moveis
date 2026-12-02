import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AuditService, SECURITY_UPDATED_EVENT } from '../services/auditService';
import { PermissionService } from '../services/permissionService';
import { UserService } from '../services/userService';

export const SECURITY_QUERY_KEYS = {
  root: ['security'] as const,
  users: ['security', 'users'] as const,
  roles: ['security', 'roles'] as const,
  groups: ['security', 'groups'] as const,
  departments: ['security', 'departments'] as const,
  jobs: ['security', 'jobs'] as const,
  sessions: ['security', 'sessions'] as const,
  attempts: ['security', 'attempts'] as const,
  activities: ['security', 'activities'] as const,
  audits: ['security', 'audits'] as const,
  policy: ['security', 'policy'] as const,
  approvalRules: ['security', 'approval-rules'] as const,
  approvals: ['security', 'approvals'] as const,
  alerts: ['security', 'alerts'] as const,
};

export function useSecuritySyncListener() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: SECURITY_QUERY_KEYS.root });
      queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] });
    };
    window.addEventListener(SECURITY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SECURITY_UPDATED_EVENT, refresh);
  }, [queryClient]);
}

export function useAdminUsersQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.users,
    queryFn: async () => UserService.getUsers(),
  });
}

export function useAccessRolesQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.roles,
    queryFn: async () => PermissionService.getRoles(),
  });
}

export function useUserGroupsQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.groups,
    queryFn: async () => PermissionService.getGroups(),
  });
}

export function useDepartmentsQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.departments,
    queryFn: async () => UserService.getDepartments(),
  });
}

export function useJobPositionsQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.jobs,
    queryFn: async () => UserService.getJobPositions(),
  });
}

export function useDemoSessionsQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.sessions,
    queryFn: async () => UserService.getSessions(),
  });
}

export function useLoginAttemptsQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.attempts,
    queryFn: async () => UserService.getLoginAttempts(),
  });
}

export function useAdminActivitiesQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.activities,
    queryFn: async () => AuditService.getActivities(),
  });
}

export function useImmutableAuditsQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.audits,
    queryFn: async () => AuditService.getImmutableAudits(),
  });
}

export function usePasswordPolicyQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.policy,
    queryFn: async () => UserService.getPasswordPolicy(),
  });
}

export function useApprovalRulesQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.approvalRules,
    queryFn: async () => UserService.getApprovalRules(),
  });
}

export function useApprovalsQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.approvals,
    queryFn: async () => UserService.getApprovals(),
  });
}

export function useSecurityAlertsQuery() {
  useSecuritySyncListener();
  return useQuery({
    queryKey: SECURITY_QUERY_KEYS.alerts,
    queryFn: async () => UserService.getSecurityAlerts(),
  });
}

export function useSecurityMutationHelper() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: SECURITY_QUERY_KEYS.root });
    queryClient.invalidateQueries({ queryKey: ['admin', 'notifications'] });
  };
  return useMutation({
    mutationFn: async (fn: () => unknown | Promise<unknown>) => await fn(),
    onSuccess: invalidate,
  });
}
