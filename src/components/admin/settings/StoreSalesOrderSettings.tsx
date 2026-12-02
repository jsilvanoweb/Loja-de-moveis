import { useEffect, useState } from 'react';
import {
  ClipboardList,
  Save,
  ShieldAlert,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  usePlatformSettingsQuery,
  useSettingsMutationHelper,
} from '../../../hooks/useSettings';
import { ConfigurationService } from '../../../services/configurationService';
import { MaintenanceService } from '../../../services/maintenanceService';
import type { OrderStatus } from '../../../types/order';
import type {
  OrderConfigurationSettings,
  SalesRulesSettings,
  StoreOperationSettings,
} from '../../../types/settings';

interface StoreSalesOrderSettingsProps {
  mode: 'store-operation' | 'sales' | 'orders';
}

const ORDER_STATUSES: OrderStatus[] = [
  'Aguardando pagamento',
  'Confirmado',
  'Em preparação',
  'Pronto para retirada',
  'Enviado',
  'Em transporte',
  'Entregue',
  'Cancelado',
];

export function StoreSalesOrderSettings({ mode }: StoreSalesOrderSettingsProps) {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useSettingsMutationHelper();
  const { data: settings } = usePlatformSettingsQuery();

  const [storeForm, setStoreForm] = useState<StoreOperationSettings | null>(null);
  const [salesForm, setSalesForm] = useState<SalesRulesSettings | null>(null);
  const [orderForm, setOrderForm] = useState<OrderConfigurationSettings | null>(null);

  useEffect(() => {
    if (settings) {
      setStoreForm(settings.storeOperation);
      setSalesForm(settings.sales);
      setOrderForm(settings.orders);
    }
  }, [settings]);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const handleSaveStoreOperation = () => {
    if (!storeForm) return;
    mut.mutate(
      () => {
        const res = ConfigurationService.updateSection(
          'storeOperation',
          storeForm,
          actorName,
          `Funcionamento da loja atualizado (${storeForm.operationalStatus}).`,
          true
        );
        MaintenanceService.saveState(
          { maintenanceMode: storeForm.operationalStatus === 'maintenance' },
          actorName,
          'Sincronização de status da vitrine'
        );
        return res;
      },
      {
        onSuccess: () => {
          showToast('Configurações de funcionamento da loja salvas.', 'success');
        },
      }
    );
  };

  const handleSaveSales = () => {
    if (!salesForm) return;
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'sales',
          salesForm,
          actorName,
          'Configurações comerciais de vendas atualizadas.'
        ),
      {
        onSuccess: () => {
          showToast('Regras comerciais de vendas salvas.', 'success');
        },
      }
    );
  };

  const handleSaveOrders = () => {
    if (!orderForm) return;
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'orders',
          orderForm,
          actorName,
          `Configurações de pedidos (${orderForm.numberPrefix}) atualizadas.`,
          true
        ),
      {
        onSuccess: () => {
          showToast(
            'Parâmetros de pedidos atualizados preservando os pedidos históricos.',
            'success'
          );
        },
      }
    );
  };

  if (mode === 'store-operation') {
    if (!storeForm) return null;

    const toggles: Array<{
      key: keyof Omit<StoreOperationSettings, 'operationalStatus' | 'closedNoticeMessage'>;
      label: string;
      desc: string;
    }> = [
      {
        key: 'allowPurchases',
        label: 'Permitir compras no checkout',
        desc: 'Habilita conclusão de novos pedidos na loja pública.',
      },
      {
        key: 'allowCustomerRegistration',
        label: 'Permitir cadastro de clientes',
        desc: 'Exibe fluxo de criação de conta pública.',
      },
      {
        key: 'allowGuestOrders',
        label: 'Permitir pedidos sem cadastro (visitante)',
        desc: 'Quando habilitado, permite fluxo expresso sem conta prévia.',
      },
      {
        key: 'showPrices',
        label: 'Exibir preços na vitrine',
        desc: 'Mostra valores à vista e parcelamento nos cards e detalhes.',
      },
      {
        key: 'showAvailability',
        label: 'Exibir disponibilidade dos itens',
        desc: 'Mostra indicação de estoque imediato ou sob encomenda.',
      },
      {
        key: 'showOutOfStockProducts',
        label: 'Exibir produtos esgotados',
        desc: 'Mantém páginas de produtos sem estoque visíveis com aviso.',
      },
      {
        key: 'allowFavorites',
        label: 'Permitir lista de favoritos',
        desc: 'Habilita botão de coração nos cards de produto.',
      },
      {
        key: 'enableReviews',
        label: 'Ativar avaliações de clientes',
        desc: 'Exibe estrelas e comentários nas fichas de produtos.',
      },
      {
        key: 'enableNewsletter',
        label: 'Ativar newsletter no rodapé',
        desc: 'Sincronizado com o bloco de captura de e-mails no rodapé.',
      },
    ];

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Store size={17} className="text-brand-800" />
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Status de Funcionamento da Loja Pública
                </h3>
                <p className="text-[11px] text-stone-500">
                  O Modo de Manutenção oculta apenas a vitrine pública — o acesso administrativo em /admin permanece livre.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveStoreOperation}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Funcionamento
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {[
              {
                value: 'open' as const,
                title: 'Loja Aberta',
                desc: 'Navegação e checkout funcionando normalmente.',
              },
              {
                value: 'temp_closed' as const,
                title: 'Temporariamente Fechada',
                desc: 'Exibe aviso institucional de pausa temporária no topo.',
              },
              {
                value: 'maintenance' as const,
                title: 'Modo de Manutenção',
                desc: 'Exibe página pública de manutenção mantendo /admin ativo.',
              },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  setStoreForm({ ...storeForm, operationalStatus: opt.value })
                }
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  storeForm.operationalStatus === opt.value
                    ? 'border-brand-900 bg-brand-900/5 ring-1 ring-brand-900'
                    : 'border-stone-200 hover:bg-stone-50'
                }`}
              >
                <p className="font-bold text-stone-900">{opt.title}</p>
                <p className="text-[11px] text-stone-500 mt-1">{opt.desc}</p>
              </button>
            ))}
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-stone-700">
              Mensagem exibida quando loja estiver temporariamente fechada
            </span>
            <input
              type="text"
              value={storeForm.closedNoticeMessage}
              onChange={(e) =>
                setStoreForm({ ...storeForm, closedNoticeMessage: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
            {toggles.map((t) => (
              <label
                key={t.key}
                className="flex items-start gap-2.5 p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer text-xs"
              >
                <input
                  type="checkbox"
                  checked={storeForm[t.key]}
                  onChange={(e) =>
                    setStoreForm({ ...storeForm, [t.key]: e.target.checked })
                  }
                  className="mt-0.5 rounded border-stone-300 text-brand-900"
                />
                <div>
                  <p className="font-bold text-stone-900">{t.label}</p>
                  <p className="text-[11px] text-stone-500 mt-0.5">{t.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'sales') {
    if (!salesForm) return null;

    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <ShoppingBag size={17} className="text-brand-800" />
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Configurações Comerciais de Vendas
              </h3>
              <p className="text-[11px] text-stone-500">
                Parâmetros únicos consumidos pelos módulos de catálogo, estoque, carrinho e checkout.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveSales}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <Save size={14} /> Salvar Regras de Vendas
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Valor mínimo do pedido (R$)</span>
            <input
              type="number"
              min={0}
              step={10}
              value={Math.round(salesForm.minOrderValueCents / 100)}
              onChange={(e) =>
                setSalesForm({
                  ...salesForm,
                  minOrderValueCents: Math.max(0, Number(e.target.value) * 100),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Limite de itens distintos/pedido</span>
            <input
              type="number"
              min={1}
              max={200}
              value={salesForm.maxProductsPerOrder}
              onChange={(e) =>
                setSalesForm({
                  ...salesForm,
                  maxProductsPerOrder: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Quantidade máx. por produto</span>
            <input
              type="number"
              min={1}
              max={100}
              value={salesForm.maxQuantityPerProduct}
              onChange={(e) =>
                setSalesForm({
                  ...salesForm,
                  maxQuantityPerProduct: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Prazo de reserva (minutos)</span>
            <input
              type="number"
              min={5}
              max={1440}
              value={salesForm.productReservationMinutes}
              onChange={(e) =>
                setSalesForm({
                  ...salesForm,
                  productReservationMinutes: Math.max(5, Number(e.target.value) || 15),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {[
            ['allowMadeToOrderSales', 'Permitir vendas de produtos sob encomenda'],
            ['allowOutOfStockSales', 'Permitir venda sem estoque imediato (pré-venda)'],
            ['requireRegistrationToBuy', 'Exigir cadastro de cliente para comprar'],
            ['allowGuestPurchases', 'Permitir compras como visitante'],
          ].map(([key, label]) => (
            <label
              key={key}
              className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={Boolean(salesForm[key as keyof SalesRulesSettings])}
                onChange={(e) =>
                  setSalesForm({
                    ...salesForm,
                    [key]: e.target.checked,
                  })
                }
                className="rounded border-stone-300 text-brand-900"
              />
              <span className="font-semibold text-stone-800">{label}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Política de Cancelamento</span>
            <textarea
              rows={3}
              value={salesForm.cancellationPolicy}
              onChange={(e) =>
                setSalesForm({ ...salesForm, cancellationPolicy: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Regras de Disponibilidade</span>
            <textarea
              rows={3}
              value={salesForm.availabilityRulesNote}
              onChange={(e) =>
                setSalesForm({ ...salesForm, availabilityRulesNote: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>
      </div>
    );
  }

  // mode === 'orders'
  if (!orderForm) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950 flex items-start gap-2.5">
        <ShieldAlert size={17} className="shrink-0 mt-0.5 text-brand-800" />
        <div>
          <strong>Preservação de Pedidos Antigos:</strong> Personalize os rótulos públicos dos
          status sem modificar os identificadores internos (`Aguardando pagamento`, `Confirmado`,
          etc.). Pedidos já emitidos mantêm numeração e histórico íntegros.
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <ClipboardList size={17} className="text-brand-800" />
            <h3 className="text-sm font-bold text-stone-900">
              Numeração, Prazos e Personalização de Status de Pedidos
            </h3>
          </div>
          <button
            type="button"
            onClick={handleSaveOrders}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <Save size={14} /> Salvar Config. de Pedidos
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Prefixo dos números</span>
            <input
              type="text"
              maxLength={8}
              value={orderForm.numberPrefix}
              onChange={(e) =>
                setOrderForm({ ...orderForm, numberPrefix: e.target.value.toUpperCase() })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Próximo número sequencial</span>
            <input
              type="number"
              min={1}
              value={orderForm.nextSequentialNumber}
              onChange={(e) =>
                setOrderForm({
                  ...orderForm,
                  nextSequentialNumber: Math.max(1, Number(e.target.value) || 1000),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Status inicial padrão</span>
            <select
              value={orderForm.initialStatus}
              onChange={(e) =>
                setOrderForm({
                  ...orderForm,
                  initialStatus: e.target.value as OrderStatus,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {ORDER_STATUSES.slice(0, 3).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Prazo de pagamento (horas)</span>
            <input
              type="number"
              min={1}
              max={720}
              value={orderForm.paymentDeadlineHours}
              onChange={(e) =>
                setOrderForm({
                  ...orderForm,
                  paymentDeadlineHours: Math.max(1, Number(e.target.value) || 24),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Prazo de preparação (dias)</span>
            <input
              type="number"
              min={0}
              max={90}
              value={orderForm.preparationDays}
              onChange={(e) =>
                setOrderForm({
                  ...orderForm,
                  preparationDays: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="flex items-center gap-2 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
            <input
              type="checkbox"
              checked={orderForm.autoCancelExpiredPayments}
              onChange={(e) =>
                setOrderForm({
                  ...orderForm,
                  autoCancelExpiredPayments: e.target.checked,
                })
              }
              className="rounded border-stone-300 text-brand-900"
            />
            <span className="font-semibold text-stone-800">
              Sinalizar expiração automática
            </span>
          </label>

          <label className="flex items-center gap-2 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer sm:col-span-2">
            <input
              type="checkbox"
              checked={orderForm.requireAdminConfirmation}
              onChange={(e) =>
                setOrderForm({
                  ...orderForm,
                  requireAdminConfirmation: e.target.checked,
                })
              }
              className="rounded border-stone-300 text-brand-900"
            />
            <span className="font-semibold text-stone-800">
              Exigir confirmação administrativa antes da separação
            </span>
          </label>
        </div>

        {/* Nomes personalizados e mensagens de status */}
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
            Personalização de Rótulos e Mensagens por Status (IDs Internos Preservados)
          </h4>
          <div className="space-y-2.5">
            {ORDER_STATUSES.map((statusKey) => (
              <div
                key={statusKey}
                className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 rounded-xl border border-stone-200 bg-stone-50/60 text-xs items-center"
              >
                <div className="lg:col-span-3">
                  <span className="text-[10px] font-mono text-stone-500 block">
                    ID interno:
                  </span>
                  <span className="font-bold text-brand-900">{statusKey}</span>
                </div>
                <div className="lg:col-span-4">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-stone-600 font-medium">
                      Nome exibido ao cliente
                    </span>
                    <input
                      type="text"
                      value={orderForm.statusDisplayNames[statusKey]}
                      onChange={(e) =>
                        setOrderForm({
                          ...orderForm,
                          statusDisplayNames: {
                            ...orderForm.statusDisplayNames,
                            [statusKey]: e.target.value,
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white"
                    />
                  </label>
                </div>
                <div className="lg:col-span-5">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-stone-600 font-medium">
                      Mensagem padrão ao cliente
                    </span>
                    <input
                      type="text"
                      value={orderForm.statusCustomerMessages[statusKey]}
                      onChange={(e) =>
                        setOrderForm({
                          ...orderForm,
                          statusCustomerMessages: {
                            ...orderForm.statusCustomerMessages,
                            [statusKey]: e.target.value,
                          },
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Regras de Cancelamento</span>
            <textarea
              rows={2}
              value={orderForm.cancellationRulesNote}
              onChange={(e) =>
                setOrderForm({ ...orderForm, cancellationRulesNote: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Observações Padrão do Pedido</span>
            <textarea
              rows={2}
              value={orderForm.defaultOrderNotes}
              onChange={(e) =>
                setOrderForm({ ...orderForm, defaultOrderNotes: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
