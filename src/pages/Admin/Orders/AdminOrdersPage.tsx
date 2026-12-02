import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, ShoppingBag } from 'lucide-react';
import { OrderCancelModal } from '../../../components/admin/orders/OrderCancelModal';
import { OrderCreateForm } from '../../../components/admin/orders/OrderCreateForm';
import { OrderDashboardCards } from '../../../components/admin/orders/OrderDashboardCards';
import { OrderDetailsView } from '../../../components/admin/orders/OrderDetailsView';
import { OrderList } from '../../../components/admin/orders/OrderList';
import { OrderPrintModal } from '../../../components/admin/orders/OrderPrintModal';
import { OrderReturnModal } from '../../../components/admin/orders/OrderReturnModal';
import { OrderWhatsAppModal } from '../../../components/admin/orders/OrderWhatsAppModal';
import { useToast } from '../../../contexts/ToastContext';
import {
  useAdminOrderMetricsQuery,
  useAdminOrderMutations,
  useAdminOrdersQuery,
} from '../../../hooks/useAdminOrders';
import { PaymentService } from '../../../services/paymentService';
import { ShippingService } from '../../../services/shippingService';
import type { CreateOrderReturnInput } from '../../../services/orderRepository';
import type {
  CreateOrderPayload,
  Order,
  OrderStatus,
  PaymentStatus,
} from '../../../types/order';

