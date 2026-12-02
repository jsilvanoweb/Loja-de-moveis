import { useEffect, useState } from 'react';
import {
  Banknote,
  CreditCard,
  Save,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  useCostCentersQuery,
  useFinancialAccountsQuery,
  useFinancialCategoriesQuery,
  useFinancialSettingsQuery,
  useFinanceMutationHelper,
} from '../../../hooks/useFinance';
import {
  usePaymentGatewaysQuery,
  usePaymentMethodsQuery,
  usePaymentMutations,
  usePaymentSettingsQuery,
} from '../../../hooks/usePayments';
import {
  usePlatformSettingsQuery,
  useSettingsMutationHelper,
} from '../../../hooks/useSettings';
import {
  useDeliveryRegionsQuery,
  useShippingMethodsQuery,
  useShippingMutations,
  useShippingSettingsQuery,
} from '../../../hooks/useShipping';
import { ConfigurationService } from '../../../services/configurationService';
import { FinanceService } from '../../../services/financeService';
import type { FinancialSettingsConfig } from '../../../types/finance';
import type { CommercialPaymentSettings } from '../../../types/payment';
import type { FinanceExtendedPreferences } from '../../../types/settings';
import type { CommercialShippingSettings } from '../../../types/shipping';

interface CommerceChannelsSettingsProps {
  mode: 'payments' | 'delivery' | 'financial';
}

