import { PAYMENT_TX_STATUS_STYLES } from '../../../data/paymentConfig';
import type { PaymentTransactionStatus } from '../../../types/payment';

interface PaymentStatusProps {
  status: PaymentTransactionStatus;
}

export function PaymentStatus({ status }: PaymentStatusProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${
        PAYMENT_TX_STATUS_STYLES[status]
      }`}
    >
      {status}
    </span>
  );
}
