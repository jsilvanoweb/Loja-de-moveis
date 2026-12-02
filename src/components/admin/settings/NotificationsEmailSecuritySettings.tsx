import { useEffect, useState } from 'react';
import {
  Bell,
  Eye,
  Mail,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  useAdminUsersQuery,
  useApprovalRulesQuery,
  usePasswordPolicyQuery,
  useSecurityAlertsQuery,
  useSecurityMutationHelper,
} from '../../../hooks/useSecurity';
import {
  usePlatformSettingsQuery,
  useSettingsMutationHelper,
} from '../../../hooks/useSettings';
import { ConfigurationService } from '../../../services/configurationService';
import { UserService } from '../../../services/userService';
import type {
  ApprovalRuleConfig,
  PasswordPolicyDemoConfig,
} from '../../../types/security';
import type {
  EmailTemplateKey,
  EmailTransactionalSettings,
  NotificationEventKey,
  NotificationRuleConfig,
  SecurityExtendedConfig,
} from '../../../types/settings';

interface NotificationsEmailSecuritySettingsProps {
  mode: 'notifications' | 'email' | 'security';
}

export function NotificationsEmailSecuritySettings({
  mode,
}: NotificationsEmailSecuritySettingsProps) {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const settingsMut = useSettingsMutationHelper();
  const secMut = useSecurityMutationHelper();

  const { data: settings } = usePlatformSettingsQuery();
  const { data: users = [] } = useAdminUsersQuery();
  const { data: passwordPolicy } = usePasswordPolicyQuery();
  const { data: approvalRules = [] } = useApprovalRulesQuery();
  const { data: securityAlerts = [] } = useSecurityAlertsQuery();

  const [notifForm, setNotifForm] = useState<NotificationRuleConfig[]>([]);
  const [emailForm, setEmailForm] = useState<EmailTransactionalSettings | null>(null);
  const [selectedTplKey, setSelectedTplKey] =
    useState<EmailTemplateKey>('order_confirmation');
  const [policyForm, setPolicyForm] = useState<PasswordPolicyDemoConfig | null>(null);
  const [rulesForm, setRulesForm] = useState<ApprovalRuleConfig[]>([]);
  const [secExtForm, setSecExtForm] = useState<SecurityExtendedConfig | null>(null);

  useEffect(() => {
    if (settings) {
      setNotifForm(settings.notifications);
      setEmailForm(settings.email);
      setSecExtForm(settings.securityExtended);
    }
  }, [settings]);

  useEffect(() => {
    if (passwordPolicy) setPolicyForm(passwordPolicy);
  }, [passwordPolicy]);

  useEffect(() => {
    if (approvalRules.length > 0) setRulesForm(approvalRules);
  }, [approvalRules]);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const handleSaveNotifications = () => {
    settingsMut.mutate(
      () =>
        ConfigurationService.updateSection(
          'notifications',
          notifForm,
          actorName,
          'Regras e destinatários de notificações atualizados.'
        ),
      {
        onSuccess: () => {
          showToast(
            'Preferências de notificações salvas (sem disparos externos nesta etapa).',
            'success'
          );
        },
      }
    );
  };

  const handleToggleRecipient = (event: NotificationEventKey, userId: string) => {
    setNotifForm((prev) =>
      prev.map((rule) => {
        if (rule.event !== event) return rule;
        const exists = rule.recipientUserIds.includes(userId);
        return {
          ...rule,
          recipientUserIds: exists
            ? rule.recipientUserIds.filter((id) => id !== userId)
            : [...rule.recipientUserIds, userId],
        };
      })
    );
  };

  const handleSaveEmail = () => {
    if (!emailForm) return;
    settingsMut.mutate(
      () =>
        ConfigurationService.updateSection(
          'email',
          emailForm,
          actorName,
          'Configurações e modelos de e-mail transacional atualizados.'
        ),
      {
        onSuccess: () => {
          showToast('Modelos e remetente de e-mail salvos com segurança.', 'success');
        },
      }
    );
  };

  const handleSaveSecurity = () => {
    if (!policyForm || !secExtForm) return;
    secMut.mutate(() => {
      UserService.savePasswordPolicy(policyForm);
      UserService.saveApprovalRules(rulesForm);
    });
    settingsMut.mutate(
      () =>
        ConfigurationService.updateSection(
          'securityExtended',
          secExtForm,
          actorName,
          'Políticas de segurança integradas atualizadas.',
          true
        ),
      {
        onSuccess: () => {
          showToast(
            'Parâmetros demonstrativos de segurança salvos (validação real ocorrerá no Laravel API).',
            'success'
          );
        },
      }
    );
  };

  if (mode === 'notifications') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950">
          <strong>Sem Disparos Externos no Frontend:</strong> Selecione abaixo quais eventos
          geram alertas no painel e prepare os canais futuros (E-mail, WhatsApp, Webhook externo)
          para processamento em fila pelo Laravel Queue.
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell size={17} className="text-brand-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Eventos, Canais Futuros e Destinatários ({notifForm.length})
                </h3>
                <p className="text-[11px] text-stone-500">
                  Escolha operadores ativos que receberão cada evento administrativo.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveNotifications}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Notificações
            </button>
          </div>

          <div className="divide-y divide-stone-100">
            {notifForm.map((rule) => (
              <div key={rule.event} className="p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) =>
                        setNotifForm((prev) =>
                          prev.map((r) =>
                            r.event === rule.event ? { ...r, enabled: e.target.checked } : r
                          )
                        )
                      }
                      className="rounded border-stone-300 text-brand-900"
                    />
                    <div>
                      <span className="font-bold text-stone-900">{rule.label}</span>
                      <span className="ml-2 px-2 py-0.5 rounded-md bg-stone-100 text-[10px] font-semibold text-stone-600">
                        {rule.category}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        ['adminPanel', 'Painel Admin'],
                        ['email', 'E-mail (futuro)'],
                        ['whatsapp', 'WhatsApp (futuro)'],
                        ['externalWebhook', 'Webhook externo'],
                      ] as const
                    ).map(([ch, chLabel]) => (
                      <label
                        key={ch}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-50 border border-stone-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={rule.channels[ch]}
                          onChange={(e) =>
                            setNotifForm((prev) =>
                              prev.map((r) =>
                                r.event === rule.event
                                  ? {
                                      ...r,
                                      channels: {
                                        ...r.channels,
                                        [ch]: e.target.checked,
                                      },
                                    }
                                  : r
                              )
                            )
                          }
                          className="rounded border-stone-300 text-brand-900"
                        />
                        <span className="text-[11px]">{chLabel}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pl-6">
                  <span className="text-[11px] text-stone-500 mr-1">Destinatários:</span>
                  {users.map((u) => {
                    const checked = rule.recipientUserIds.includes(u.id);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleToggleRecipient(rule.event, u.id)}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                          checked
                            ? 'bg-brand-900 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {u.displayName}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'email') {
    if (!emailForm) return null;
    const activeTemplate =
      emailForm.templates.find((t) => t.key === selectedTplKey) ??
      emailForm.templates[0];

    const previewBody = activeTemplate.bodyText
      .replaceAll('{{nome_loja}}', settings?.business.storeName || 'Sua Loja')
      .replaceAll('{{nome_cliente}}', 'Maria Oliveira (Demo)')
      .replaceAll('{{numero_pedido}}', `${settings?.orders.numberPrefix || 'ML'}-1024`)
      .replaceAll('{{valor_total}}', 'R$ 2.890,00')
      .replaceAll('{{forma_pagamento}}', 'Pix (5% desconto)');

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950">
          <strong>Segurança SMTP:</strong> Nenhuma senha ou credencial SMTP real é solicitada ou
          armazenada nesta interface. Defina remetente, identidade visual e modelos — as
          credenciais secretas ficarão protegidas no arquivo <code>.env</code> / Vault do Laravel.
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Mail size={17} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                Remetente, Identidade Visual e Parâmetros SMTP Futuros
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSaveEmail}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Config. de E-mail
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Nome do remetente</span>
              <input
                type="text"
                value={emailForm.senderName}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, senderName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">E-mail remetente</span>
              <input
                type="email"
                value={emailForm.senderEmail}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, senderEmail: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">E-mail de resposta (Reply-To)</span>
              <input
                type="email"
                value={emailForm.replyToEmail}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, replyToEmail: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Cor principal dos e-mails</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={emailForm.primaryColor}
                  onChange={(e) =>
                    setEmailForm({ ...emailForm, primaryColor: e.target.value })
                  }
                  className="h-9 w-12 rounded-lg border border-stone-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={emailForm.primaryColor}
                  onChange={(e) =>
                    setEmailForm({ ...emailForm, primaryColor: e.target.value })
                  }
                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200 font-mono"
                />
              </div>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Servidor SMTP (Referência)</span>
              <input
                type="text"
                value={emailForm.smtpHostHint}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, smtpHostHint: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Porta / Criptografia</span>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={emailForm.smtpPortHint}
                  onChange={(e) =>
                    setEmailForm({
                      ...emailForm,
                      smtpPortHint: Number(e.target.value) || 587,
                    })
                  }
                  className="w-24 px-3 py-2 rounded-xl border border-stone-200"
                />
                <select
                  value={emailForm.smtpEncryptionHint}
                  onChange={(e) =>
                    setEmailForm({
                      ...emailForm,
                      smtpEncryptionHint: e.target.value as EmailTransactionalSettings['smtpEncryptionHint'],
                    })
                  }
                  className="flex-1 px-2 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="STARTTLS">STARTTLS</option>
                  <option value="TLS">TLS</option>
                  <option value="SSL">SSL</option>
                </select>
              </div>
            </label>

            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-stone-700">Assinatura / Rodapé</span>
              <input
                type="text"
                value={emailForm.signature}
                onChange={(e) =>
                  setEmailForm({ ...emailForm, signature: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>
          </div>
        </div>

        {/* Editor e Pré-visualização de Modelos */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">
              Modelos Transacionais (8 Modelos)
            </h4>
            <div className="space-y-1.5">
              {emailForm.templates.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => setSelectedTplKey(tpl.key)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between transition-colors cursor-pointer ${
                    selectedTplKey === tpl.key
                      ? 'bg-brand-900 text-white font-semibold'
                      : 'bg-stone-50 hover:bg-stone-100 text-stone-800'
                  }`}
                >
                  <span>{tpl.title}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      tpl.active
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-stone-300 text-stone-700'
                    }`}
                  >
                    {tpl.active ? 'Ativo' : 'Pausado'}
                  </span>
                </button>
              ))}
            </div>

            {activeTemplate && (
              <div className="pt-3 border-t border-stone-100 space-y-3 text-xs">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-stone-800">
                  <input
                    type="checkbox"
                    checked={activeTemplate.active}
                    onChange={(e) =>
                      setEmailForm({
                        ...emailForm,
                        templates: emailForm.templates.map((t) =>
                          t.key === activeTemplate.key
                            ? { ...t, active: e.target.checked }
                            : t
                        ),
                      })
                    }
                    className="rounded border-stone-300 text-brand-900"
                  />
                  Habilitar este modelo
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-stone-700">Assunto do e-mail</span>
                  <input
                    type="text"
                    value={activeTemplate.subject}
                    onChange={(e) =>
                      setEmailForm({
                        ...emailForm,
                        templates: emailForm.templates.map((t) =>
                          t.key === activeTemplate.key
                            ? { ...t, subject: e.target.value }
                            : t
                        ),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-stone-700">Corpo da mensagem</span>
                  <textarea
                    rows={4}
                    value={activeTemplate.bodyText}
                    onChange={(e) =>
                      setEmailForm({
                        ...emailForm,
                        templates: emailForm.templates.map((t) =>
                          t.key === activeTemplate.key
                            ? { ...t, bodyText: e.target.value }
                            : t
                        ),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200"
                  />
                </label>
              </div>
            )}
          </div>

          <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
              <Eye size={15} className="text-brand-800" />
              Pré-visualização Visual do E-mail Transacional
            </div>

            <div className="rounded-2xl border border-stone-200 overflow-hidden bg-stone-50">
              <div
                className="px-6 py-4 text-white flex items-center justify-between"
                style={{ backgroundColor: emailForm.primaryColor }}
              >
                <div>
                  <p className="font-serif font-bold text-base">{emailForm.senderName}</p>
                  <p className="text-[11px] opacity-80">{emailForm.senderEmail}</p>
                </div>
                <span className="text-[10px] uppercase tracking-wider bg-white/15 px-2 py-1 rounded-full">
                  Prévia
                </span>
              </div>

              <div className="p-6 bg-white space-y-3 text-xs text-stone-700">
                <p className="font-bold text-sm text-stone-900">
                  {activeTemplate.subject
                    .replaceAll('{{nome_loja}}', settings?.business.storeName || 'Sua Loja')
                    .replaceAll('{{numero_pedido}}', `${settings?.orders.numberPrefix || 'ML'}-1024`)}
                </p>
                <p className="text-stone-500 italic text-[11px]">{activeTemplate.preheader}</p>
                <p className="leading-relaxed text-stone-800">{previewBody}</p>
                <p className="pt-3 border-t border-stone-100 font-semibold text-stone-700">
                  {emailForm.signature}
                </p>
              </div>

              <div className="px-6 py-3 bg-stone-100 text-[11px] text-stone-500">
                Responder para: {emailForm.replyToEmail} • {emailForm.footerText}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'security' — integrado à Etapa 16
  if (!policyForm || !secExtForm) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
        <ShieldCheck size={18} className="shrink-0 mt-0.5 text-amber-700" />
        <div>
          <strong>Segurança Definitiva Exclusiva no Backend Laravel:</strong>{' '}
          {secExtForm.backendEnforcementNote} Os parâmetros abaixo integram-se diretamente ao
          módulo de{' '}
          <Link to="/admin/usuarios?aba=security-settings" className="underline font-bold">
            Usuários e Permissões (Etapa 16)
          </Link>
          .
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Políticas de Segurança, Sessão, 2FA Futuro e Auditoria
            </h3>
            <p className="text-[11px] text-stone-500">
              Alertas ativos detectados pela central RBAC: {securityAlerts.length}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveSecurity}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <Save size={14} /> Salvar Config. de Segurança
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Tamanho mínimo da senha</span>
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
            <span className="font-semibold text-stone-700">Duração de sessão (min)</span>
            <input
              type="number"
              min={15}
              max={1440}
              value={secExtForm.sessionTimeoutMinutes}
              onChange={(e) =>
                setSecExtForm({
                  ...secExtForm,
                  sessionTimeoutMinutes: Number(e.target.value) || 120,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Tentativas antes de bloqueio</span>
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
            <span className="font-semibold text-stone-700">Bloqueio temporário (min)</span>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
            <input
              type="checkbox"
              checked={secExtForm.twoFactorFutureEnabled}
              onChange={(e) =>
                setSecExtForm({
                  ...secExtForm,
                  twoFactorFutureEnabled: e.target.checked,
                })
              }
              className="rounded border-stone-300 text-brand-900"
            />
            <span className="font-semibold text-stone-800">
              Preparar exigência de 2FA (Autenticação em Dois Fatores futura via Laravel)
            </span>
          </label>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
            <input
              type="checkbox"
              checked={secExtForm.securityAlertsEnabled}
              onChange={(e) =>
                setSecExtForm({
                  ...secExtForm,
                  securityAlertsEnabled: e.target.checked,
                })
              }
              className="rounded border-stone-300 text-brand-900"
            />
            <span className="font-semibold text-stone-800">
              Exibir avisos de segurança no sino administrativo
            </span>
          </label>
        </div>

        <div className="space-y-2 text-xs">
          <p className="font-bold text-stone-800">Ações que Exigem Aprovação Administrativa</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {rulesForm.map((rule) => (
              <label
                key={rule.operation}
                className="flex items-center justify-between gap-2 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer"
              >
                <span className="font-medium text-stone-800">{rule.label}</span>
                <input
                  type="checkbox"
                  checked={rule.requiresApproval}
                  onChange={(e) =>
                    setRulesForm((prev) =>
                      prev.map((r) =>
                        r.operation === rule.operation
                          ? { ...r, requiresApproval: e.target.checked }
                          : r
                      )
                    )
                  }
                  className="rounded border-stone-300 text-brand-900"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