type PageMode = 'list' | 'create' | 'details';

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: orders = [], isLoading } = useAdminOrdersQuery();
  const { data: metrics } = useAdminOrderMetricsQuery();
  const {
    createOrder,
    updateOrderStatus,
    updatePaymentStatus,
    updateInternalNotes,
    cancelOrder,
    createReturn,
  } = useAdminOrderMutations();

  const [mode, setMode] = useState<PageMode>('list');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');

  const [whatsappTarget, setWhatsappTarget] = useState<Order | null>(null);
  const [printTarget, setPrintTarget] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [returnTarget, setReturnTarget] = useState<Order | null>(null);

  // Sincroniza query params (?pedido=ord-xxx ou ?status=pendente)
  useEffect(() => {
    const pedidoParam = searchParams.get('pedido');
    const statusParam = searchParams.get('status');

    if (pedidoParam && orders.length > 0) {
      const found = orders.find(
        (o) => o.id === pedidoParam || o.orderNumber === pedidoParam
      );
      if (found) {
        setSelectedOrderId(found.id);
        setMode('details');
      }
    }

    if (statusParam === 'pendente') {
      setStatusFilter('Aguardando pagamento');
    } else if (statusParam === 'novo') {
      setMode('create');
    }
  }, [searchParams, orders]);

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) ?? null;

  const isMutating =
    createOrder.isPending ||
    updateOrderStatus.isPending ||
    updatePaymentStatus.isPending ||
    updateInternalNotes.isPending ||
    cancelOrder.isPending ||
    createReturn.isPending;

  const handleOpenDetails = (order: Order) => {
    setSelectedOrderId(order.id);
    setMode('details');
    setSearchParams({ pedido: order.id });
  };

  const handleBackToList = () => {
    setMode('list');
    setSelectedOrderId(null);
    setSearchParams({});
  };

  const handleCreateOrder = (payload: CreateOrderPayload) => {
    createOrder.mutate(payload, {
      onSuccess: (created) => {
        PaymentService.createTransactionForOrder({
          order: created,
          actor: 'Pedido Manual Admin',
        });
        ShippingService.createShipmentFromOrder({
          order: created,
          actor: 'Pedido Manual Admin',
        });
        showToast(
          `Pedido ${created.orderNumber} registrado com sucesso!`,
          'success'
        );
        setSelectedOrderId(created.id);
        setMode('details');
        setSearchParams({ pedido: created.id });
      },
      onError: (err) => {
        showToast(
          err instanceof Error ? err.message : 'Erro ao criar pedido.',
          'error'
        );
      },
    });
  };

  const handleUpdateOrderStatus = (
    orderId: string,
    nextStatus: OrderStatus
  ) => {
    updateOrderStatus.mutate(
      { orderId, status: nextStatus },
      {
        onSuccess: (updated) => {
          showToast(
            `Pedido ${updated.orderNumber} atualizado para "${updated.orderStatus}".`,
            'success'
          );
        },
        onError: (err) => {
          showToast(
            err instanceof Error
              ? err.message
              : 'Erro ao atualizar status do pedido.',
            'error'
          );
        },
      }
    );
  };

  const handleUpdatePaymentStatus = (
    orderId: string,
    nextPaymentStatus: PaymentStatus
  ) => {
    updatePaymentStatus.mutate(
      { orderId, paymentStatus: nextPaymentStatus },
      {
        onSuccess: (updated) => {
          showToast(
            `Pagamento de ${updated.orderNumber} marcado como "${updated.paymentStatus}".`,
            'success'
          );
        },
        onError: (err) => {
          showToast(
            err instanceof Error
              ? err.message
              : 'Erro ao atualizar pagamento.',
            'error'
          );
        },
      }
    );
  };

  const handleSaveNotes = (orderId: string, notes: string) => {
    updateInternalNotes.mutate(
      { orderId, notes },
      {
        onSuccess: () => {
          showToast('Observações internas salvas.', 'success');
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : 'Erro ao salvar notas.',
            'error'
          );
        },
      }
    );
  };

  const handleConfirmCancel = (orderId: string, reason: string) => {
    cancelOrder.mutate(
      { orderId, reason },
      {
        onSuccess: (updated) => {
          showToast(
            `Pedido ${updated.orderNumber} cancelado e estoque atualizado.`,
            'info'
          );
          setCancelTarget(null);
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : 'Erro ao cancelar pedido.',
            'error'
          );
        },
      }
    );
  };

  const handleConfirmReturn = (
    orderId: string,
    input: CreateOrderReturnInput
  ) => {
    createReturn.mutate(
      { orderId, input },
      {
        onSuccess: (updated) => {
          showToast(
            `Devolução registrada para ${updated.orderNumber}.`,
            'success'
          );
          setReturnTarget(null);
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : 'Erro ao registrar devolução.',
            'error'
          );
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      {mode === 'list' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-brand-900 text-white flex items-center justify-center shadow-xs">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950 tracking-tight">
                  Gestão de Pedidos e Vendas
                </h1>
                <p className="text-xs sm:text-sm text-stone-500">
                  Acompanhe pedidos, pagamentos, reservas de estoque, entregas e
                  vendas manuais em tempo real.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMode('create');
                setSearchParams({ status: 'novo' });
              }}
              className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Novo Pedido Manual
            </button>
          </div>

          {metrics && (
            <OrderDashboardCards
              metrics={metrics}
              activeStatusFilter={statusFilter}
              onFilterStatus={(st) => setStatusFilter(st)}
            />
          )}

          {isLoading ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-sm text-stone-500">
              Carregando pedidos...
            </div>
          ) : (
            <OrderList
              orders={orders}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onViewOrder={handleOpenDetails}
              onWhatsAppOrder={setWhatsappTarget}
              onPrintOrder={setPrintTarget}
              onCancelOrder={setCancelTarget}
            />
          )}
        </>
      )}

      {mode === 'create' && (
        <OrderCreateForm
          isSubmitting={createOrder.isPending}
          onSubmit={handleCreateOrder}
          onCancel={handleBackToList}
        />
      )}

      {mode === 'details' && selectedOrder && (
        <OrderDetailsView
          key={selectedOrder.id}
          order={selectedOrder}
          isUpdating={isMutating}
          onBack={handleBackToList}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onUpdatePaymentStatus={handleUpdatePaymentStatus}
          onSaveNotes={handleSaveNotes}
          onOpenWhatsApp={setWhatsappTarget}
          onOpenPrint={setPrintTarget}
          onOpenCancel={setCancelTarget}
          onOpenReturn={setReturnTarget}
        />
      )}

      {/* Modais */}
      <OrderWhatsAppModal
        key={whatsappTarget?.id ?? 'wa-closed'}
        order={whatsappTarget}
        onClose={() => setWhatsappTarget(null)}
      />

      <OrderPrintModal
        order={printTarget}
        onClose={() => setPrintTarget(null)}
      />

      <OrderCancelModal
        key={cancelTarget?.id ?? 'cancel-closed'}
        order={cancelTarget}
        isSubmitting={cancelOrder.isPending}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      <OrderReturnModal
        key={returnTarget?.id ?? 'return-closed'}
        order={returnTarget}
        isSubmitting={createReturn.isPending}
        onConfirm={handleConfirmReturn}
        onClose={() => setReturnTarget(null)}
      />
    </div>
  );
}
