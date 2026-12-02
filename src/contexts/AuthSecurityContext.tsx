import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SECURITY_UPDATED_EVENT } from '../services/auditService';
import { AuthorizationService } from '../services/authorizationService';
import {
  BackendAuthApi,
  type BackendAuthenticatedUser,
} from '../services/backendApiClient';
import { UserService } from '../services/userService';
import type {
  AdminModuleKey,
  AdminUserRecord,
  PermissionActionKey,
  PermissionKey,
} from '../types/security';

interface AuthenticationContextValue {
  currentUser: AdminUserRecord | null;
  isAuthenticated: boolean;
  authSource: 'laravel_sanctum' | 'demo_local';
  allDemoUsers: AdminUserRecord[];
  switchDemoOperator: (userId: string) => void;
  loginDemo: (email: string) => { ok: boolean; message: string };
  loginWithApi: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; message: string; backendOffline?: boolean }>;
  logoutDemo: () => void;
}

interface AuthorizationContextValue {
  effectivePermissions: Set<PermissionKey>;
  hasPermission: (key: PermissionKey) => boolean;
  canAccessModule: (module: AdminModuleKey) => boolean;
  canPerformAction: (module: AdminModuleKey, action: PermissionActionKey) => boolean;
}

const AuthenticationContext = createContext<AuthenticationContextValue | null>(null);
const AuthorizationContext = createContext<AuthorizationContextValue | null>(null);

export function AuthenticationProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const [backendUser, setBackendUser] = useState<BackendAuthenticatedUser | null>(null);

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(SECURITY_UPDATED_EVENT, bump);
    return () => window.removeEventListener(SECURITY_UPDATED_EVENT, bump);
  }, []);

  useEffect(() => {
    let mounted = true;
    BackendAuthApi.me()
      .then((user) => {
        if (mounted) setBackendUser(user);
      })
      .catch(() => {
        // Sem sessão Sanctum ativa — mantém fluxo demonstrativo local quando offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  const allDemoUsers = useMemo(() => {
    void version;
    return UserService.getUsers();
  }, [version]);

  const currentUser = useMemo(() => {
    if (backendUser) {
      return {
        id: backendUser.id,
        fullName: backendUser.fullName,
        displayName: backendUser.displayName,
        email: backendUser.email,
        phone: backendUser.phone || '',
        jobTitleId: 'api-job',
        jobTitleName: backendUser.jobTitle || 'Operador Autenticado',
        departmentId: 'api-dep',
        departmentName: backendUser.departmentName || 'Administração',
        groupIds: [],
        roleId: backendUser.isOwner ? 'role-owner' : backendUser.roles[0]?.id || 'role-api',
        roleName: backendUser.roles[0]?.name || 'OPERADOR',
        directPermissions: backendUser.permissions as PermissionKey[],
        status: (backendUser.status as AdminUserRecord['status']) || 'active',
        notes: 'Sessão real autenticada via Laravel Sanctum.',
        createdAt: new Date().toISOString().slice(0, 10),
      } satisfies AdminUserRecord;
    }
    void version;
    const activeId = UserService.getActiveDemoUserId();
    if (!activeId) return null;
    return allDemoUsers.find((u) => u.id === activeId) ?? allDemoUsers[0] ?? null;
  }, [allDemoUsers, backendUser, version]);

  const switchDemoOperator = useCallback((userId: string) => {
    setBackendUser(null);
    UserService.setActiveDemoUser(userId);
  }, []);

  const loginWithApi = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; message: string; backendOffline?: boolean }> => {
      try {
        const user = await BackendAuthApi.login(email, password);
        setBackendUser(user);
        return {
          ok: true,
          message: `Autenticado via Laravel Sanctum como ${user.displayName}.`,
        };
      } catch (err: unknown) {
        const status = (err as { response?: { status?: number; data?: { message?: string } } })
          ?.response?.status;
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message;
        if (!status || [404, 405, 502, 503, 504].includes(status)) {
          return {
            ok: false,
            backendOffline: true,
            message: 'Servidor Laravel indisponível neste momento.',
          };
        }
        return {
          ok: false,
          message: msg || 'Credenciais inválidas na API Laravel.',
        };
      }
    },
    []
  );

  const loginDemo = useCallback(
    (email: string): { ok: boolean; message: string } => {
      const clean = email.trim().toLowerCase();
      const matched = allDemoUsers.find((u) => u.email.toLowerCase() === clean);
      if (!matched) {
        UserService.recordLoginAttempt(
          clean || 'vazio',
          false,
          'Tentativa demonstrativa com e-mail não encontrado na lista de operadores.'
        );
        return {
          ok: false,
          message:
            'Operador não encontrado na base demonstrativa. Selecione um dos perfis de teste abaixo.',
        };
      }
      if (matched.status !== 'active') {
        UserService.recordLoginAttempt(
          clean,
          false,
          `Acesso bloqueado/inativo (${matched.status}) na simulação.`
        );
        return {
          ok: false,
          message: `O operador "${matched.displayName}" está com status "${matched.status}".`,
        };
      }
      UserService.setActiveDemoUser(matched.id);
      return {
        ok: true,
        message: `Sessão demonstrativa iniciada como ${matched.displayName} (${matched.roleName}).`,
      };
    },
    [allDemoUsers]
  );

  const logoutDemo = useCallback(() => {
    if (backendUser) {
      BackendAuthApi.logout().catch(() => {});
      setBackendUser(null);
    }
    UserService.setActiveDemoUser(null);
  }, [backendUser]);

  const authValue = useMemo<AuthenticationContextValue>(
    () => ({
      currentUser,
      isAuthenticated: Boolean(currentUser && currentUser.status === 'active'),
      authSource: backendUser ? 'laravel_sanctum' : 'demo_local',
      allDemoUsers,
      switchDemoOperator,
      loginDemo,
      loginWithApi,
      logoutDemo,
    }),
    [
      currentUser,
      backendUser,
      allDemoUsers,
      switchDemoOperator,
      loginDemo,
      loginWithApi,
      logoutDemo,
    ]
  );

  return (
    <AuthenticationContext.Provider value={authValue}>
      <AuthorizationProvider>{children}</AuthorizationProvider>
    </AuthenticationContext.Provider>
  );
}