export function CommerceChannelsSettings({ mode }: CommerceChannelsSettingsProps) {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();

  // Pagamentos (Etapa 10)
  const { data: paymentMethods = [] } = usePaymentMethodsQuery();
  const { data: paymentSettings } = usePaymentSettingsQuery();
  const { data: gateways = [] } = usePaymentGatewaysQuery();
  const payMut = usePaymentMutations();
  const [payForm, setPayForm] = useState<CommercialPaymentSettings | null>(null);

  // Entregas (Etapa 11)
  const { data: shippingMethods = [] } = useShippingMethodsQuery();
  const { data: regions = [] } = useDeliveryRegionsQuery();
  const { data: shippingSettings } = useShippingSettingsQuery();
  const shipMut = useShippingMutations();
  const [shipForm, setShipForm] = useState<CommercialShippingSettings | null>(null);

  // Financeiro (Etapa 14)
  const { data: finSettings } = useFinancialSettingsQuery();
  const { data: finAccounts = [] } = useFinancialAccountsQuery();
  const { data: finCategories = [] } = useFinancialCategoriesQuery();
  const { data: costCenters = [] } = useCostCentersQuery();
  const finMut = useFinanceMutationHelper();
  const { data: platformSettings } = usePlatformSettingsQuery();
  const settingsMut = useSettingsMutationHelper();

  const [finForm, setFinForm] = useState<FinancialSettingsConfig | null>(null);
  const [finExtForm, setFinExtForm] = useState<FinanceExtendedPreferences | null>(null);

  useEffect(() => {
    if (paymentSettings) setPayForm(paymentSettings);
  }, [paymentSettings]);

  useEffect(() => {
    if (shippingSettings) setShipForm(shippingSettings);
  }, [shippingSettings]);

  useEffect(() => {
    if (finSettings) setFinForm(finSettings);
  }, [finSettings]);

  useEffect(() => {
    if (platformSettings) setFinExtForm(platformSettings.financePrefs);
  }, [platformSettings]);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  if (mode === 'payments') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
          <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-700" />
          <div>
            <strong>Integrado à Etapa 10 (Pagamentos):</strong> Alterações feitas aqui gravam
            diretamente no motor do módulo de Pagamentos sem duplicação. Nenhuma credencial privada
            ou chave secreta de intermediadores é exibida ou salva no frontend, e nenhuma cobrança
            real é executada.
          </div>
        </div>

        {/* Regras Gerais de Pagamento e Parcelamento */}
        {payForm && (
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard size={17} className="text-brand-800" />
                <h3 className="text-sm font-bold text-stone-900">
                  Regras de Parcelamento, Prazos de Confirmação e Checkout
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/admin/pagamentos"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Abrir Central de Pagamentos
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    payMut.updateSettings.mutate(payForm, {
                      onSuccess: () =>
                        showToast('Regras gerais de pagamento atualizadas.', 'success'),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
                >
                  <Save size={14} /> Salvar Regras
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Parcelas máximas</span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={payForm.installmentConfig.maxInstallments}
                  onChange={(e) =>
                    setPayForm({
                      ...payForm,
                      installmentConfig: {
                        ...payForm.installmentConfig,
                        maxInstallments: Number(e.target.value) || 1,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Parcelas sem juros</span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={payForm.installmentConfig.interestFreeInstallments}
                  onChange={(e) =>
                    setPayForm({
                      ...payForm,
                      installmentConfig: {
                        ...payForm.installmentConfig,
                        interestFreeInstallments: Number(e.target.value) || 1,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Expiração Pix (min)</span>
                <input
                  type="number"
                  min={5}
                  value={payForm.pixExpirationMinutes}
                  onChange={(e) =>
                    setPayForm({
                      ...payForm,
                      pixExpirationMinutes: Number(e.target.value) || 30,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">Vencimento Boleto (dias)</span>
                <input
                  type="number"
                  min={1}
                  value={payForm.boletoDueDays}
                  onChange={(e) =>
                    setPayForm({
                      ...payForm,
                      boletoDueDays: Number(e.target.value) || 3,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>
            </div>
          </div>
        )}

        {/* Modalidades de Pagamento */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100">
            <h3 className="text-sm font-bold text-stone-900">
              Modalidades Ativas e Condições ({paymentMethods.length})
            </h3>
            <p className="text-xs text-stone-500">
              Ative/desative meios (Pix, Cartão de Crédito/Débito, Boleto, Dinheiro, Transferência,
              Na Entrega, Manual), defina ordem e descontos.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ordem</th>
                  <th className="px-4 py-3 font-semibold">Modalidade</th>
                  <th className="px-4 py-3 font-semibold">Desconto (%)</th>
                  <th className="px-4 py-3 font-semibold">Mín. / Máx. (R$)</th>
                  <th className="px-4 py-3 font-semibold">Instruções</th>
                  <th className="px-4 py-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {paymentMethods.map((m) => (
                  <tr key={m.code} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 w-20">
                      <input
                        type="number"
                        min={1}
                        value={m.displayOrder}
                        onChange={(e) =>
                          payMut.updateMethod.mutate({
                            code: m.code,
                            patch: { displayOrder: Number(e.target.value) || 1 },
                          })
                        }
                        className="w-14 px-2 py-1 rounded-lg border border-stone-200 text-center"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-stone-900">{m.displayName}</p>
                      <p className="text-[11px] text-stone-500">{m.orderPaymentMethod}</p>
                    </td>
                    <td className="px-4 py-3 w-28">
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step={0.5}
                        value={m.discountPercent}
                        onChange={(e) =>
                          payMut.updateMethod.mutate({
                            code: m.code,
                            patch: { discountPercent: Number(e.target.value) || 0 },
                          })
                        }
                        className="w-20 px-2 py-1 rounded-lg border border-stone-200"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-600">
                      R$ {(m.minAmountCents / 100).toFixed(0)} até{' '}
                      {m.maxAmountCents ? `R$ ${(m.maxAmountCents / 100).toFixed(0)}` : 'Sem limite'}
                    </td>
                    <td className="px-4 py-3 text-stone-600 max-w-xs truncate">
                      {m.instructions}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          payMut.updateMethod.mutate(
                            { code: m.code, patch: { enabled: !m.enabled } },
                            {
                              onSuccess: () =>
                                showToast(
                                  `${m.displayName} ${!m.enabled ? 'ativado' : 'desativado'}.`,
                                  'info'
                                ),
                            }
                          )
                        }
                        className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          m.enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {m.enabled ? 'Ativo' : 'Inativo'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Gateways (Sem Credenciais Privadas) */}
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-stone-900">
            Intermediadores de Pagamento (Estrutura Futura sem Chaves Privadas)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {gateways.map((gw) => (
              <div
                key={gw.id}
                className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">{gw.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 text-[10px] font-semibold">
                    {gw.environment}
                  </span>
                </div>
                <p className="text-[11px] text-stone-500">{gw.description}</p>
                <p className="font-mono text-[10px] text-stone-500 truncate">
                  Webhook: {gw.webhookEndpointHint}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'delivery') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
          <strong>Reutilização do Motor Logístico (Etapa 11):</strong> Modalidades (entrega
          própria, transportadoras, retirada, frete grátis) e regiões atendidas compartilham a
          mesma base do módulo de Entregas e Logística.
        </div>

        {shipForm && (
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Truck size={17} className="text-brand-800" />
                <h3 className="text-sm font-bold text-stone-900">
                  Parâmetros Gerais de Expedição, Retirada e Agendamento
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/admin/entregas"
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                >
                  Abrir Entregas e Logística
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    shipMut.updateSettings.mutate(shipForm, {
                      onSuccess: () =>
                        showToast('Parâmetros logísticos atualizados.', 'success'),
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
                >
                  <Save size={14} /> Salvar Entrega
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-stone-700">
                  Endereço de Expedição / Retirada na Loja
                </span>
                <input
                  type="text"
                  value={shipForm.storePickupAddress}
                  onChange={(e) =>
                    setShipForm({ ...shipForm, storePickupAddress: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-stone-700">
                  Capacidade diária de entregas agendadas
                </span>
                <input
                  type="number"
                  min={1}
                  value={shipForm.scheduling.dailyCapacity}
                  onChange={(e) =>
                    setShipForm({
                      ...shipForm,
                      scheduling: {
                        ...shipForm.scheduling,
                        dailyCapacity: Number(e.target.value) || 10,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200"
                />
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer md:col-span-2">
                <input
                  type="checkbox"
                  checked={shipForm.assemblyServicesModuleEnabled}
                  onChange={(e) =>
                    setShipForm({
                      ...shipForm,
                      assemblyServicesModuleEnabled: e.target.checked,
                    })
                  }
                  className="rounded border-stone-300 text-brand-900"
                />
                <span className="font-semibold text-stone-800">
                  Habilitar oferta de serviços adicionais (ex.: montagem no local) no cálculo de frete
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Modalidades & Regiões Atendidas */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100">
              <h3 className="text-sm font-bold text-stone-900">
                Modalidades Logísticas ({shippingMethods.length})
              </h3>
            </div>
            <div className="divide-y divide-stone-100 text-xs">
              {shippingMethods.map((m) => (
                <div key={m.id} className="px-4 py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-stone-900">{m.name}</p>
                    <p className="text-[11px] text-stone-500">
                      Prazo: {m.minDays}-{m.maxDays} dias úteis • Base R${' '}
                      {(m.basePriceCents / 100).toFixed(2)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      shipMut.upsertMethod.mutate(
                        { ...m, enabled: !m.enabled },
                        {
                          onSuccess: () =>
                            showToast(
                              `${m.name} ${!m.enabled ? 'ativada' : 'desativada'}.`,
                              'info'
                            ),
                        }
                      )
                    }
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      m.enabled
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {m.enabled ? 'Ativa' : 'Inativa'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100">
              <h3 className="text-sm font-bold text-stone-900">
                Regiões Atendidas ({regions.length})
              </h3>
            </div>
            <div className="divide-y divide-stone-100 text-xs">
              {regions.map((r) => (
                <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-stone-900">{r.name}</p>
                    <p className="text-[11px] text-stone-500">
                      Escopo: {r.scopeType} • Taxa fixa R$ {(r.fixedFeeCents / 100).toFixed(2)} •{' '}
                      {r.minDays}-{r.maxDays} dias
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      shipMut.upsertRegion.mutate(
                        {
                          ...r,
                          status: r.status === 'active' ? 'inactive' : 'active',
                        },
                        {
                          onSuccess: () =>
                            showToast(
                              `Região "${r.name}" ${r.status === 'active' ? 'desativada' : 'ativada'}.`,
                              'info'
                            ),
                        }
                      )
                    }
                    className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      r.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {r.status === 'active' ? 'Atendida' : 'Pausada'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'financial'
  if (!finForm || !finExtForm) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
        <strong>Preservação de Lançamentos Históricos (Etapa 14):</strong> Alterar contas padrão,
        categorias, arredondamento ou metas financeiras nunca altera retroativamente os lançamentos
        e conciliações já registrados.
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Banknote size={17} className="text-brand-800" />
            <h3 className="text-sm font-bold text-stone-900">
              Configurações Financeiras, Contas Padrão e Preferências de Relatórios
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/admin/financeiro"
              className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Abrir Financeiro
            </Link>
            <button
              type="button"
              onClick={() => {
                finMut.mutate(() => FinanceService.saveSettings(finForm));
                settingsMut.mutate(
                  () =>
                    ConfigurationService.updateSection(
                      'financePrefs',
                      finExtForm,
                      actorName,
                      'Preferências financeiras atualizadas.',
                      true
                    ),
                  {
                    onSuccess: () =>
                      showToast('Configurações financeiras centralizadas salvas.', 'success'),
                  }
                );
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Config. Financeiras
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Conta Operacional Padrão</span>
            <select
              value={finForm.defaultOperatingAccountId}
              onChange={(e) =>
                setFinForm({ ...finForm, defaultOperatingAccountId: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {finAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Conta de Liquidação Gateways</span>
            <select
              value={finForm.defaultGatewayAccountId}
              onChange={(e) =>
                setFinForm({ ...finForm, defaultGatewayAccountId: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {finAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Categoria Padrão de Receitas</span>
            <select
              value={finExtForm.defaultRevenueCategoryId}
              onChange={(e) =>
                setFinExtForm({ ...finExtForm, defaultRevenueCategoryId: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {finCategories
                .filter((c) => c.kind === 'income')
                .map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Centro de Custo Padrão</span>
            <select
              value={finExtForm.defaultCostCenterId}
              onChange={(e) =>
                setFinExtForm({ ...finExtForm, defaultCostCenterId: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {costCenters.map((cc) => (
                <option key={cc.id} value={cc.id}>
                  {cc.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Política de Arredondamento</span>
            <select
              value={finExtForm.roundingMode}
              onChange={(e) =>
                setFinExtForm({
                  ...finExtForm,
                  roundingMode: e.target.value as FinanceExtendedPreferences['roundingMode'],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              <option value="half_up">Comercial padrão (Half-Up)</option>
              <option value="bankers">Bancário (Half-Even)</option>
              <option value="truncate">Truncamento em centavos</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Formato padrão de documentos</span>
            <select
              value={finExtForm.documentExportFormat}
              onChange={(e) =>
                setFinExtForm({
                  ...finExtForm,
                  documentExportFormat: e.target
                    .value as FinanceExtendedPreferences['documentExportFormat'],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              <option value="csv_utf8">Planilha CSV UTF-8</option>
              <option value="print_pdf">Impressão / PDF navegador</option>
              <option value="both">CSV + Impressão PDF</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">
              Alerta de margem mínima (%)
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={finForm.lowMarginThresholdPercent}
              onChange={(e) =>
                setFinForm({
                  ...finForm,
                  lowMarginThresholdPercent: Number(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1 md:col-span-2">
            <span className="font-semibold text-stone-700">Política Comercial de Descontos</span>
            <input
              type="text"
              value={finExtForm.discountPolicyNote}
              onChange={(e) =>
                setFinExtForm({ ...finExtForm, discountPolicyNote: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
