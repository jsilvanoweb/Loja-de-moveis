import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calculator,
  CreditCard,
  FlaskConical,
  LayoutDashboard,
  PlugZap,
  Plus,
  Wallet,
} from 'lucide-react';
import { ManualPaymentModal } from '../../../components/admin/payments/ManualPaymentModal';
import { PaymentDetails } from '../../../components/admin/payments/PaymentDetails';
import { PaymentGatewaySettings } from '../../../components/admin/payments/PaymentGatewaySettings';
import { PaymentMethods } from '../../../components/admin/payments/PaymentMethods';
import { PaymentSettings } from '../../../components/admin/payments/PaymentSettings';
import { PaymentSimulator } from '../../../components/admin/payments/PaymentSimulator';
import { PaymentsDashboard } from '../../../components/admin/payments/PaymentsDashboard';
import { PaymentsTable } from '../../../components/admin/payments/PaymentsTable';
import { RefundDialog } from '../../../components/admin/payments/RefundDialog';
import { useToast } from '../../../contexts/ToastContext';
import { useAdminOrdersQuery } from '../../../hooks/useAdminOrders';
import {
  usePaymentGatewaysQuery,
  usePaymentMethodsQuery,
  usePaymentMetricsQuery,
  usePaymentMutations,
  usePaymentSettingsQuery,
  usePaymentTransactionsQuery,
} from '../../../hooks/usePayments';
import type {
  PaymentTransaction,
  PaymentTransactionStatus,
  RefundRequestInput,
} from '../../../types/payment';

type PaymentsTab =
  | 'overview'
  | 'methods'
  | 'installments'
  | 'gateways'
  | 'simulator';

const TAB_ITEMS: {
  id: PaymentsTab;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Visão Geral & Transações', icon: LayoutDashboard },
  { id: 'methods', label: 'Formas de Pagamento', icon: Wallet },
  { id: 'installments', label: 'Parcelamento & Descontos', icon: Calculator },
  { id: 'gateways', label: 'Integrações de Pagamento', icon: PlugZap },
  { id: 'simulator', label: 'Simulador (Demo)', icon: FlaskConical },
];

