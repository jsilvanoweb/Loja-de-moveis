import { useState } from 'react';
import {
  BellRing,
  CreditCard,
  PackageCheck,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { useToast } from '../../../contexts/ToastContext';
import {
  useWhatsAppMutationHelper,
  useWhatsAppNotificationsQuery,
  useWhatsAppTemplatesQuery,
} from '../../../hooks/useWhatsApp';
import { NotificationService } from '../../../services/notificationService';
import type { TransactionalNotificationRule } from '../../../types/whatsapp';

export function NotificationsSuite() {
  const { showToast } = useToast();
  const mut = useWhatsAppMutationHelper();
  const { data: bundle } = useWhatsAppNotificationsQuery();
  const { data: templates = [] } = useWhatsAppTemplatesQuery();

  const [subTab, setSubTab] = useState<'orders' | 'payments' | 'deliveries'>('orders');
  const liveContext = NotificationService.getLiveIntegrationContextPreview();

  if (!bundle) return null;

  const currentList: TransactionalNotificationRule[] =
    subTab === 'orders'
      ? bundle.orderNotifications
      : subTab === 'payments'
        ? bundle.paymentNotifications
        : bundle.deliveryNotifications;

  const saveList = (next: TransactionalNotificationRule[]) => {
    mut.mutate(
      () => {
        if (subTab === 'orders') {
          return NotificationService.saveOrderRules(
            next as typeof bundle.orderNotifications
          );
        }
        if (subTab === 'payments') {
          return NotificationService.savePaymentRules(
            next as typeof bundle.paymentNotifications
          );
        }
        return NotificationService.saveDeliveryRules(
          next as typeof bundle.deliveryNotifications
        );
      },
      {
        onSuccess: () => {
          showToast('Regra de notificação atualizada (sem disparo real).', 'success');
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
        <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-700" />
        <div>
          <strong>Preparação Transacional (Sem Envio Automático no Frontend):</strong> As
          regras abaixo respeitam o status real do pedido, do gateway de pagamento e do módulo de
          logística. Nenhum pagamento é marcado como confirmado antes do retorno do intermediador e
          nenhum código de rastreamento é inventado.
        </div>
      </div>

      {/* Sub-abas Pedidos / Pagamentos / Entregas + Prévia de Contexto Real */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setSubTab('orders')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              subTab === 'orders'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            <PackageCheck size={14} /> Pedidos ({bundle.orderNotifications.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('payments')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              subTab === 'payments'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            <CreditCard size={14} /> Pagamentos ({bundle.paymentNotifications.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('deliveries')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              subTab === 'deliveries'
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            <Truck size={14} /> Entregas e Logística ({bundle.deliveryNotifications.length})
          </button>
        </div>

        <div className="text-[11px] text-stone-600 bg-stone-50 px-3 py-2 rounded-xl border border-stone-200">
          Referência ao vivo local: Pedido <strong>#{liveContext.orderNumber}</strong> (
          {liveContext.orderStatus}) • Pgto: <strong>{liveContext.paymentStatus}</strong> •
          Rastreio: <span className="font-mono">{liveContext.trackingCode}</span>
        </div>
      </div>

      {/* Lista de Regras */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs divide-y divide-stone-100">
        {currentList.map((rule) => (
          <div key={rule.eventKey} className="p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <BellRing size={15} className="text-brand-800 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-stone-900">{rule.label}</p>
                  <p className="text-[11px] text-stone-500">{rule.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={rule.templateId}
                  onChange={(e) =>
                    saveList(
                      currentList.map((r) =>
                        r.eventKey === rule.eventKey
                          ? { ...r, templateId: e.target.value }
                          : r
                      )
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px] font-mono"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.internalName}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    saveList(
                      currentList.map((r) =>
                        r.eventKey === rule.eventKey ? { ...r, enabled: !r.enabled } : r
                      )
                    )
                  }
                  className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                    rule.enabled
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {rule.enabled ? 'Ativa' : 'Pausada'}
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={rule.customMessagePreview}
                onChange={(e) => {
                  const val = e.target.value;
                  saveList(
                    currentList.map((r) =>
                      r.eventKey === rule.eventKey
                        ? { ...r, customMessagePreview: val }
                        : r
                    )
                  );
                }}
                className="flex-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 text-stone-700"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
