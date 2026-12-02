import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Database,
  KeyRound,
  Lock,
  Save,
  Server,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { LARAVEL_SECURITY_CONTRACT } from '../../../data/securitySeed';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  useApprovalRulesQuery,
  useApprovalsQuery,
  usePasswordPolicyQuery,
  useSecurityAlertsQuery,
  useSecurityMutationHelper,
} from '../../../hooks/useSecurity';
import { UserService } from '../../../services/userService';
import type {
  ApprovalRuleConfig,
  PasswordPolicyDemoConfig,
} from '../../../types/security';

export function SecuritySettingsApprovals() {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useSecurityMutationHelper();

  const { data: policyData } = usePasswordPolicyQuery();
  const { data: rulesData = [] } = useApprovalRulesQuery();
  const { data: approvals = [] } = useApprovalsQuery();
  const { data: securityAlerts = [] } = useSecurityAlertsQuery();

  const [policyForm, setPolicyForm] = useState<PasswordPolicyDemoConfig | null>(null);
  const [rulesForm, setRulesForm] = useState<ApprovalRuleConfig[]>([]);
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (policyData) setPolicyForm(policyData);
  }, [policyData]);

  useEffect(() => {
    if (rulesData.length > 0) setRulesForm(rulesData);
  }, [rulesData]);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const handleSavePolicy = () => {
    if (!policyForm) return;
    mut.mutate(() => UserService.savePasswordPolicy(policyForm), {
      onSuccess: () => {
        showToast('Política demonstrativa de senhas atualizada.', 'success');
      },
    });
  };

  const handleToggleRule = (operation: ApprovalRuleConfig['operation']) => {
    setRulesForm((prev) =>
      prev.map((r) =>
        r.operation === operation ? { ...r, requiresApproval: !r.requiresApproval } : r
      )
    );
  };

  const handleUpdateRuleNote = (
    operation: ApprovalRuleConfig['operation'],
    thresholdNote: string
  ) => {
    setRulesForm((prev) =>
      prev.map((r) => (r.operation === operation ? { ...r, thresholdNote } : r))
    );
  };

  const handleSaveRules = () => {
    mut.mutate(() => UserService.saveApprovalRules(rulesForm), {
      onSuccess: () => {
        showToast('Regras de aprovação administrativa salvas.', 'success');
      },
    });
  };

  const handleDecideApproval = (
    requestId: string,
    decision: 'Aprovada' | 'Rejeitada'
  ) => {
    const note = decisionNotes[requestId] ?? '';
    mut.mutate(
      () => UserService.decideApproval(requestId, decision, note, actorName),
      {
        onSuccess: () => {
          showToast(
            `Solicitação ${decision === 'Aprovada' ? 'aprovada' : 'rejeitada'} por ${actorName}.`,
            decision === 'Aprovada' ? 'success' : 'info'
          );
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Aviso explícito sobre segurança real no backend */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-3">
        <ShieldCheck size={18} className="text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">
            Arquitetura de Segurança: Validação Real no Servidor Laravel API + MySQL 8.4
          </p>
          <p>
            Nenhuma senha, hash ou chave privada é armazenada no frontend ou em{' '}
            <code>localStorage</code>. As regras configuradas abaixo representam os parâmetros
            administrativos que serão persistidos e impostos via{' '}
            <strong>Laravel Sanctum, RateLimiter, bcrypt/Argon2id e Policies</strong> na camada
            backend.
          </p>
        </div>
      </div>

      {/* Notificações de Segurança Ativas */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BellRing size={17} className="text-brand-800" />
            <h3 className="text-sm font-bold text-stone-900">
              Notificações e Alertas de Segurança ({securityAlerts.length})
            </h3>
          </div>
        </div>
        {securityAlerts.length === 0 ? (
          <p className="text-xs text-stone-500">Nenhum alerta crítico pendente no momento.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {securityAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                  alert.severity === 'critical'
                    ? 'border-rose-200 bg-rose-50/70 text-rose-950'
                    : alert.severity === 'warning'
                      ? 'border-amber-200 bg-amber-50/70 text-amber-950'
                      : 'border-stone-200 bg-stone-50 text-stone-800'
                }`}
              >
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{alert.title}</p>
                  <p className="text-[11px] opacity-85 mt-0.5">{alert.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Política de Senhas */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <KeyRound size={17} className="text-brand-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Política de Senhas (Parâmetros)
                </h3>
                <p className="text-[11px] text-stone-500">
                  Exigências aplicadas no cadastro/troca de senha no Laravel API.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSavePolicy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 transition-colors cursor-pointer"
            >
              <Save size={13} /> Salvar Política
            </button>
          </div>

          {policyForm && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-stone-700">Tamanho mínimo</span>
                  <input
                    type="number"
                    min={6}
                    max={32}
                    value={policyForm.minLength}
                    onChange={(e) =>
                      setPolicyForm({
                        ...policyForm,
                        minLength: Number(e.target.value) || 8,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-stone-700">Expiração (dias)</span>
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={policyForm.expirationDays ?? 0}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPolicyForm({
                        ...policyForm,
                        expirationDays: val > 0 ? val : null,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-stone-700">
                    Tentativas antes do bloqueio
                  </span>
                  <input
                    type="number"
                    min={3}
                    max={15}
                    value={policyForm.maxFailedAttemptsBeforeLock}
                    onChange={(e) =>
                      setPolicyForm({
                        ...policyForm,
                        maxFailedAttemptsBeforeLock: Number(e.target.value) || 5,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-stone-700">
                    Tempo de bloqueio (min)
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={1440}
                    value={policyForm.lockDurationMinutes}
                    onChange={(e) =>
                      setPolicyForm({
                        ...policyForm,
                        lockDurationMinutes: Number(e.target.value) || 15,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                {[
                  ['requireUppercase', 'Exigir letras maiúsculas'],
                  ['requireLowercase', 'Exigir letras minúsculas'],
                  ['requireNumbers', 'Exigir números'],
                  ['requireSpecialChars', 'Exigir caracteres especiais'],
                ].map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-100 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(
                        policyForm[field as keyof PasswordPolicyDemoConfig]
                      )}
                      onChange={(e) =>
                        setPolicyForm({
                          ...policyForm,
                          [field]: e.target.checked,
                        })
                      }
                      className="rounded border-stone-300 text-brand-900"
                    />
                    <span className="text-stone-800 font-medium">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Regras de Aprovação Sensível */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Lock size={17} className="text-brand-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Aprovações de Operações Sensíveis
                </h3>
                <p className="text-[11px] text-stone-500">
                  Exija validação do Proprietário ou Administrador antes de efetivar ações críticas.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveRules}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 transition-colors cursor-pointer"
            >
              <Save size={13} /> Salvar Regras
            </button>
          </div>

          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {rulesForm.map((rule) => (
              <div
                key={rule.operation}
                className="p-3 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-stone-900">{rule.label}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleRule(rule.operation)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                      rule.requiresApproval
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {rule.requiresApproval ? 'Exige Aprovação' : 'Execução Direta'}
                  </button>
                </div>
                <input
                  type="text"
                  value={rule.thresholdNote}
                  onChange={(e) => handleUpdateRuleNote(rule.operation, e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px] text-stone-700"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fila de Aprovações Pendentes / Histórico */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Fila de Aprovações Administrativas ({approvals.length})
            </h3>
            <p className="text-xs text-stone-500">
              Solicitações registradas por operadores para liberação de descontos, estornos e ajustes.
            </p>
          </div>
        </div>

        <div className="divide-y divide-stone-100">
          {approvals.map((req) => (
            <div
              key={req.id}
              className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      req.status === 'Pendente'
                        ? 'bg-amber-100 text-amber-800'
                        : req.status === 'Aprovada'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {req.status}
                  </span>
                  <span className="font-bold text-stone-900">{req.operationLabel}</span>
                  <span className="text-brand-800 font-semibold">{req.amountOrScope}</span>
                </div>
                <p className="text-stone-600">
                  Solicitante: <strong>{req.requesterName}</strong> • Em{' '}
                  {req.requestedAt.replace('T', ' ').slice(0, 16)}
                </p>
                <p className="text-stone-700">Justificativa: {req.justification}</p>
                {req.decidedBy && (
                  <p className="text-[11px] text-stone-500">
                    Decidido por <strong>{req.decidedBy}</strong> ({req.decisionNote || 'Sem nota'})
                  </p>
                )}
              </div>

              {req.status === 'Pendente' && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={decisionNotes[req.id] ?? ''}
                    onChange={(e) =>
                      setDecisionNotes((prev) => ({
                        ...prev,
                        [req.id]: e.target.value,
                      }))
                    }
                    placeholder="Parecer opcional..."
                    className="px-3 py-1.5 rounded-xl border border-stone-200 text-xs w-48"
                  />
                  <button
                    type="button"
                    onClick={() => handleDecideApproval(req.id, 'Aprovada')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-semibold hover:bg-emerald-800 cursor-pointer"
                  >
                    <CheckCircle2 size={13} /> Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecideApproval(req.id, 'Rejeitada')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer"
                  >
                    <XCircle size={13} /> Rejeitar
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Contrato Laravel API + MySQL 8.4 */}
      <div className="bg-brand-950 text-white rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Server size={18} className="text-gold-400" />
          <div>
            <h3 className="text-sm font-bold">
              Preparação para Laravel API + Sanctum + MySQL 8.4
            </h3>
            <p className="text-xs text-emerald-100/75">
              Contrato estrutural documentado para a fase backend de autenticação e RBAC.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="bg-white/5 rounded-xl p-4 space-y-2 border border-white/10">
            <p className="font-bold text-gold-400">Endpoints REST Previstos</p>
            <ul className="space-y-1.5 font-mono text-[11px] text-emerald-100/85">
              {Object.entries(LARAVEL_SECURITY_CONTRACT.endpoints).map(([k, endpoint]) => (
                <li key={k} className="truncate" title={endpoint}>
                  {endpoint}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white/5 rounded-xl p-4 space-y-2 border border-white/10">
            <p className="font-bold text-gold-400 flex items-center gap-1.5">
              <Database size={13} /> Tabelas MySQL 8.4
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LARAVEL_SECURITY_CONTRACT.tables.map((tbl) => (
                <span
                  key={tbl}
                  className="px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-mono text-emerald-50"
                >
                  {tbl}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-4 space-y-2 border border-white/10">
            <p className="font-bold text-gold-400">Garantias Server-Side</p>
            <ul className="space-y-1.5 text-[11px] text-emerald-100/85 list-disc pl-4">
              {LARAVEL_SECURITY_CONTRACT.securityGuarantees.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
