import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Lock,
  MailCheck,
  Monitor,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import {
  useAdminActivitiesQuery,
  useAdminUsersQuery,
  useDemoSessionsQuery,
  useLoginAttemptsQuery,
  useSecurityAlertsQuery,
} from '../../../hooks/useSecurity';
import type { SecuritySectionTab } from '../../../types/security';

interface UsersDashboardProps {
  onNavigateTab: (tab: SecuritySectionTab) => void;
}

export function UsersDashboard({ onNavigateTab }: UsersDashboardProps) {
  const { data: users = [] } = useAdminUsersQuery();
  const { data: sessions = [] } = useDemoSessionsQuery();
  const { data: attempts = [] } = useLoginAttemptsQuery();
  const { data: activities = [] } = useAdminActivitiesQuery();
  const { data: alerts = [] } = useSecurityAlertsQuery();

  const activeUsers = users.filter((u) => u.status === 'active').length;
  const inactiveUsers = users.filter((u) => u.status === 'inactive').length;
  const adminsCount = users.filter(
    (u) => u.roleId === 'role-owner' || u.roleId === 'role-admin'
  ).length;
  const staffCount = users.length - adminsCount;
  const blockedCount = users.filter((u) => u.status === 'blocked').length;
  const invitedCount = users.filter((u) => u.status === 'invited').length;
  const activeSessionsCount = sessions.filter((s) => s.status === 'active').length;

  // Agregação real de atividades por módulo
  const moduleCountsMap = new Map<string, number>();
  for (const act of activities) {
    moduleCountsMap.set(act.module, (moduleCountsMap.get(act.module) ?? 0) + 1);
  }
  const activityByModule = Array.from(moduleCountsMap.entries()).map(
    ([modulo, total]) => ({ modulo, total })
  );

  // Distribuição de usuários por perfil
  const roleMap = new Map<string, number>();
  for (const u of users) {
    roleMap.set(u.roleName, (roleMap.get(u.roleName) ?? 0) + 1);
  }
  const usersByRole = Array.from(roleMap.entries()).map(([perfil, usuarios]) => ({
    perfil,
    usuarios,
  }));

  const cards = [
    { label: 'Total de Usuários', value: users.length, icon: Users },
    { label: 'Usuários Ativos', value: activeUsers, icon: UserCheck },
    { label: 'Inativos / Bloqueados', value: `${inactiveUsers} / ${blockedCount}`, icon: UserX },
    { label: 'Admins / Funcionários', value: `${adminsCount} / ${staffCount}`, icon: ShieldCheck },
    { label: 'Convites Pendentes', value: invitedCount, icon: MailCheck },
    { label: 'Sessões Ativas (Demo)', value: activeSessionsCount, icon: Monitor },
    { label: 'Tentativas Login (Demo)', value: attempts.length, icon: Lock },
    { label: 'Atividades Recentes', value: activities.length, icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-bold text-stone-500">{c.label}</p>
                <p className="text-xl font-extrabold text-stone-900 mt-1">{c.value}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-900 flex items-center justify-center shrink-0">
                <Icon size={18} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Alertas de Segurança */}
      {alerts.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
          <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-600" />
            Notificações de Segurança ({alerts.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alerts.map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => onNavigateTab(al.targetTab)}
                className={`text-left p-3.5 rounded-xl border cursor-pointer ${
                  al.severity === 'critical'
                    ? 'bg-red-50 border-red-200 text-red-900'
                    : al.severity === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-sky-50 border-sky-200 text-sky-900'
                }`}
              >
                <p className="text-xs font-extrabold">{al.title}</p>
                <p className="text-[11px] opacity-85 mt-0.5">{al.description}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Gráficos Recharts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Atividades Administrativas por Módulo
          </h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityByModule}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="modulo" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" name="Eventos" fill="#103b24" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900 mb-3">
            Usuários por Perfil de Acesso
          </h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={usersByRole}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="perfil" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="usuarios" name="Usuários" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Últimos acessos e tentativas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900">
            Últimos Acessos Registrados
          </h4>
          <div className="space-y-2 text-xs">
            {users
              .filter((u) => u.lastAccessAt)
              .slice(0, 5)
              .map((u) => (
                <div
                  key={u.id}
                  className="p-2.5 rounded-xl bg-stone-50 border border-stone-100 flex justify-between"
                >
                  <span className="font-bold text-stone-900">
                    {u.displayName} ({u.roleName})
                  </span>
                  <span className="font-mono text-stone-500">
                    {u.lastAccessAt?.replace('T', ' ')}
                  </span>
                </div>
              ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3 shadow-xs">
          <h4 className="text-sm font-extrabold text-stone-900">
            Tentativas de Acesso Demonstrativas
          </h4>
          <div className="space-y-2 text-xs">
            {attempts.slice(0, 5).map((att) => (
              <div
                key={att.id}
                className="p-2.5 rounded-xl bg-stone-50 border border-stone-100 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-stone-900 truncate">{att.email}</p>
                  <p className="text-[11px] text-stone-500 truncate">{att.reason}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    att.success
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {att.success ? 'Autorizado' : 'Inválida'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