export function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: transactions = [] } = usePaymentTransactionsQuery();
  const { data: metrics } = usePaymentMetricsQuery();
  const { data: methods = [] } = usePaymentMethodsQuery();
  const { data: settings } = usePaymentSettingsQuery();
  const { data: gateways = [] } = usePaymentGatewaysQuery();
  const { data: orders = [] } = useAdminOrdersQuery();

  const {
    updateMethod,
    updateSettings,
    updateGateway,
    updateTransactionStatus,
    registerManualPayment,
    requestRefund,
    updateAdminNotes,
    simulateOutcome,
  } = usePaymentMutations();

  const [activeTab, setActiveTab] = useState<PaymentsTab>('overview');
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [refundTarget, setRefundTarget] = useState<PaymentTransaction | null>(
    null
  );

  useEffect(() => {
    const aba = searchParams.get('aba');
    const txParam = searchParams.get('transacao');

    if (
      aba === 'metodos' ||
      aba === 'parcelamento' ||
      aba === 'integracoes' ||
      aba === 'simulador'
    ) {
      setActiveTab(
        aba === 'metodos'
          ? 'methods'
          : aba === 'parcelamento'
          ? 'installments'
          : aba === 'integracoes'
          ? 'gateways'
          : 'simulator'
      );
      setSelectedTxId(null);
    } else if (!txParam) {
      setActiveTab('overview');
    }

    if (txParam && transactions.length > 0) {
      const found = transactions.find(
        (t) => t.id === txParam || t.transactionCode === txParam
      );
      if (found) {
        setSelectedTxId(found.id);
      }
    }
  }, [searchParams, transactions]);

  const selectedTx = transactions.find((t) => t.id === selectedTxId) ?? null;

  const isMutating =
    updateTransactionStatus.isPending ||
    registerManualPayment.isPending ||
    requestRefund.isPending ||
    updateAdminNotes.isPending ||
    simulateOutcome.isPending;

  const handleSelectTab = (tab: PaymentsTab) => {
    setActiveTab(tab);
    setSelectedTxId(null);
    const paramMap: Record<PaymentsTab, string | undefined> = {
      overview: undefined,
      methods: 'metodos',
      installments: 'parcelamento',
      gateways: 'integracoes',
      simulator: 'simulador',
    };
    const val = paramMap[tab];
    setSearchParams(val ? { aba: val } : {});
  };

  const handleUpdateTxStatus = (
    txId: string,
    status: PaymentTransactionStatus
  ) => {
    updateTransactionStatus.mutate(
      { txId, status },
      {
        onSuccess: (updated) => {
          showToast(
            `Transação ${updated.transactionCode} atualizada para "${updated.status}".`,
            'success'
          );
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : 'Erro ao atualizar status.',
            'error'
          );
        },
      }
    );
  };

  const handleConfirmRefund = (txId: string, input: RefundRequestInput) => {
    requestRefund.mutate(
      { txId, input },
      {
        onSuccess: (updated) => {
          showToast(
            `Reembolso demonstrativo registrado (${updated.status}).`,
            'info'
          );
          setRefundTarget(null);
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : 'Erro ao solicitar reembolso.',
            'error'
          );
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-900 text-white flex items-center justify-center shadow-xs">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950 tracking-tight">
              Gestão de Pagamentos
            </h1>
            <p className="text-xs sm:text-sm text-stone-500">
              Transações demonstrativas, formas de pagamento, parcelamento,
              reembolsos e preparo de intermediadores para o backend Laravel.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setManualOpen(true)}
          className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Registrar Pagamento Manual
        </button>
      </div>

      {/* Navegação por abas */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-1.5 flex flex-wrap gap-1 shadow-xs">
        {TAB_ITEMS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id && !selectedTx;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                active
                  ? 'bg-brand-900 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-cream-50 hover:text-brand-950'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Conteúdo */}
      {selectedTx ? (
        <PaymentDetails
          key={selectedTx.id}
          transaction={selectedTx}
          isUpdating={isMutating}
          onBack={() => {
            setSelectedTxId(null);
            setSearchParams({});
          }}
          onUpdateStatus={handleUpdateTxStatus}
          onSaveNotes={(txId, notes) =>
            updateAdminNotes.mutate(
              { txId, notes },
              {
                onSuccess: () =>
                  showToast('Observações da transação salvas.', 'success'),
              }
            )
          }
          onOpenRefund={setRefundTarget}
        />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {metrics && <PaymentsDashboard metrics={metrics} />}
              <PaymentsTable
                transactions={transactions}
                methods={methods}
                onViewTransaction={(tx) => {
                  setSelectedTxId(tx.id);
                  setSearchParams({ transacao: tx.id });
                }}
                onRefundTransaction={setRefundTarget}
              />
            </div>
          )}

          {activeTab === 'methods' && (
            <PaymentMethods
              methods={methods}
              onUpdateMethod={(code, patch) =>
                updateMethod.mutate(
                  { code, patch },
                  {
                    onSuccess: () =>
                      showToast(
                        'Forma de pagamento atualizada no checkout e catálogo.',
                        'success'
                      ),
                  }
                )
              }
            />
          )}

          {activeTab === 'installments' && settings && (
            <PaymentSettings
              key={`${settings.installmentConfig.maxInstallments}-${settings.installmentConfig.interestFreeInstallments}`}
              settings={settings}
              methods={methods}
              onSaveSettings={(patch) =>
                updateSettings.mutate(patch, {
                  onSuccess: () =>
                    showToast(
                      'Condições de parcelamento salvas e refletidas na loja!',
                      'success'
                    ),
                })
              }
            />
          )}

          {activeTab === 'gateways' && (
            <PaymentGatewaySettings
              gateways={gateways}
              methods={methods}
              onUpdateGateway={(id, updates) =>
                updateGateway.mutate(
                  { id, updates },
                  {
                    onSuccess: () =>
                      showToast(
                        'Configuração do intermediador atualizada (modo demonstração).',
                        'success'
                      ),
                  }
                )
              }
            />
          )}

          {activeTab === 'simulator' && settings && (
            <PaymentSimulator
              simulatorEnabled={settings.simulatorEnabled}
              transactions={transactions}
              isSimulating={simulateOutcome.isPending}
              onToggleSimulator={(enabled) =>
                updateSettings.mutate(
                  { simulatorEnabled: enabled },
                  {
                    onSuccess: () =>
                      showToast(
                        enabled
                          ? 'Simulador demonstrativo ativado.'
                          : 'Simulador desativado para modo produção.',
                        'info'
                      ),
                  }
                )
              }
              onSimulate={(txId, outcome) =>
                simulateOutcome.mutate(
                  { txId, outcome },
                  {
                    onSuccess: (updated) =>
                      showToast(
                        `Evento simulado: ${updated.transactionCode} -> ${updated.status}`,
                        'success'
                      ),
                    onError: (err) =>
                      showToast(
                        err instanceof Error ? err.message : 'Erro ao simular',
                        'error'
                      ),
                  }
                )
              }
            />
          )}
        </>
      )}

      {/* Modais */}
      <ManualPaymentModal
        key={manualOpen ? 'manual-open' : 'manual-closed'}
        open={manualOpen}
        orders={orders}
        methods={methods}
        isSubmitting={registerManualPayment.isPending}
        onConfirm={(input) =>
          registerManualPayment.mutate(input, {
            onSuccess: (tx) => {
              showToast(
                `Pagamento manual ${tx.transactionCode} registrado!`,
                'success'
              );
              setManualOpen(false);
            },
            onError: (err) => {
              showToast(
                err instanceof Error
                  ? err.message
                  : 'Erro ao registrar pagamento manual.',
                'error'
              );
            },
          })
        }
        onClose={() => setManualOpen(false)}
      />

      <RefundDialog
        key={refundTarget?.id ?? 'refund-closed'}
        transaction={refundTarget}
        isSubmitting={requestRefund.isPending}
        onConfirm={handleConfirmRefund}
        onClose={() => setRefundTarget(null)}
      />
    </div>
  );
}
