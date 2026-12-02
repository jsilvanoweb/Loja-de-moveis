import { useEffect, useState, type FormEvent } from 'react';
import {
  Bot,
  Megaphone,
  Plus,
  Save,
  ShieldAlert,
  ShoppingCart,
} from 'lucide-react';
import {
  useAdminAuthentication,
  useAdminAuthorization,
} from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  useCartRecoveryQuery,
  useWhatsAppAutomationsQuery,
  useWhatsAppCampaignsQuery,
  useWhatsAppMutationHelper,
  useWhatsAppTeamsQuery,
  useWhatsAppTemplatesQuery,
} from '../../../hooks/useWhatsApp';
import { AutomationService } from '../../../services/automationService';
import { CouponService } from '../../../services/couponService';
import type {
  AutomationRuleRecord,
  AutomationTriggerKey,
  CampaignAudienceFilter,
  CartRecoveryConfig,
  WhatsAppCampaignRecord,
} from '../../../types/whatsapp';

interface RecoveryCampaignsAutomationsProps {
  mode: 'cart-recovery' | 'campaigns' | 'automations';
}

export function RecoveryCampaignsAutomations({
  mode,
}: RecoveryCampaignsAutomationsProps) {
  const { currentUser } = useAdminAuthentication();
  const { hasPermission } = useAdminAuthorization();
  const { showToast } = useToast();
  const mut = useWhatsAppMutationHelper();

  const { data: recovery } = useCartRecoveryQuery();
  const { data: campaigns = [] } = useWhatsAppCampaignsQuery();
  const { data: automations = [] } = useWhatsAppAutomationsQuery();
  const { data: templates = [] } = useWhatsAppTemplatesQuery();
  const { data: teams = [] } = useWhatsAppTeamsQuery();

  const [cartCfg, setCartCfg] = useState<CartRecoveryConfig | null>(null);

  // Campanha
  const [campName, setCampName] = useState('');
  const [campAudience, setCampAudience] =
    useState<CampaignAudienceFilter>('vip_customers');
  const [campCoupon, setCampCoupon] = useState('');
  const [campLink, setCampLink] = useState('/ofertas');
  const [campDate, setCampDate] = useState('2026-12-10T10:00');
  const [campMessage, setCampMessage] = useState('');

  // Nova regra visual de automação
  const [autoName, setAutoName] = useState('');
  const [autoTrigger, setAutoTrigger] =
    useState<AutomationTriggerKey>('first_contact_welcome');
  const [autoCondition, setAutoCondition] = useState('');
  const [autoAction, setAutoAction] = useState('');
  const [autoTeamId, setAutoTeamId] = useState('team-general');

  useEffect(() => {
    if (recovery?.config) setCartCfg(recovery.config);
  }, [recovery]);

  const coupons = CouponService.getAll();
  const actorName = currentUser?.fullName ?? 'Operador Demo';
  const canManageCampaigns = hasPermission('whatsapp.manage_campaigns');
  const canConfigAutomations = hasPermission('whatsapp.configure_automations');

  const handleSaveCartConfig = () => {
    if (!cartCfg) return;
    mut.mutate(() => AutomationService.saveCartRecoveryConfig(cartCfg), {
      onSuccess: () =>
        showToast('Intervalos demonstrativos de recuperação salvos.', 'success'),
    });
  };

  const handleSimulateRecoveryAttempt = (cartId: string) => {
    mut.mutate(() => AutomationService.registerDemoRecoveryAttempt(cartId, actorName), {
      onSuccess: () =>
        showToast(
          'Lembrete enfileirado apenas no registro demonstrativo (sem disparo externo).',
          'info'
        ),
      onError: (err) => {
        showToast(err instanceof Error ? err.message : 'Contato bloqueado.', 'error');
      },
    });
  };

  const handleCreateCampaign = (e: FormEvent) => {
    e.preventDefault();
    if (!canManageCampaigns || !campName.trim() || !campMessage.trim()) return;
    const rec: WhatsAppCampaignRecord = {
      id: `wcamp-${Date.now()}`,
      name: campName.trim(),
      audienceType: campAudience,
      selectedCustomerIds: [],
      eligibleConsentedCount: 0,
      templateId: templates[5]?.id || templates[0]?.id || 'tpl-promo-campaign',
      messageBody: campMessage.trim(),
      couponCode: campCoupon || undefined,
      destinationLink: campLink.trim() || '/ofertas',
      scheduledAt: campDate,
      status: 'Planejada (Demo)',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    mut.mutate(() => AutomationService.saveCampaign(rec, actorName), {
      onSuccess: () => {
        setCampName('');
        setCampMessage('');
        showToast(
          'Campanha planejada respeitando filtro de consentimento LGPD (sem disparo em massa).',
          'success'
        );
      },
    });
  };

  const handleCreateAutomation = (e: FormEvent) => {
    e.preventDefault();
    if (!canConfigAutomations || !autoName.trim() || !autoAction.trim()) return;
    const rule: AutomationRuleRecord = {
      id: `auto-${Date.now()}`,
      name: autoName.trim(),
      trigger: autoTrigger,
      conditionSummary:
        autoCondition.trim() || 'Regra configurada via construtor visual',
      actionType: autoAction.trim(),
      targetTeamId: autoTeamId,
      scheduleScope: 'business_hours_only',
      active: true,
      demoOnlyNote: 'Regra demonstrativa preparada para Laravel Queue.',
    };
    mut.mutate(() => AutomationService.upsertAutomation(rule), {
      onSuccess: () => {
        setAutoName('');
        setAutoCondition('');
        setAutoAction('');
        showToast('Regra visual de automação cadastrada.', 'success');
      },
    });
  };

  if (mode === 'cart-recovery') {
    if (!recovery || !cartCfg) return null;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Compliance & Métricas Honestamente Separadas:</strong> Carrinhos
            abandonados nunca são contabilizados como vendas concluídas nem geram faturamento
            fictício. Tentativas de contato bloqueiam automaticamente clientes sem consentimento
            promocional LGPD e não enviam mensagens reais no frontend.
          </div>
        </div>

        {/* Régua de intervalos 1h / 24h / 48h */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart size={17} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                Configuração da Régua de Recuperação de Carrinhos
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSaveCartConfig}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Régua
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">1ª tentativa após (horas)</span>
              <input
                type="number"
                min={1}
                value={cartCfg.firstAttemptHours}
                onChange={(e) =>
                  setCartCfg({
                    ...cartCfg,
                    firstAttemptHours: Number(e.target.value) || 1,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">2ª tentativa após (horas)</span>
              <input
                type="number"
                min={1}
                value={cartCfg.secondAttemptHours}
                onChange={(e) =>
                  setCartCfg({
                    ...cartCfg,
                    secondAttemptHours: Number(e.target.value) || 24,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Última tentativa após (horas)</span>
              <input
                type="number"
                min={1}
                value={cartCfg.finalAttemptHours}
                onChange={(e) =>
                  setCartCfg({
                    ...cartCfg,
                    finalAttemptHours: Number(e.target.value) || 48,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>
            <label className="flex items-center gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
              <input
                type="checkbox"
                checked={cartCfg.includeCartLink}
                onChange={(e) =>
                  setCartCfg({ ...cartCfg, includeCartLink: e.target.checked })
                }
                className="rounded border-stone-300 text-brand-900"
              />
              <span className="font-semibold">Preparar link direto (/carrinho)</span>
            </label>
          </div>
        </div>

        {/* Tabela de Carrinhos */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100">
            <h3 className="text-sm font-bold text-stone-900">
              Carrinhos Abandonados Monitorados (Base Demonstrativa)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Cliente / Contato</th>
                  <th className="px-4 py-3 font-semibold">Produtos / Valor</th>
                  <th className="px-4 py-3 font-semibold">Abandono / Tentativas</th>
                  <th className="px-4 py-3 font-semibold">Status LGPD</th>
                  <th className="px-4 py-3 font-semibold text-right">Ação (Demo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {recovery.carts.map((cart) => (
                  <tr key={cart.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-stone-900">{cart.customerName}</p>
                      <p className="text-[11px] text-stone-500 font-mono">
                        {cart.maskedPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-800">
                        {cart.totalItems} item(ns): {cart.itemsSummary.join(', ')}
                      </p>
                      <p className="text-[11px] font-bold text-brand-900">
                        R$ {(cart.cartValueCents / 100).toFixed(2)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      <p>Há {cart.hoursAbandoned}h</p>
                      <p className="text-[11px] text-stone-500">
                        {cart.attemptsCount} tentativa(s) registrada(s)
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          cart.status === 'Pendente'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {cart.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={!cart.hasPromotionalConsent}
                        onClick={() => handleSimulateRecoveryAttempt(cart.id)}
                        className="px-3 py-1.5 rounded-lg bg-brand-900 hover:bg-brand-800 disabled:bg-stone-200 disabled:text-stone-400 text-white font-semibold cursor-pointer"
                      >
                        Preparar Lembrete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'campaigns') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Planejamento Sem Disparos em Massa:</strong> Esta interface prepara campanhas
            com segmentação LGPD e cupons da Etapa 12. Nenhum envio em massa ocorre no frontend —
            clientes sem consentimento promocional ou descadastrados são filtrados
            automaticamente.
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCampaign}
            className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3.5 text-xs h-fit"
          >
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Megaphone size={16} className="text-brand-800" />
              Planejar Nova Campanha WhatsApp
            </h3>

            <input
              type="text"
              required
              placeholder="Nome da campanha *"
              value={campName}
              onChange={(e) => setCampName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />

            <select
              value={campAudience}
              onChange={(e) => setCampAudience(e.target.value as CampaignAudienceFilter)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              <option value="all_consented">Todos clientes COM consentimento</option>
              <option value="vip_customers">Clientes VIP (com consentimento)</option>
              <option value="recurring_customers">Clientes recorrentes</option>
              <option value="inactive_customers">Reativação de inativos (com consentimento)</option>
            </select>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={campCoupon}
                onChange={(e) => setCampCoupon(e.target.value)}
                className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="">Sem cupom vinculado</option>
                {coupons.map((cp) => (
                  <option key={cp.id} value={cp.code}>
                    Cupom: {cp.code}
                  </option>
                ))}
              </select>

              <input
                type="datetime-local"
                value={campDate}
                onChange={(e) => setCampDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-stone-200"
              />
            </div>

            <input
              type="text"
              placeholder="Link de destino (/ofertas, /produtos...)"
              value={campLink}
              onChange={(e) => setCampLink(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />

            <textarea
              rows={3}
              required
              placeholder="Mensagem respeitando modelos Meta e opção de saída..."
              value={campMessage}
              onChange={(e) => setCampMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />

            <button
              type="submit"
              disabled={!canManageCampaigns}
              className="w-full py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:bg-stone-300 text-white font-bold cursor-pointer"
            >
              {canManageCampaigns
                ? 'Salvar Planejamento da Campanha'
                : 'Sem permissão para gerenciar campanhas'}
            </button>
          </form>

          <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100">
              <h3 className="text-sm font-bold text-stone-900">
                Campanhas Planejadas ({campaigns.length})
              </h3>
            </div>
            <div className="divide-y divide-stone-100 text-xs">
              {campaigns.map((camp) => (
                <div key={camp.id} className="p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-stone-900">{camp.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                      {camp.status}
                    </span>
                  </div>
                  <p className="text-stone-600">{camp.messageBody}</p>
                  <p className="text-[11px] text-stone-500">
                    Público elegível c/ consentimento: <strong>{camp.eligibleConsentedCount}</strong>{' '}
                    {camp.couponCode ? `• Cupom: ${camp.couponCode}` : ''} • Link:{' '}
                    <code>{camp.destinationLink}</code> • Agendada:{' '}
                    {camp.scheduledAt.replace('T', ' ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'automations' — Construtor Visual de Regras
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
        <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-700" />
        <div>
          <strong>Construtor Visual Demonstrativo:</strong> Configure gatilhos, condições e ações
          sem realizar disparos reais. A execução assíncrona será processada por{' '}
          <strong>Laravel Queue + Webhooks Oficiais</strong>.
        </div>
      </div>

      {/* Construtor Visual */}
      <form
        onSubmit={handleCreateAutomation}
        className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs"
      >
        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
          <Plus size={16} className="text-brand-800" />
          Nova Regra Visual (QUANDO → SE → ENTÃO)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Nome da automação *"
            value={autoName}
            onChange={(e) => setAutoName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200"
          />
          <select
            value={autoTrigger}
            onChange={(e) => setAutoTrigger(e.target.value as AutomationTriggerKey)}
            className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
          >
            <option value="first_contact_welcome">QUANDO: Primeiro contato</option>
            <option value="outside_business_hours">QUANDO: Fora do horário</option>
            <option value="receipt_confirmation">QUANDO: Nova mensagem recebida</option>
            <option value="conversation_distribution">QUANDO: Triagem / Palavra-chave</option>
            <option value="department_routing">QUANDO: Encaminhar departamento</option>
            <option value="new_order_created">QUANDO: Novo pedido criado</option>
            <option value="payment_status_changed">QUANDO: Status de pagamento alterado</option>
            <option value="delivery_status_changed">QUANDO: Atualização logística</option>
            <option value="abandoned_cart_detected">QUANDO: Carrinho abandonado</option>
          </select>
          <input
            type="text"
            placeholder="SE (condição)..."
            value={autoCondition}
            onChange={(e) => setAutoCondition(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200"
          />
          <input
            type="text"
            required
            placeholder="ENTÃO (ação futura) *"
            value={autoAction}
            onChange={(e) => setAutoAction(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={autoTeamId}
            onChange={(e) => setAutoTeamId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                Equipe destino: {t.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!canConfigAutomations}
            className="px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:bg-stone-300 text-white font-semibold cursor-pointer"
          >
            Adicionar Regra Visual
          </button>
        </div>
      </form>

      {/* Regras cadastradas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {automations.map((auto) => (
          <div
            key={auto.id}
            className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-2.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot size={16} className="text-brand-800 shrink-0" />
                <h4 className="font-bold text-stone-900">{auto.name}</h4>
              </div>
              <button
                type="button"
                disabled={!canConfigAutomations}
                onClick={() => mut.mutate(() => AutomationService.toggleAutomation(auto.id))}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  auto.active
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-200 text-stone-600'
                }`}
              >
                {auto.active ? 'Ativa (Demo)' : 'Pausada'}
              </button>
            </div>
            <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100 space-y-1">
              <p>
                <strong>SE:</strong> {auto.conditionSummary}
              </p>
              <p>
                <strong>ENTÃO:</strong> {auto.actionType}
              </p>
            </div>
            <p className="text-[11px] text-stone-500">{auto.demoOnlyNote}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
