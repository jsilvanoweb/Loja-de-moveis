import { INITIAL_PAYMENT_GATEWAYS } from '../data/paymentConfig';
import type {
  GatewayEnvironmentMode,
  PaymentGatewayConfig,
  PaymentGatewayId,
} from '../types/payment';

const GATEWAYS_STORAGE_KEY = 'meular_demo_payment_gateways_v1';

function readGateways(): PaymentGatewayConfig[] {
  try {
    const raw = localStorage.getItem(GATEWAYS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        GATEWAYS_STORAGE_KEY,
        JSON.stringify(INITIAL_PAYMENT_GATEWAYS)
      );
      return [...INITIAL_PAYMENT_GATEWAYS];
    }
    const parsed = JSON.parse(raw) as PaymentGatewayConfig[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [...INITIAL_PAYMENT_GATEWAYS];
  } catch {
    return [...INITIAL_PAYMENT_GATEWAYS];
  }
}

function writeGateways(list: PaymentGatewayConfig[]): void {
  try {
    localStorage.setItem(GATEWAYS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export const PaymentGatewayService = {
  getAll(): PaymentGatewayConfig[] {
    return readGateways();
  },

  getById(id: PaymentGatewayId): PaymentGatewayConfig | undefined {
    return readGateways().find((g) => g.id === id);
  },

  updateConfig(
    id: PaymentGatewayId,
    updates: {
      environment?: GatewayEnvironmentMode;
      activeInDemo?: boolean;
      notes?: string;
    }
  ): PaymentGatewayConfig {
    const list = readGateways();
    const target = list.find((g) => g.id === id);
    if (!target) {
      throw new Error('Intermediador de pagamento não encontrado.');
    }

    // Segurança: nunca permitir marcar como conectado em produção pelo frontend
    const updated: PaymentGatewayConfig = {
      ...target,
      environment: updates.environment ?? target.environment,
      activeInDemo:
        updates.activeInDemo !== undefined
          ? updates.activeInDemo
          : target.activeInDemo,
      notes: updates.notes !== undefined ? updates.notes.trim() : target.notes,
      connectionStatus:
        target.id === 'other_future'
          ? 'configured_backend_pending'
          : 'not_connected_demo',
    };

    writeGateways(list.map((g) => (g.id === id ? updated : g)));
    return updated;
  },

  resetDefaults(): PaymentGatewayConfig[] {
    writeGateways(INITIAL_PAYMENT_GATEWAYS);
    return [...INITIAL_PAYMENT_GATEWAYS];
  },
};