export function AuthorizationProvider({ children }: { children: ReactNode }) {
  const auth = useContext(AuthenticationContext);
  const currentUser = auth?.currentUser ?? null;

  const effectivePermissions = useMemo(
    () => AuthorizationService.getEffectivePermissions(currentUser),
    [currentUser]
  );

  const hasPermission = useCallback(
    (key: PermissionKey) => AuthorizationService.hasPermission(currentUser, key),
    [currentUser]
  );

  const canAccessModule = useCallback(
    (module: AdminModuleKey) =>
      AuthorizationService.canAccessModule(currentUser, module),
    [currentUser]
  );

  const canPerformAction = useCallback(
    (module: AdminModuleKey, action: PermissionActionKey) =>
      AuthorizationService.canPerformAction(currentUser, module, action),
    [currentUser]
  );

  const value = useMemo<AuthorizationContextValue>(
    () => ({
      effectivePermissions,
      hasPermission,
      canAccessModule,
      canPerformAction,
    }),
    [effectivePermissions, hasPermission, canAccessModule, canPerformAction]
  );

  return (
    <AuthorizationContext.Provider value={value}>
      {children}
    </AuthorizationContext.Provider>
  );
}

export function useAdminAuthentication() {
  const ctx = useContext(AuthenticationContext);
  if (!ctx) {
    throw new Error('useAdminAuthentication deve ser usado dentro de AuthenticationProvider');
  }
  return ctx;
}

export function useAdminAuthorization() {
  const ctx = useContext(AuthorizationContext);
  if (!ctx) {
    throw new Error('useAdminAuthorization deve ser usado dentro de AuthorizationProvider');
  }
  return ctx;
}
