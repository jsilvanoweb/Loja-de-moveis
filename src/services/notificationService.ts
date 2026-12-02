import type {
  DeliveryNotifyEventKey,
  MessageHistoryRecord,
  OrderNotifyEventKey,
  PaymentNotifyEventKey,
  TransactionalNotificationRule,
} from '../types/whatsapp';
import { orderRepository } from './orderRepository';
import { PaymentService } from './paymentService';
import { ShippingService } from './shippingService';
import {
  readWhatsAppBundle,
  writeWhatsAppBundle,
} from './whatsappStorage';

export const NotificationService = {
  getRulesBundle() {
    const bundle = readWhatsAppBundle();
    return {
      orderNotifications: bundle.orderNotifications,
      paymentNotifications: bundle.paymentNotifications,
      deliveryNotifications: bundle.deliveryNotifications,
    };
  },

  saveOrderRules(rules: TransactionalNotificationRule<OrderNotifyEventKey>[]) {
    const bundle = readWhatsAppBundle();
    writeWhatsAppBundle({ ...bundle, orderNotifications: rules });
    return rules;
  },

  savePaymentRules(rules: TransactionalNotificationRule<PaymentNotifyEventKey>[]) {
    const bundle = readWhatsAppBundle();
    writeWhatsAppBundle({ ...bundle, paymentNotifications: rules });
    return rules;
  },

  saveDeliveryRules(rules: TransactionalNotificationRule<DeliveryNotifyEventKey>[]) {
    const bundle = readWhatsAppBundle();
    writeWhatsAppBundle({ ...bundle, deliveryNotifications: rules });
    return rules;
  },

  /**
   * Prévia contextual usando dados reais locais dos pedidos, transações de pagamento
   * e envios logísticos (sem inventar códigos de rastreio nem confirmar pagamentos falsos).
   */
  getLiveIntegrationContextPreview() {
    const latestOrder = orderRepository.getAll()[0];
    const latestPayment = PaymentService.getTransactions()[0];
    const latestShipment = ShippingService.getShipments()[0];

    return {
      orderNumber: latestOrder?.orderNumber ?? 'Sem pedido recente',
      orderStatus: latestOrder?.orderStatus ?? 'N/D',
      paymentStatus: latestPayment?.status ?? 'N/D',
      paymentMethod: latestPayment?.methodLabel ?? 'N/D',
      shipmentCode: latestShipment?.deliveryCode ?? 'Aguardando geração',
      trackingCode:
        latestShipment?.trackingCode || 'Aguardando código real da transportadora',
      shipmentStatus: latestShipment?.status ?? 'N/D',
    };
  },

  getMessageHistory(): MessageHistoryRecord[] {
    return readWhatsAppBundle().messageHistory;
  },
};
