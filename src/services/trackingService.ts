import { STORE_CONFIG } from '../data/storeConfig';
import type { DeliveryStatus, DeliveryTimelineEvent } from '../types/shipping';
import { ShippingService } from './shippingService';

export interface PublicTrackingResult {
  deliveryCode: string;
  orderNumber: string;
  status: DeliveryStatus;
  estimatedDate: string;
  methodName: string;
  carrierOrFleet: string;
  trackingCode: string;
  destinationRegion: string;
  timeline: DeliveryTimelineEvent[];
  supportPhone: string;
  supportWhatsapp: string;
  isDemoOnly: true;
  securityNote: string;
}

export const TrackingService = {
  lookup(query: string): PublicTrackingResult | null {
    const clean = query.trim().toLowerCase().replace(/^#/, '');
    if (!clean) return null;

    const all = ShippingService.getShipments();
    const found = all.find(
      (s) =>
        s.orderNumber.replace(/^#/, '').toLowerCase() === clean ||
        s.orderNumber.toLowerCase() === `#${clean}` ||
        s.trackingCode.toLowerCase() === clean ||
        s.deliveryCode.toLowerCase() === clean
    );

    if (!found) return null;

    const addr = found.deliveryAddressSnapshot;
    const destinationRegion = addr
      ? `${addr.city}/${addr.state} (CEP ${addr.zipCode.slice(0, 5)}-***)`
      : 'Retirada na Loja Física';

    return {
      deliveryCode: found.deliveryCode,
      orderNumber: found.orderNumber,
      status: found.status,
      estimatedDate: found.scheduledDate || found.estimatedDate,
      methodName: found.methodName,
      carrierOrFleet:
        found.carrierName ||
        (found.driverName ? 'Frota Própria' : found.orderDeliveryType),
      trackingCode: found.trackingCode,
      destinationRegion,
      timeline: found.timeline,
      supportPhone: STORE_CONFIG.phone,
      supportWhatsapp: STORE_CONFIG.whatsapp,
      isDemoOnly: true,
      securityNote:
        'Consulta demonstrativa. Em produção no backend Laravel, o acesso completo exige autenticação ou token seguro do pedido.',
    };
  },
};
