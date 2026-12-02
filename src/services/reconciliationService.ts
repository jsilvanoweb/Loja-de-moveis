import type { BankStatementRowDemo } from '../types/finance';
import { FinanceService } from './financeService';
import { toCents } from './installmentCalculator';
import { orderRepository } from './orderRepository';
import { PaymentService } from './paymentService';

const STATEMENT_STORAGE_KEY = 'meular_demo_fin_bank_statement_v1';

export interface ReconciliationItemView {
  id: string;
  orderNumber: string;
  paymentCode: string;
  customerName: string;
  methodLabel: string;
  orderAmountCents: number;
  paymentGrossCents: number;
  feeCents: number;
  expectedNetCents: number;
  settledInAccountCents: number;
  expectedDate: string;
  effectiveDate?: string;
  status:
    | 'Conciliado'
    | 'Aguardando liquidação'
    | 'Divergência de taxa'
    | 'Pendente de pagamento'
    | 'Estornado / Cancelado';
  divergenceNote?: string;
}

export const ReconciliationService = {
  getReconciliationMatrix(): ReconciliationItemView[] {
    const orders = orderRepository.getAll();
    const payments = PaymentService.getTransactions();
    const receivables = FinanceService.syncReceivablesWithOrdersAndPayments();
    const arByOrder = new Map(receivables.map((r) => [r.orderId, r]));

    return orders.map((order) => {
      const tx = payments.find((p) => p.orderId === order.id);
      const ar = arByOrder.get(order.id);

      const orderCents = toCents(order.total);
      const payGrossCents = tx?.chargedAmountCents ?? orderCents;
      const feeCents = tx?.feeAmountCents ?? toCents(order.financialSummary.estimatedPaymentFee);
      const netExpectedCents = Math.max(0, payGrossCents - feeCents);
      const settledCents = ar?.isSettledInAccount ? ar.receivedAmountCents : 0;

      let status: ReconciliationItemView['status'] = 'Pendente de pagamento';
      let divergenceNote: string | undefined;

      if (order.orderStatus === 'Cancelado' || order.paymentStatus === 'Reembolsado') {
        status = 'Estornado / Cancelado';
      } else if (ar?.isSettledInAccount && Math.abs(settledCents - netExpectedCents) <= 5) {
        status = 'Conciliado';
      } else if (ar?.isSettledInAccount && settledCents !== netExpectedCents) {
        status = 'Divergência de taxa';
        divergenceNote = 'Valor liquidado difere do líquido esperado após taxas.';
      } else if (order.paymentStatus === 'Aprovado' || tx?.status === 'Aprovado') {
        status = 'Aguardando liquidação';
        divergenceNote = 'Pagamento aprovado no intermediador aguardando repasse para conta.';
      }

      return {
        id: `rec-${order.id}`,
        orderNumber: order.orderNumber,
        paymentCode: tx?.transactionCode ?? 'Sem transação',
        customerName: order.customerNameSnapshot,
        methodLabel: tx?.methodLabel ?? order.paymentMethod,
        orderAmountCents: orderCents,
        paymentGrossCents: payGrossCents,
        feeCents,
        expectedNetCents: netExpectedCents,
        settledInAccountCents: settledCents,
        expectedDate: ar?.expectedSettlementDate ?? order.createdAt.slice(0, 10),
        effectiveDate: ar?.effectiveSettlementDate,
        status,
        divergenceNote,
      };
    });
  },

  getImportedStatements(): BankStatementRowDemo[] {
    try {
      const raw = localStorage.getItem(STATEMENT_STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw) as BankStatementRowDemo[];
    } catch {
      return [];
    }
  },

  importDemoCsvStatement(csvContent: string, accountId: string): BankStatementRowDemo[] {
    const lines = csvContent
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const receivables = FinanceService.syncReceivablesWithOrdersAndPayments();
    const manualTxs = FinanceService.getManualTransactions();

    const imported: BankStatementRowDemo[] = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split(/[;,]/).map((c) => c.trim().replace(/^"|"$/g, ''));
      if (cols.length < 3 || cols[0].toLowerCase().includes('data')) continue;

      const [dateRaw, desc, amountRaw] = cols;
      const numeric = Number(amountRaw.replace(',', '.'));
      if (!Number.isFinite(numeric)) continue;

      const direction: 'credit' | 'debit' = numeric >= 0 ? 'credit' : 'debit';
      const amountCents = Math.abs(Math.round(numeric * 100));

      const matchedAr =
        direction === 'credit'
          ? receivables.find(
              (r) =>
                r.netExpectedCents === amountCents || r.originalAmountCents === amountCents
            )
          : undefined;
      const matchedManual = manualTxs.find((t) => t.settledAmountCents === amountCents);

      imported.push({
        id: `stmt-${Date.now()}-${i}`,
        date: dateRaw.slice(0, 10),
        description: desc,
        amountCents,
        direction,
        accountId,
        matchedTransactionId: matchedAr?.id ?? matchedManual?.id,
        matchedPaymentCode: matchedAr?.orderNumber,
        status: matchedAr || matchedManual ? 'conciliado' : 'pendente',
        divergenceReason:
          matchedAr || matchedManual
            ? undefined
            : 'Nenhum lançamento com valor idêntico encontrado automaticamente.',
      });
    }

    const merged = [...imported, ...this.getImportedStatements()];
    try {
      localStorage.setItem(STATEMENT_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // noop
    }
    return merged;
  },

  clearImportedStatements(): void {
    try {
      localStorage.removeItem(STATEMENT_STORAGE_KEY);
    } catch {
      // noop
    }
  },
};
