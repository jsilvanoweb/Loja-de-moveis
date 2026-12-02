import {
  INITIAL_ACCOUNTS_PAYABLE,
  INITIAL_ACCOUNTS_TRANSFERS,
  INITIAL_BUDGET_CONFIG,
  INITIAL_CASH_REGISTER_SESSIONS,
  INITIAL_COST_CENTERS,
  INITIAL_FINANCE_AUDIT_LOG,
  INITIAL_FINANCIAL_ACCOUNTS,
  INITIAL_FINANCIAL_CATEGORIES,
  INITIAL_FINANCIAL_SETTINGS,
  INITIAL_MANUAL_TRANSACTIONS,
  INITIAL_RECURRING_RULES,
} from '../data/financeSeed';
import type {
  AccountPayableRecord,
  AccountReceivableRecord,
  AccountTransferRecord,
  CashRegisterMovement,
  CashRegisterSession,
  CostCenter,
  CostCenterSplit,
  DreLineItem,
  FinanceAuditLogEntry,
  FinanceDashboardMetrics,
  FinanceDateRange,
  FinancePeriodPreset,
  FinancialAccount,
  FinancialAlertItem,
  FinancialBudgetConfig,
  FinancialCategory,
  FinancialSettingsConfig,
  FinancialTransaction,
  InstallmentPreviewLine,
  ProductProfitabilityRow,
  RecurringRule,
} from '../types/finance';
import type { Order } from '../types/order';
import type { PaymentTransaction } from '../types/payment';
import { formatCentsBRL, toCents } from './installmentCalculator';
import { inventoryRepository } from './inventoryRepository';
import { orderRepository } from './orderRepository';
import { PaymentService } from './paymentService';
import { productRepository } from './productRepository';
import { ShippingService } from './shippingService';

const KEYS = {
  accounts: 'meular_demo_fin_accounts_v1',
  categories: 'meular_demo_fin_categories_v1',
  costCenters: 'meular_demo_fin_cost_centers_v1',
  transactions: 'meular_demo_fin_transactions_v1',
  payables: 'meular_demo_fin_payables_v1',
  receivables: 'meular_demo_fin_receivables_v1',
  transfers: 'meular_demo_fin_transfers_v1',
  cashSessions: 'meular_demo_fin_cash_sessions_v1',
  recurring: 'meular_demo_fin_recurring_v1',
  budget: 'meular_demo_fin_budget_v1',
  settings: 'meular_demo_fin_settings_v1',
  audit: 'meular_demo_fin_audit_v1',
};

export const FINANCE_UPDATED_EVENT = 'meular:finance-updated';

function emitFinanceUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FINANCE_UPDATED_EVENT));
  }
}

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const cloned = structuredClone(fallback);
      localStorage.setItem(key, JSON.stringify(cloned));
      return cloned;
    }
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(fallback);
  }
}

function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // noop
  }
  emitFinanceUpdated();
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowDateTimeIso(): string {
  return new Date().toISOString().slice(0, 19);
}

function addDaysIso(baseDate: string, days: number): string {
  const dt = new Date(`${baseDate.slice(0, 10)}T12:00:00`);
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function resolveDateRangeFromPreset(
  preset: FinancePeriodPreset,
  customStart?: string,
  customEnd?: string
): FinanceDateRange {
  const today = todayIso();
  const now = new Date(`${today}T12:00:00`);

  switch (preset) {
    case 'today':
      return { preset, startDate: today, endDate: today };
    case 'yesterday': {
      const y = addDaysIso(today, -1);
      return { preset, startDate: y, endDate: y };
    }
    case '7d':
      return { preset, startDate: addDaysIso(today, -6), endDate: today };
    case '30d':
      return { preset, startDate: addDaysIso(today, -29), endDate: today };
    case 'this_month': {
      const start = `${today.slice(0, 7)}-01`;
      const endDt = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return { preset, startDate: start, endDate: endDt.toISOString().slice(0, 10) };
    }
    case 'last_month': {
      const firstLast = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endLast = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        preset,
        startDate: firstLast.toISOString().slice(0, 10),
        endDate: endLast.toISOString().slice(0, 10),
      };
    }
    case 'this_quarter': {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      const startQ = new Date(now.getFullYear(), qMonth, 1);
      const endQ = new Date(now.getFullYear(), qMonth + 3, 0);
      return {
        preset,
        startDate: startQ.toISOString().slice(0, 10),
        endDate: endQ.toISOString().slice(0, 10),
      };
    }
    case 'this_year':
      return {
        preset,
        startDate: `${now.getFullYear()}-01-01`,
        endDate: `${now.getFullYear()}-12-31`,
      };
    case 'custom':
    default:
      return {
        preset: 'custom',
        startDate: customStart || addDaysIso(today, -29),
        endDate: customEnd || today,
      };
  }
}

export function isDateWithinRange(dateStr: string | undefined, range: FinanceDateRange): boolean {
  if (!dateStr) return false;
  const d = dateStr.slice(0, 10);
  return d >= range.startDate && d <= range.endDate;
}

function addAuditLog(entry: Omit<FinanceAuditLogEntry, 'id' | 'timestamp'>): void {
  const list = readStore<FinanceAuditLogEntry[]>(KEYS.audit, INITIAL_FINANCE_AUDIT_LOG);
  const full: FinanceAuditLogEntry = {
    id: `faud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    timestamp: nowDateTimeIso(),
    ...entry,
  };
  writeStore(KEYS.audit, [full, ...list].slice(0, 200));
}

function buildReceivableFromOrderAndTx(
  order: Order,
  tx: PaymentTransaction | undefined,
  accounts: FinancialAccount[]
): AccountReceivableRecord {
  const createdDate = order.createdAt.slice(0, 10);
  const methodCode = tx?.methodCode ?? mapOrderMethod(order.paymentMethod);
  const isCardOrGateway = methodCode === 'credit_card' || methodCode === 'debit_card';
  const grossCents = tx?.chargedAmountCents ?? toCents(order.total);
  const feeCents = tx?.feeAmountCents ?? toCents(order.financialSummary.estimatedPaymentFee);
  const netExpectedCents = Math.max(0, grossCents - feeCents);

  const isApproved =
    order.paymentStatus === 'Aprovado' ||
    tx?.status === 'Aprovado';
  const isCancelledOrRefunded =
    order.orderStatus === 'Cancelado' ||
    order.paymentStatus === 'Reembolsado' ||
    tx?.status === 'Reembolsado' ||
    tx?.status === 'Cancelado';

  const gatewayAccount =
    accounts.find((a) => a.id === 'acc-gateway-mp') ?? accounts[0];
  const checkingAccount =
    accounts.find((a) => a.id === 'acc-checking-main') ?? accounts[0];

  const expectedSettlementDate = isCardOrGateway
    ? addDaysIso(createdDate, 14)
    : addDaysIso(createdDate, methodCode === 'boleto' ? 2 : 0);

  // Regra estrita: pagamento aprovado no cartão aguarda liquidação do intermediador antes de virar dinheiro disponível!
  const isInstantSettled = isApproved && !isCardOrGateway;
  const targetAccount = isCardOrGateway ? gatewayAccount : checkingAccount;

  let status: AccountReceivableRecord['status'] = 'Pendente';
  if (isCancelledOrRefunded) {
    status = order.paymentStatus === 'Reembolsado' ? 'Estornado' : 'Cancelado';
  } else if (isInstantSettled) {
    status = 'Recebido';
  } else if (isApproved && isCardOrGateway) {
    status = 'Aguardando liquidação';
  } else if (createdDate < todayIso() && order.paymentStatus === 'Pendente') {
    status = 'Vencido';
  }

  const receivedCents = isInstantSettled
    ? netExpectedCents
    : isApproved
      ? netExpectedCents
      : 0;
  const refundedCents = tx?.refundedAmountCents ?? 0;

  return {
    id: `ar-${order.id}`,
    idempotencyKey: `ar:order:${order.id}`,
    description: `Pedido ${order.orderNumber} — ${order.customerNameSnapshot}`,
    customerId: order.customerId,
    customerName: order.customerNameSnapshot,
    orderId: order.id,
    orderNumber: order.orderNumber,
    paymentTransactionId: tx?.id,
    categoryId: 'fcat-inc-sales',
    categoryName: 'Vendas de produtos',
    accountId: targetAccount.id,
    methodCode,
    methodLabel: tx?.methodLabel ?? order.paymentMethod,
    competenceDate: createdDate,
    dueDate: createdDate,
    expectedSettlementDate,
    effectiveSettlementDate: isInstantSettled
      ? (tx?.approvedAt ?? order.createdAt).slice(0, 10)
      : undefined,
    originalAmountCents: grossCents,
    receivedAmountCents: isInstantSettled ? receivedCents : 0,
    pendingAmountCents: isCancelledOrRefunded
      ? 0
      : isInstantSettled
        ? 0
        : netExpectedCents,
    discountCents: tx?.discountCents ?? toCents(order.discountAmount),
    interestCents: 0,
    feeCents,
    netExpectedCents,
    refundedCents,
    isSettledInAccount: isInstantSettled,
    status,
    history: isInstantSettled
      ? [
          {
            id: `set-ar-${order.id}`,
            date: (tx?.approvedAt ?? order.createdAt).slice(0, 10),
            amountCents: netExpectedCents,
            discountCents: tx?.discountCents ?? 0,
            interestCents: 0,
            penaltyCents: 0,
            accountId: targetAccount.id,
            accountName: targetAccount.name,
            methodLabel: tx?.methodLabel ?? order.paymentMethod,
            actor: 'Integração Pagamentos (Demo)',
            notes: tx ? `Transação ${tx.transactionCode}` : `Pedido ${order.orderNumber}`,
            createdAt: tx?.approvedAt ?? order.createdAt,
          },
        ]
      : [],
    createdAt: order.createdAt,
  };
}

function mapOrderMethod(method: Order['paymentMethod']): AccountReceivableRecord['methodCode'] {
  if (method === 'Pix') return 'pix';
  if (method === 'Cartão de crédito') return 'credit_card';
  if (method === 'Cartão de débito') return 'debit_card';
  if (method === 'Boleto') return 'boleto';
  return 'outro';
}

export const FinanceService = {
  // === SINCRONIZAÇÃO IDEMPOTENTE COM PEDIDOS & PAGAMENTOS ===
  syncReceivablesWithOrdersAndPayments(): AccountReceivableRecord[] {
    const accounts = this.getAccounts();
    const orders = orderRepository.getAll();
    const payments = PaymentService.getTransactions();
    const stored = readStore<AccountReceivableRecord[]>(KEYS.receivables, []);

    const byKey = new Map(stored.map((r) => [r.idempotencyKey, r]));
    let changed = false;

    for (const order of orders) {
      const tx = payments.find((p) => p.orderId === order.id);
      const key = `ar:order:${order.id}`;
      const existing = byKey.get(key);

      if (!existing) {
        const built = buildReceivableFromOrderAndTx(order, tx, accounts);
        byKey.set(key, built);
        changed = true;
      } else if (existing.history.length === 0) {
        // Atualiza apenas se ainda não recebeu baixa manual própria, preservando histórico manual
        const fresh = buildReceivableFromOrderAndTx(order, tx, accounts);
        if (
          fresh.status !== existing.status ||
          fresh.feeCents !== existing.feeCents
        ) {
          byKey.set(key, { ...fresh, id: existing.id });
          changed = true;
        }
      }
    }

    const result = Array.from(byKey.values()).sort((a, b) =>
      b.competenceDate.localeCompare(a.competenceDate)
    );
    if (changed || stored.length === 0) {
      writeStore(KEYS.receivables, result);
    }
    return result;
  },

  // === CONTAS FINANCEIRAS & SALDOS ===
  getAccounts(): FinancialAccount[] {
    return readStore<FinancialAccount[]>(KEYS.accounts, INITIAL_FINANCIAL_ACCOUNTS);
  },

  saveAccount(account: FinancialAccount): FinancialAccount {
    const list = this.getAccounts();
    const idx = list.findIndex((a) => a.id === account.id);
    if (idx >= 0) {
      addAuditLog({
        actor: 'Admin Financeiro (Demo)',
        actionType: 'ACCOUNT_UPDATE',
        entityType: 'Conta Financeira',
        entityId: account.id,
        previousValueSummary: list[idx].name,
        newValueSummary: `${account.name} (${account.status})`,
      });
      list[idx] = account;
    } else {
      list.push(account);
      addAuditLog({
        actor: 'Admin Financeiro (Demo)',
        actionType: 'ACCOUNT_CREATE',
        entityType: 'Conta Financeira',
        entityId: account.id,
        newValueSummary: `${account.name} — Saldo inicial ${formatCentsBRL(account.initialBalanceCents)}`,
      });
    }
    writeStore(KEYS.accounts, list);
    return account;
  },

  getAccountBalanceCents(accountId: string): number {
    const account = this.getAccounts().find((a) => a.id === accountId);
    if (!account) return 0;

    let balance = account.initialBalanceCents;
    const txs = this.getManualTransactions();
    for (const tx of txs) {
      if (tx.accountId !== accountId) continue;
      if (tx.status !== 'pago_recebido' && tx.status !== 'parcial') continue;
      if (tx.type === 'income' || tx.type === 'transfer_in') {
        balance += tx.settledAmountCents;
      } else if (tx.type === 'expense' || tx.type === 'transfer_out' || tx.type === 'reversal') {
        balance -= tx.settledAmountCents;
      }
    }

    // Recebimentos efetivamente liquidados em conta
    const receivables = this.syncReceivablesWithOrdersAndPayments();
    for (const ar of receivables) {
      for (const h of ar.history) {
        if (h.accountId === accountId) {
          balance += h.amountCents;
        }
      }
    }

    // Baixas efetivas de Contas a Pagar
    const payables = this.getPayables();
    for (const ap of payables) {
      for (const h of ap.history) {
        if (h.accountId === accountId) {
          balance -= h.amountCents;
        }
      }
    }

    return balance;
  },

  getConsolidatedAvailableBalanceCents(): number {
    return this.getAccounts()
      .filter((a) => a.status === 'active')
      .reduce((acc, a) => acc + this.getAccountBalanceCents(a.id), 0);
  },

  // === CATEGORIAS & CENTROS DE CUSTO ===
  getCategories(): FinancialCategory[] {
    return readStore<FinancialCategory[]>(
      KEYS.categories,
      INITIAL_FINANCIAL_CATEGORIES
    );
  },

  saveCategory(cat: FinancialCategory): FinancialCategory {
    const list = this.getCategories();
    const idx = list.findIndex((c) => c.id === cat.id);
    if (idx >= 0) list[idx] = cat;
    else list.push(cat);
    writeStore(KEYS.categories, list);
    return cat;
  },

  getCostCenters(): CostCenter[] {
    return readStore<CostCenter[]>(KEYS.costCenters, INITIAL_COST_CENTERS);
  },

  saveCostCenter(cc: CostCenter): CostCenter {
    const list = this.getCostCenters();
    const idx = list.findIndex((c) => c.id === cc.id);
    if (idx >= 0) list[idx] = cc;
    else list.push(cc);
    writeStore(KEYS.costCenters, list);
    return cc;
  },

  validateCostCenterSplits(
    totalCents: number,
    splits: CostCenterSplit[] | undefined
  ): void {
    if (!splits || splits.length === 0) return;
    const sum = splits.reduce((acc, s) => acc + s.amountCents, 0);
    if (sum !== totalCents) {
      throw new Error(
        `O rateio entre centros de custo (${formatCentsBRL(sum)}) deve corresponder exatamente ao valor total (${formatCentsBRL(totalCents)}).`
      );
    }
  },

  // === TRANSAÇÕES MANUAIS (RECEITAS / DESPESAS) ===
  getManualTransactions(): FinancialTransaction[] {
    return readStore<FinancialTransaction[]>(
      KEYS.transactions,
      INITIAL_MANUAL_TRANSACTIONS
    ).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  },

  createManualTransaction(
    input: Omit<FinancialTransaction, 'id' | 'idempotencyKey' | 'createdAt'>
  ): FinancialTransaction {
    this.validateCostCenterSplits(input.netAmountCents, input.costCenterSplits);
    const list = this.getManualTransactions();
    const key = `manual:${input.type}:${input.description.trim().toLowerCase()}:${input.dueDate}:${input.grossAmountCents}`;
    if (
      list.some(
        (t) =>
          t.idempotencyKey === key &&
          Math.abs(Date.now() - new Date(t.createdAt).getTime()) < 5000
      )
    ) {
      throw new Error('Lançamento idêntico detectado há poucos segundos. Operação bloqueada para evitar duplicidade.');
    }

    const record: FinancialTransaction = {
      ...input,
      id: `ftx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      idempotencyKey: `${key}:${Date.now()}`,
      createdAt: nowDateTimeIso(),
    };

    writeStore(KEYS.transactions, [record, ...list]);
    addAuditLog({
      actor: input.createdBy,
      actionType: input.type === 'income' ? 'INCOME_CREATE' : 'EXPENSE_CREATE',
      entityType: input.type === 'income' ? 'Receita' : 'Despesa',
      entityId: record.id,
      newValueSummary: `${record.description} (${formatCentsBRL(record.netAmountCents)})`,
    });
    return record;
  },

  // === CONTAS A PAGAR ===
  getPayables(): AccountPayableRecord[] {
    const today = todayIso();
    return readStore<AccountPayableRecord[]>(
      KEYS.payables,
      INITIAL_ACCOUNTS_PAYABLE
    )
      .map((ap) => {
        if (
          (ap.status === 'Pendente' || ap.status === 'Parcial' || ap.status === 'Renegociada') &&
          ap.dueDate < today &&
          ap.pendingAmountCents > 0
        ) {
          return { ...ap, status: 'Vencida' as const };
        }
        return ap;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  },

  savePayable(ap: AccountPayableRecord): AccountPayableRecord {
    const list = readStore<AccountPayableRecord[]>(
      KEYS.payables,
      INITIAL_ACCOUNTS_PAYABLE
    );
    const idx = list.findIndex((item) => item.id === ap.id);
    if (idx >= 0) {
      list[idx] = ap;
    } else {
      list.unshift(ap);
      addAuditLog({
        actor: ap.createdBy,
        actionType: 'AP_CREATE',
        entityType: 'Conta a Pagar',
        entityId: ap.id,
        newValueSummary: `${ap.description} (${formatCentsBRL(ap.originalAmountCents)})`,
      });
    }
    writeStore(KEYS.payables, list);
    return ap;
  },

  settlePayable(params: {
    payableId: string;
    principalPaymentCents: number;
    discountCents?: number;
    interestCents?: number;
    penaltyCents?: number;
    accountId: string;
    date: string;
    methodLabel: string;
    actor: string;
    notes?: string;
    allowAdvanceOverpay?: boolean;
  }): AccountPayableRecord {
    const list = this.getPayables();
    const target = list.find((a) => a.id === params.payableId);
    if (!target) throw new Error('Conta a pagar não encontrada.');
    if (target.status === 'Cancelada' || target.status === 'Paga') {
      throw new Error('Esta conta já está quitada ou cancelada.');
    }

    const discount = Math.max(0, params.discountCents ?? 0);
    const interest = Math.max(0, params.interestCents ?? 0);
    const penalty = Math.max(0, params.penaltyCents ?? 0);

    if (
      params.principalPaymentCents > target.pendingAmountCents + discount &&
      !params.allowAdvanceOverpay
    ) {
      throw new Error(
        `O valor informado (${formatCentsBRL(params.principalPaymentCents)}) supera o saldo pendente (${formatCentsBRL(target.pendingAmountCents)}). Marque explicitamente como adiantamento ou corrija o valor.`
      );
    }

    const cashOutCents = Math.max(
      0,
      params.principalPaymentCents - discount + interest + penalty
    );
    const account = this.getAccounts().find((a) => a.id === params.accountId);
    if (!account) throw new Error('Conta financeira de pagamento inválida.');

    const newPaid = target.paidAmountCents + params.principalPaymentCents;
    const newPending = Math.max(
      0,
      target.pendingAmountCents - params.principalPaymentCents
    );

    const updated: AccountPayableRecord = {
      ...target,
      paidAmountCents: newPaid,
      pendingAmountCents: newPending,
      discountCents: target.discountCents + discount,
      interestCents: target.interestCents + interest,
      penaltyCents: target.penaltyCents + penalty,
      status: newPending === 0 ? 'Paga' : 'Parcial',
      history: [
        {
          id: `set-ap-${Date.now()}`,
          date: params.date,
          amountCents: cashOutCents,
          discountCents: discount,
          interestCents: interest,
          penaltyCents: penalty,
          accountId: account.id,
          accountName: account.name,
          methodLabel: params.methodLabel,
          actor: params.actor,
          notes: params.notes,
          isAdvance: params.allowAdvanceOverpay,
          createdAt: nowDateTimeIso(),
        },
        ...target.history,
      ],
    };

    const nextList = list.map((item) => (item.id === updated.id ? updated : item));
    writeStore(KEYS.payables, nextList);
    addAuditLog({
      actor: params.actor,
      actionType: 'AP_SETTLE',
      entityType: 'Conta a Pagar',
      entityId: updated.id,
      previousValueSummary: `Pendente ${formatCentsBRL(target.pendingAmountCents)}`,
      newValueSummary: `Baixa ${formatCentsBRL(cashOutCents)} • Saldo ${formatCentsBRL(newPending)}`,
      reason: params.notes,
    });
    return updated;
  },

  renegotiatePayable(
    payableId: string,
    newDueDate: string,
    reason: string,
    actor: string
  ): AccountPayableRecord {
    const list = this.getPayables();
    const target = list.find((a) => a.id === payableId);
    if (!target) throw new Error('Conta não encontrada.');
    const updated: AccountPayableRecord = {
      ...target,
      dueDate: newDueDate,
      status: 'Renegociada',
      notes: `${target.notes ? `${target.notes}\n` : ''}Renegociado para ${newDueDate}: ${reason}`,
    };
    writeStore(
      KEYS.payables,
      list.map((a) => (a.id === payableId ? updated : a))
    );
    addAuditLog({
      actor,
      actionType: 'AP_RENEGOTIATE',
      entityType: 'Conta a Pagar',
      entityId: payableId,
      previousValueSummary: `Vencimento ${target.dueDate}`,
      newValueSummary: `Novo vencimento ${newDueDate}`,
      reason,
    });
    return updated;
  },

  cancelPayable(payableId: string, reason: string, actor: string): void {
    const list = this.getPayables();
    const target = list.find((a) => a.id === payableId);
    if (!target) return;
    if (target.paidAmountCents > 0) {
      throw new Error(
        'Não é possível cancelar uma conta que já possui pagamentos parciais registrados.'
      );
    }
    const updated: AccountPayableRecord = {
      ...target,
      status: 'Cancelada',
      pendingAmountCents: 0,
      notes: `${target.notes ? `${target.notes}\n` : ''}Cancelada: ${reason}`,
    };
    writeStore(
      KEYS.payables,
      list.map((a) => (a.id === payableId ? updated : a))
    );
    addAuditLog({
      actor,
      actionType: 'AP_CANCEL',
      entityType: 'Conta a Pagar',
      entityId: payableId,
      newValueSummary: 'Cancelada',
      reason,
    });
  },

  // === PARCELAMENTO EXATO EM CENTAVOS ===
  buildInstallmentPreview(params: {
    totalAmountCents: number;
    downPaymentCents: number;
    installmentsCount: number;
    firstDueDate: string;
    intervalDays: number;
    interestPercent: number;
    discountPercent: number;
  }): { finalTotalCents: number; lines: InstallmentPreviewLine[] } {
    const base = Math.max(0, Math.round(params.totalAmountCents));
    const discount = Math.round((base * Math.max(0, params.discountPercent)) / 100);
    const afterDiscount = Math.max(0, base - discount);
    const interest = Math.round(
      (afterDiscount * Math.max(0, params.interestPercent)) / 100
    );
    const finalTotalCents = afterDiscount + interest;
    const downPayment = Math.min(finalTotalCents, Math.max(0, Math.round(params.downPaymentCents)));
    const financed = finalTotalCents - downPayment;

    const count = Math.max(1, Math.round(params.installmentsCount));
    const perInstallment = Math.floor(financed / count);
    const remainder = financed - perInstallment * count;

    const lines: InstallmentPreviewLine[] = [];
    if (downPayment > 0) {
      lines.push({
        number: 0,
        totalCount: count,
        dueDate: todayIso(),
        amountCents: downPayment,
      });
    }

    for (let i = 1; i <= count; i++) {
      const amountCents = i === count ? perInstallment + remainder : perInstallment;
      lines.push({
        number: i,
        totalCount: count,
        dueDate: addDaysIso(params.firstDueDate, (i - 1) * Math.max(1, params.intervalDays)),
        amountCents,
      });
    }

    return { finalTotalCents, lines };
  },

  createPayableInstallmentPlan(params: {
    baseDescription: string;
    categoryId: string;
    supplierId?: string;
    supplierName?: string;
    costCenterId: string;
    accountId: string;
    totalAmountCents: number;
    downPaymentCents: number;
    installmentsCount: number;
    firstDueDate: string;
    intervalDays: number;
    interestPercent: number;
    discountPercent: number;
    actor: string;
  }): AccountPayableRecord[] {
    const { lines } = this.buildInstallmentPreview(params);
    const categories = this.getCategories();
    const cat = categories.find((c) => c.id === params.categoryId);
    const groupId = `plan-${Date.now()}`;
    const existing = readStore<AccountPayableRecord[]>(
      KEYS.payables,
      INITIAL_ACCOUNTS_PAYABLE
    );

    const created: AccountPayableRecord[] = lines.map((line) => ({
      id: `ap-${groupId}-${line.number}`,
      idempotencyKey: `ap:plan:${groupId}:${line.number}`,
      description:
        line.number === 0
          ? `${params.baseDescription} (Entrada)`
          : `${params.baseDescription} (${line.number}/${line.totalCount})`,
      categoryId: params.categoryId,
      categoryName: cat?.name ?? 'Outras despesas',
      supplierId: params.supplierId,
      supplierName: params.supplierName,
      costCenterId: params.costCenterId,
      accountId: params.accountId,
      installmentGroupId: groupId,
      installmentNumber: line.number,
      installmentTotal: line.totalCount,
      competenceDate: params.firstDueDate,
      issueDate: todayIso(),
      dueDate: line.dueDate,
      originalAmountCents: line.amountCents,
      paidAmountCents: 0,
      pendingAmountCents: line.amountCents,
      discountCents: 0,
      interestCents: 0,
      penaltyCents: 0,
      status: line.number === 0 ? 'Pendente' : 'Parcelada',
      history: [],
      createdBy: params.actor,
      createdAt: nowDateTimeIso(),
    }));

    writeStore(KEYS.payables, [...created, ...existing]);
    addAuditLog({
      actor: params.actor,
      actionType: 'AP_INSTALLMENT_PLAN',
      entityType: 'Parcelamento',
      entityId: groupId,
      newValueSummary: `${created.length} títulos gerados — ${params.baseDescription}`,
    });
    return created;
  },

  // === CONTAS A RECEBER & ESTORNOS ===
  settleReceivable(params: {
    receivableId: string;
    receivedNetCents: number;
    discountCents?: number;
    interestCents?: number;
    accountId: string;
    date: string;
    methodLabel: string;
    actor: string;
    notes?: string;
  }): AccountReceivableRecord {
    const list = this.syncReceivablesWithOrdersAndPayments();
    const target = list.find((r) => r.id === params.receivableId);
    if (!target) throw new Error('Conta a receber não encontrada.');

    const account = this.getAccounts().find((a) => a.id === params.accountId);
    if (!account) throw new Error('Conta de destino inválida.');

    const nextReceived = target.receivedAmountCents + params.receivedNetCents;
    const nextPending = Math.max(
      0,
      target.pendingAmountCents - params.receivedNetCents
    );

    const updated: AccountReceivableRecord = {
      ...target,
      receivedAmountCents: nextReceived,
      pendingAmountCents: nextPending,
      discountCents: target.discountCents + (params.discountCents ?? 0),
      interestCents: target.interestCents + (params.interestCents ?? 0),
      isSettledInAccount: true,
      effectiveSettlementDate: params.date,
      status: nextPending === 0 ? 'Recebido' : 'Parcial',
      history: [
        {
          id: `set-ar-${Date.now()}`,
          date: params.date,
          amountCents: params.receivedNetCents,
          discountCents: params.discountCents ?? 0,
          interestCents: params.interestCents ?? 0,
          penaltyCents: 0,
          accountId: account.id,
          accountName: account.name,
          methodLabel: params.methodLabel,
          actor: params.actor,
          notes: params.notes,
          createdAt: nowDateTimeIso(),
        },
        ...target.history,
      ],
    };

    writeStore(
      KEYS.receivables,
      list.map((r) => (r.id === updated.id ? updated : r))
    );
    addAuditLog({
      actor: params.actor,
      actionType: 'AR_SETTLE',
      entityType: 'Conta a Receber',
      entityId: updated.id,
      previousValueSummary: `Pendente ${formatCentsBRL(target.pendingAmountCents)}`,
      newValueSummary: `Recebido ${formatCentsBRL(params.receivedNetCents)}`,
      reason: params.notes,
    });
    return updated;
  },

  registerReceivableReversal(params: {
    receivableId: string;
    reversalType: 'total' | 'parcial' | 'contestacao';
    amountCents: number;
    accountId: string;
    reason: string;
    actor: string;
  }): AccountReceivableRecord {
    const list = this.syncReceivablesWithOrdersAndPayments();
    const target = list.find((r) => r.id === params.receivableId);
    if (!target) throw new Error('Recebível não encontrado.');

    const account = this.getAccounts().find((a) => a.id === params.accountId);
    if (!account) throw new Error('Conta financeira inválida.');

    // Nunca exclui o lançamento original: cria movimento de reversão explícito!
    const reversalTx: Omit<FinancialTransaction, 'id' | 'idempotencyKey' | 'createdAt'> = {
      type: 'reversal',
      description: `Estorno (${params.reversalType}) — ${target.description}`,
      categoryId: 'fcat-inc-sales',
      categoryName: 'Vendas de produtos',
      accountId: account.id,
      accountName: account.name,
      costCenterId: 'cc-comercial',
      customerId: target.customerId,
      customerName: target.customerName,
      orderId: target.orderId,
      orderNumber: target.orderNumber,
      parentTransactionId: target.id,
      paymentMethodCode: target.methodCode,
      paymentMethodLabel: target.methodLabel,
      competenceDate: todayIso(),
      dueDate: todayIso(),
      settlementDate: todayIso(),
      grossAmountCents: params.amountCents,
      discountCents: 0,
      interestCents: 0,
      penaltyCents: 0,
      feeCents: 0,
      netAmountCents: params.amountCents,
      settledAmountCents: params.amountCents,
      status: 'estornado',
      origin: 'refund_reversal',
      notes: params.reason,
      reconciled: true,
      createdBy: params.actor,
    };

    this.createManualTransaction(reversalTx);

    const updated: AccountReceivableRecord = {
      ...target,
      refundedCents: target.refundedCents + params.amountCents,
      pendingAmountCents:
        params.reversalType === 'total' ? 0 : target.pendingAmountCents,
      status: params.reversalType === 'contestacao' ? 'Contestado' : 'Estornado',
      notes: `${target.notes ? `${target.notes}\n` : ''}Reversão (${params.reversalType}): ${params.reason}`,
    };

    writeStore(
      KEYS.receivables,
      list.map((r) => (r.id === updated.id ? updated : r))
    );
    return updated;
  },

  // === TRANSFERÊNCIAS ENTRE CONTAS (SEM EFEITO NO DRE) ===
  getTransfers(): AccountTransferRecord[] {
    return readStore<AccountTransferRecord[]>(
      KEYS.transfers,
      INITIAL_ACCOUNTS_TRANSFERS
    ).sort((a, b) => b.date.localeCompare(a.date));
  },

  createTransfer(params: {
    fromAccountId: string;
    toAccountId: string;
    amountCents: number;
    feeCents: number;
    date: string;
    description: string;
    notes?: string;
    actor: string;
  }): AccountTransferRecord {
    if (params.fromAccountId === params.toAccountId) {
      throw new Error('Selecione contas de origem e destino diferentes.');
    }
    if (params.amountCents <= 0) {
      throw new Error('O valor da transferência deve ser maior que zero.');
    }

    const accounts = this.getAccounts();
    const fromAcc = accounts.find((a) => a.id === params.fromAccountId);
    const toAcc = accounts.find((a) => a.id === params.toAccountId);
    if (!fromAcc || !toAcc) throw new Error('Conta financeira não encontrada.');

    const groupId = `trf-${Date.now()}`;
    const transfer: AccountTransferRecord = {
      id: `trf-rec-${Date.now()}`,
      transferGroupId: groupId,
      fromAccountId: fromAcc.id,
      fromAccountName: fromAcc.name,
      toAccountId: toAcc.id,
      toAccountName: toAcc.name,
      amountCents: params.amountCents,
      feeCents: Math.max(0, params.feeCents),
      date: params.date,
      description: params.description.trim() || `Transferência ${fromAcc.name} → ${toAcc.name}`,
      notes: params.notes,
      actor: params.actor,
      createdAt: nowDateTimeIso(),
    };

    const existingTxs = this.getManualTransactions();
    const outTx: FinancialTransaction = {
      id: `ftx-${groupId}-out`,
      idempotencyKey: `transfer:${groupId}:out`,
      type: 'transfer_out',
      description: `Transf. enviada p/ ${toAcc.name} — ${transfer.description}`,
      categoryId: 'fcat-exp-other',
      categoryName: 'Transferência Interna',
      accountId: fromAcc.id,
      accountName: fromAcc.name,
      costCenterId: 'cc-admin',
      transferGroupId: groupId,
      paymentMethodCode: 'bank_transfer',
      paymentMethodLabel: 'Transferência Entre Contas',
      competenceDate: params.date,
      dueDate: params.date,
      settlementDate: params.date,
      grossAmountCents: params.amountCents,
      discountCents: 0,
      interestCents: 0,
      penaltyCents: 0,
      feeCents: 0,
      netAmountCents: params.amountCents,
      settledAmountCents: params.amountCents,
      status: 'pago_recebido',
      origin: 'transfer',
      notes: params.notes,
      reconciled: true,
      createdBy: params.actor,
      createdAt: nowDateTimeIso(),
    };

    const inTx: FinancialTransaction = {
      ...outTx,
      id: `ftx-${groupId}-in`,
      idempotencyKey: `transfer:${groupId}:in`,
      type: 'transfer_in',
      description: `Transf. recebida de ${fromAcc.name} — ${transfer.description}`,
      accountId: toAcc.id,
      accountName: toAcc.name,
    };

    const extra: FinancialTransaction[] = [outTx, inTx];

    // Registra eventual taxa separadamente como despesa financeira
    if (params.feeCents > 0) {
      extra.push({
        id: `ftx-${groupId}-fee`,
        idempotencyKey: `transfer:${groupId}:fee`,
        type: 'expense',
        description: `Tarifa de transferência — ${transfer.description}`,
        categoryId: 'fcat-exp-fees',
        categoryName: 'Taxas financeiras',
        accountId: fromAcc.id,
        accountName: fromAcc.name,
        costCenterId: 'cc-admin',
        transferGroupId: groupId,
        paymentMethodCode: 'bank_transfer',
        paymentMethodLabel: 'Tarifa Bancária',
        competenceDate: params.date,
        dueDate: params.date,
        settlementDate: params.date,
        grossAmountCents: params.feeCents,
        discountCents: 0,
        interestCents: 0,
        penaltyCents: 0,
        feeCents: params.feeCents,
        netAmountCents: params.feeCents,
        settledAmountCents: params.feeCents,
        status: 'pago_recebido',
        origin: 'transfer',
        reconciled: true,
        createdBy: params.actor,
        createdAt: nowDateTimeIso(),
      });
    }

    writeStore(KEYS.transactions, [...extra, ...existingTxs]);
    writeStore(KEYS.transfers, [transfer, ...this.getTransfers()]);
    addAuditLog({
      actor: params.actor,
      actionType: 'ACCOUNT_TRANSFER',
      entityType: 'Transferência',
      entityId: transfer.id,
      newValueSummary: `${formatCentsBRL(params.amountCents)} de ${fromAcc.name} para ${toAcc.name}`,
    });
    return transfer;
  },

  // === CONTROLE DE CAIXA FÍSICO ===
  getCashSessions(): CashRegisterSession[] {
    return readStore<CashRegisterSession[]>(
      KEYS.cashSessions,
      INITIAL_CASH_REGISTER_SESSIONS
    ).sort((a, b) => b.openedAt.localeCompare(a.openedAt));
  },

  openCashSession(params: {
    accountId: string;
    initialBalanceCents: number;
    actor: string;
  }): CashRegisterSession {
    const sessions = this.getCashSessions();
    if (sessions.some((s) => s.accountId === params.accountId && s.status === 'open')) {
      throw new Error('Já existe um caixa aberto para esta conta física.');
    }
    const account = this.getAccounts().find((a) => a.id === params.accountId);
    if (!account) throw new Error('Conta de caixa inválida.');

    const session: CashRegisterSession = {
      id: `cash-${Date.now()}`,
      accountId: account.id,
      accountName: account.name,
      status: 'open',
      openedAt: nowDateTimeIso(),
      openedBy: params.actor,
      initialBalanceCents: params.initialBalanceCents,
      cashSalesCents: 0,
      otherIncomesCents: 0,
      suppliesCents: 0,
      expensesOutCents: 0,
      withdrawalsSangriaCents: 0,
      expectedBalanceCents: params.initialBalanceCents,
      movements: [
        {
          id: `cm-open-${Date.now()}`,
          type: 'opening',
          description: 'Abertura de caixa',
          amountCents: params.initialBalanceCents,
          direction: 'in',
          actor: params.actor,
          createdAt: nowDateTimeIso(),
        },
      ],
    };
    writeStore(KEYS.cashSessions, [session, ...sessions]);
    addAuditLog({
      actor: params.actor,
      actionType: 'CASH_OPENING',
      entityType: 'Caixa Físico',
      entityId: session.id,
      newValueSummary: `Saldo inicial ${formatCentsBRL(params.initialBalanceCents)}`,
    });
    return session;
  },

  addCashMovement(params: {
    sessionId: string;
    type: CashRegisterMovement['type'];
    description: string;
    amountCents: number;
    actor: string;
    notes?: string;
  }): CashRegisterSession {
    const sessions = this.getCashSessions();
    const target = sessions.find((s) => s.id === params.sessionId);
    if (!target) throw new Error('Sessão de caixa não encontrada.');
    if (target.status === 'closed' && params.type !== 'adjustment') {
      throw new Error(
        'Caixa já fechado não pode ser alterado. Utilize apenas um registro explícito de Ajuste com justificativa.'
      );
    }

    const direction: 'in' | 'out' =
      params.type === 'expense_out' || params.type === 'sangria' ? 'out' : 'in';

    const movement: CashRegisterMovement = {
      id: `cm-${Date.now()}`,
      type: params.type,
      description: params.description,
      amountCents: params.amountCents,
      direction,
      actor: params.actor,
      notes: params.notes,
      createdAt: nowDateTimeIso(),
    };

    let cashSalesCents = target.cashSalesCents;
    let otherIncomesCents = target.otherIncomesCents;
    let suppliesCents = target.suppliesCents;
    let expensesOutCents = target.expensesOutCents;
    let withdrawalsSangriaCents = target.withdrawalsSangriaCents;

    if (params.type === 'sale_cash') cashSalesCents += params.amountCents;
    else if (params.type === 'other_in' || params.type === 'adjustment')
      otherIncomesCents += params.amountCents;
    else if (params.type === 'suprimento') suppliesCents += params.amountCents;
    else if (params.type === 'expense_out') expensesOutCents += params.amountCents;
    else if (params.type === 'sangria') withdrawalsSangriaCents += params.amountCents;

    const expectedBalanceCents =
      target.initialBalanceCents +
      cashSalesCents +
      otherIncomesCents +
      suppliesCents -
      expensesOutCents -
      withdrawalsSangriaCents;

    const updated: CashRegisterSession = {
      ...target,
      cashSalesCents,
      otherIncomesCents,
      suppliesCents,
      expensesOutCents,
      withdrawalsSangriaCents,
      expectedBalanceCents,
      differenceCents:
        target.countedBalanceCents !== undefined
          ? target.countedBalanceCents - expectedBalanceCents
          : target.differenceCents,
      movements: [...target.movements, movement],
    };

    writeStore(
      KEYS.cashSessions,
      sessions.map((s) => (s.id === updated.id ? updated : s))
    );

    if (params.type === 'adjustment') {
      addAuditLog({
        actor: params.actor,
        actionType: 'CASH_ADJUSTMENT',
        entityType: 'Caixa Fechado',
        entityId: updated.id,
        newValueSummary: `${params.description} (${formatCentsBRL(params.amountCents)})`,
        reason: params.notes,
      });
    }
    return updated;
  },

  closeCashSession(params: {
    sessionId: string;
    countedBalanceCents: number;
    closingNotes?: string;
    actor: string;
  }): CashRegisterSession {
    const sessions = this.getCashSessions();
    const target = sessions.find((s) => s.id === params.sessionId);
    if (!target) throw new Error('Sessão de caixa não encontrada.');
    if (target.status === 'closed') {
      throw new Error('Este caixa já foi fechado.');
    }

    const differenceCents = params.countedBalanceCents - target.expectedBalanceCents;
    const updated: CashRegisterSession = {
      ...target,
      status: 'closed',
      closedAt: nowDateTimeIso(),
      closedBy: params.actor,
      countedBalanceCents: params.countedBalanceCents,
      differenceCents,
      closingNotes: params.closingNotes,
    };

    writeStore(
      KEYS.cashSessions,
      sessions.map((s) => (s.id === updated.id ? updated : s))
    );
    addAuditLog({
      actor: params.actor,
      actionType: 'CASH_CLOSING',
      entityType: 'Caixa Físico',
      entityId: updated.id,
      newValueSummary: `Esperado ${formatCentsBRL(target.expectedBalanceCents)} | Conferido ${formatCentsBRL(params.countedBalanceCents)} | Dif ${formatCentsBRL(differenceCents)}`,
      reason: params.closingNotes,
    });
    return updated;
  },

  // === RECORRÊNCIAS CONTROLADAS ===
  getRecurringRules(): RecurringRule[] {
    return readStore<RecurringRule[]>(KEYS.recurring, INITIAL_RECURRING_RULES);
  },

  saveRecurringRule(rule: RecurringRule): RecurringRule {
    const list = this.getRecurringRules();
    const idx = list.findIndex((r) => r.id === rule.id);
    if (idx >= 0) list[idx] = rule;
    else list.unshift(rule);
    writeStore(KEYS.recurring, list);
    return rule;
  },

  runRecurringRuleSimulation(ruleId: string, actor: string): FinancialTransaction {
    const rules = this.getRecurringRules();
    const rule = rules.find((r) => r.id === ruleId);
    if (!rule) throw new Error('Regra recorrente não encontrada.');

    const periodKey = rule.nextDueDate.slice(0, 7);
    if (rule.generatedPeriodKeys.includes(periodKey)) {
      throw new Error(
        `A competência ${periodKey} desta recorrência já foi gerada anteriormente.`
      );
    }

    const acc = this.getAccounts().find((a) => a.id === rule.accountId);
    const tx = this.createManualTransaction({
      type: rule.kind,
      description: `${rule.description} (Recorrência ${periodKey})`,
      categoryId: rule.categoryId,
      categoryName: rule.categoryName,
      accountId: rule.accountId,
      accountName: acc?.name ?? 'Conta Padrão',
      costCenterId: rule.costCenterId,
      supplierId: rule.supplierId,
      customerId: rule.customerId,
      paymentMethodCode: 'bank_transfer',
      paymentMethodLabel: 'Recorrência Programada',
      competenceDate: rule.nextDueDate,
      dueDate: rule.nextDueDate,
      grossAmountCents: rule.amountCents,
      discountCents: 0,
      interestCents: 0,
      penaltyCents: 0,
      feeCents: 0,
      netAmountCents: rule.amountCents,
      settledAmountCents: 0,
      status: 'previsto',
      origin: 'recurring',
      isRecurring: true,
      reconciled: false,
      createdBy: actor,
    });

    const interval =
      rule.frequency === 'weekly'
        ? 7
        : rule.frequency === 'quarterly'
          ? 90
          : rule.frequency === 'semiannual'
            ? 180
            : rule.frequency === 'annual'
              ? 365
              : rule.frequency === 'custom_days'
                ? Math.max(1, rule.customIntervalDays ?? 30)
                : 30;

    const updatedRule: RecurringRule = {
      ...rule,
      generatedPeriodKeys: [...rule.generatedPeriodKeys, periodKey],
      nextDueDate: addDaysIso(rule.nextDueDate, interval),
    };
    writeStore(
      KEYS.recurring,
      rules.map((r) => (r.id === updatedRule.id ? updatedRule : r))
    );
    return tx;
  },

  // === ORÇAMENTO, CONFIGURAÇÕES E AUDITORIA ===
  getBudgetConfig(): FinancialBudgetConfig {
    return readStore<FinancialBudgetConfig>(KEYS.budget, INITIAL_BUDGET_CONFIG);
  },

  saveBudgetConfig(budget: FinancialBudgetConfig): FinancialBudgetConfig {
    writeStore(KEYS.budget, budget);
    return budget;
  },

  getSettings(): FinancialSettingsConfig {
    return readStore<FinancialSettingsConfig>(
      KEYS.settings,
      INITIAL_FINANCIAL_SETTINGS
    );
  },

  saveSettings(settings: FinancialSettingsConfig): FinancialSettingsConfig {
    writeStore(KEYS.settings, settings);
    return settings;
  },

  getAuditLogs(): FinanceAuditLogEntry[] {
    return readStore<FinanceAuditLogEntry[]>(KEYS.audit, INITIAL_FINANCE_AUDIT_LOG);
  },

  // === INDICADORES PRINCIPAIS DO DASHBOARD FINANCEIRO ===
  getDashboardMetrics(range: FinanceDateRange): FinanceDashboardMetrics {
    const today = todayIso();
    const monthPrefix = today.slice(0, 7);

    const accounts = this.getAccounts();
    const availableBalanceCents = accounts
      .filter((a) => a.status === 'active')
      .reduce((acc, a) => acc + this.getAccountBalanceCents(a.id), 0);

    const receivables = this.syncReceivablesWithOrdersAndPayments();
    const payables = this.getPayables();
    const manualTxs = this.getManualTransactions();
    const orders = orderRepository.getAll().filter((o) => o.orderStatus !== 'Cancelado');
    const payments = PaymentService.getTransactions();

    // Pedidos no período
    const ordersInRange = orders.filter((o) => isDateWithinRange(o.createdAt, range));
    const ordersGrossCents = ordersInRange.reduce(
      (acc, o) => acc + toCents(o.subtotal + o.shippingFee + o.surcharges),
      0
    );
    const discountsInRangeCents = ordersInRange.reduce(
      (acc, o) => acc + toCents(o.discountAmount),
      0
    );
    const refundsInRangeCents = ordersInRange.reduce(
      (acc, o) =>
        acc +
        o.returns.reduce((rAcc, ret) => rAcc + toCents(ret.refundAmount), 0),
      0
    );

    const manualIncomesInRange = manualTxs.filter(
      (t) =>
        t.type === 'income' &&
        t.status !== 'cancelado' &&
        isDateWithinRange(t.competenceDate, range)
    );
    const manualIncomeCents = manualIncomesInRange.reduce(
      (acc, t) => acc + t.netAmountCents,
      0
    );

    const grossRevenueCents = ordersGrossCents + manualIncomeCents;
    const netRevenueCents = Math.max(
      0,
      grossRevenueCents - discountsInRangeCents - refundsInRangeCents
    );

    // CMV histórico preservado nos snapshots dos itens vendidos
    const cogsCents = ordersInRange.reduce(
      (acc, o) =>
        acc +
        o.items.reduce(
          (iAcc, item) => iAcc + toCents(item.unitCostSnapshot) * item.quantity,
          0
        ),
      0
    );

    // Taxas reais de pagamentos aprovados no período
    const paymentFeesCents = payments
      .filter(
        (p) =>
          p.status === 'Aprovado' &&
          isDateWithinRange(p.approvedAt ?? p.createdAt, range)
      )
      .reduce((acc, p) => acc + p.feeAmountCents, 0);

    // Recebimentos efetivos do dia e do mês (exclui vendas não liquidadas!)
    let todayReceiptsCents = 0;
    let monthReceiptsCents = 0;
    for (const ar of receivables) {
      for (const h of ar.history) {
        if (h.date === today) todayReceiptsCents += h.amountCents;
        if (h.date.startsWith(monthPrefix)) monthReceiptsCents += h.amountCents;
      }
    }
    for (const tx of manualTxs) {
      if (tx.type === 'income' && tx.status === 'pago_recebido' && tx.settlementDate) {
        if (tx.settlementDate === today) todayReceiptsCents += tx.settledAmountCents;
        if (tx.settlementDate.startsWith(monthPrefix)) {
          monthReceiptsCents += tx.settledAmountCents;
        }
      }
    }

    const accountsReceivableCents = receivables
      .filter(
        (r) =>
          r.status !== 'Cancelado' &&
          r.status !== 'Estornado' &&
          r.pendingAmountCents > 0
      )
      .reduce((acc, r) => acc + r.pendingAmountCents, 0);

    const accountsPayableCents = payables
      .filter((p) => p.status !== 'Cancelada' && p.pendingAmountCents > 0)
      .reduce((acc, p) => acc + p.pendingAmountCents, 0);

    const overdueExpensesCents = payables
      .filter((p) => p.status === 'Vencida')
      .reduce((acc, p) => acc + p.pendingAmountCents, 0);

    const manualExpensesMonthCents = manualTxs
      .filter(
        (t) =>
          t.type === 'expense' &&
          t.status !== 'cancelado' &&
          t.competenceDate.startsWith(monthPrefix)
      )
      .reduce((acc, t) => acc + t.netAmountCents, 0);

    const nonGoodsPayablesMonthCents = payables
      .filter(
        (p) =>
          p.status !== 'Cancelada' &&
          p.categoryId !== 'fcat-exp-goods' &&
          p.competenceDate.startsWith(monthPrefix)
      )
      .reduce((acc, p) => acc + p.originalAmountCents, 0);

    const monthExpensesCents =
      manualExpensesMonthCents + nonGoodsPayablesMonthCents + paymentFeesCents;

    const rangeOperatingExpensesCents =
      manualTxs
        .filter(
          (t) =>
            t.type === 'expense' &&
            t.status !== 'cancelado' &&
            isDateWithinRange(t.competenceDate, range)
        )
        .reduce((acc, t) => acc + t.netAmountCents, 0) +
      payables
        .filter(
          (p) =>
            p.status !== 'Cancelada' &&
            p.categoryId !== 'fcat-exp-goods' &&
            isDateWithinRange(p.competenceDate, range)
        )
        .reduce((acc, p) => acc + p.originalAmountCents, 0) +
      paymentFeesCents;

    const grossProfitCents = netRevenueCents - cogsCents;
    const operatingResultCents = grossProfitCents - rangeOperatingExpensesCents;
    const profitMarginPercent =
      netRevenueCents > 0
        ? Number(((grossProfitCents / netRevenueCents) * 100).toFixed(1))
        : 0;

    const projectedBalanceCents =
      availableBalanceCents + accountsReceivableCents - accountsPayableCents;

    return {
      availableBalanceCents,
      grossRevenueCents,
      netRevenueCents,
      todayReceiptsCents,
      monthReceiptsCents,
      accountsReceivableCents,
      accountsPayableCents,
      monthExpensesCents,
      overdueExpensesCents,
      cogsCents,
      paymentFeesCents,
      grossProfitCents,
      operatingResultCents,
      profitMarginPercent,
      projectedBalanceCents,
    };
  },

  // === DRE GERENCIAL (COMPETÊNCIA VS CAIXA) ===
  getDreLines(
    range: FinanceDateRange,
    regime: 'competencia' | 'caixa'
  ): DreLineItem[] {
    const orders = orderRepository.getAll().filter((o) => o.orderStatus !== 'Cancelado');
    const payments = PaymentService.getTransactions();
    const categories = this.getCategories();
    const manualTxs = this.getManualTransactions().filter((t) => {
      if (t.status === 'cancelado' || t.origin === 'transfer') return false;
      const refDate = regime === 'caixa' ? t.settlementDate : t.competenceDate;
      if (regime === 'caixa' && t.status !== 'pago_recebido' && t.status !== 'parcial') {
        return false;
      }
      return isDateWithinRange(refDate, range);
    });

    const payables = this.getPayables().filter((p) => {
      if (p.status === 'Cancelada') return false;
      if (regime === 'caixa') {
        return p.history.some((h) => isDateWithinRange(h.date, range));
      }
      return isDateWithinRange(p.competenceDate, range);
    });

    const catById = new Map(categories.map((c) => [c.id, c]));

    let grossSalesCents = 0;
    let deductionsCents = 0;
    let cogsCents = 0;

    if (regime === 'competencia') {
      const filteredOrders = orders.filter((o) =>
        isDateWithinRange(o.createdAt, range)
      );
      grossSalesCents = filteredOrders.reduce(
        (acc, o) => acc + toCents(o.subtotal + o.shippingFee + o.surcharges),
        0
      );
      deductionsCents = filteredOrders.reduce(
        (acc, o) =>
          acc +
          toCents(o.discountAmount) +
          o.returns.reduce((rAcc, r) => rAcc + toCents(r.refundAmount), 0),
        0
      );
      cogsCents = filteredOrders.reduce(
        (acc, o) =>
          acc +
          o.items.reduce(
            (iAcc, i) => iAcc + toCents(i.unitCostSnapshot) * i.quantity,
            0
          ),
        0
      );
    } else {
      const receivables = this.syncReceivablesWithOrdersAndPayments();
      for (const ar of receivables) {
        const cashInRange = ar.history
          .filter((h) => isDateWithinRange(h.date, range))
          .reduce((acc, h) => acc + h.amountCents, 0);
        grossSalesCents += cashInRange;
      }
      const orderIds = new Set(orders.map((o) => o.id));
      cogsCents = orders
        .filter((o) => orderIds.has(o.id) && isDateWithinRange(o.createdAt, range))
        .reduce(
          (acc, o) =>
            acc +
            o.items.reduce(
              (iAcc, i) => iAcc + toCents(i.unitCostSnapshot) * i.quantity,
              0
            ),
          0
        );
    }

    const manualIncomeCents = manualTxs
      .filter((t) => t.type === 'income')
      .reduce(
        (acc, t) =>
          acc + (regime === 'caixa' ? t.settledAmountCents : t.netAmountCents),
        0
      );

    grossSalesCents += manualIncomeCents;
    const netRevenueCents = Math.max(0, grossSalesCents - deductionsCents);
    const grossProfitCents = netRevenueCents - cogsCents;

    let commercialCents = 0;
    let adminCents = 0;
    let logisticsCents = 0;
    let otherOperCents = 0;
    let financialExpensesCents = payments
      .filter(
        (p) =>
          p.status === 'Aprovado' &&
          isDateWithinRange(p.approvedAt ?? p.createdAt, range)
      )
      .reduce((acc, p) => acc + p.feeAmountCents, 0);
    let taxesCents = 0;

    for (const t of manualTxs) {
      if (t.type !== 'expense') continue;
      const amt = regime === 'caixa' ? t.settledAmountCents : t.netAmountCents;
      const grp = catById.get(t.categoryId)?.dreGroup ?? 'other_operational';
      if (grp === 'commercial_expense') commercialCents += amt;
      else if (grp === 'admin_expense') adminCents += amt;
      else if (grp === 'logistics_expense') logisticsCents += amt;
      else if (grp === 'financial_result') financialExpensesCents += amt;
      else if (grp === 'taxes') taxesCents += amt;
      else if (grp !== 'cogs') otherOperCents += amt;
    }

    // Não duplicar compra de estoque no CMV quando já reconhecido via venda!
    for (const ap of payables) {
      const grp = catById.get(ap.categoryId)?.dreGroup ?? 'other_operational';
      if (grp === 'cogs') continue;
      const amt =
        regime === 'caixa'
          ? ap.history
              .filter((h) => isDateWithinRange(h.date, range))
              .reduce((acc, h) => acc + h.amountCents, 0)
          : ap.originalAmountCents;
      if (grp === 'commercial_expense') commercialCents += amt;
      else if (grp === 'admin_expense') adminCents += amt;
      else if (grp === 'logistics_expense') logisticsCents += amt;
      else if (grp === 'financial_result') financialExpensesCents += amt;
      else if (grp === 'taxes') taxesCents += amt;
      else otherOperCents += amt;
    }

    const totalOperExpensesCents =
      commercialCents + adminCents + logisticsCents + otherOperCents;
    const operatingResultCents = grossProfitCents - totalOperExpensesCents;
    const netResultCents =
      operatingResultCents - financialExpensesCents - taxesCents;

    const pct = (val: number) =>
      netRevenueCents > 0 ? Number(((val / netRevenueCents) * 100).toFixed(1)) : 0;

    return [
      {
        code: '1',
        label: '1. Receita Bruta de Vendas & Serviços',
        amountCents: grossSalesCents,
        percentOfNetRevenue: pct(grossSalesCents),
      },
      {
        code: '2',
        label: '2. (-) Deduções, Descontos e Devoluções',
        amountCents: -deductionsCents,
        percentOfNetRevenue: pct(deductionsCents),
        isNegative: true,
      },
      {
        code: '3',
        label: '3. (=) Receita Líquida Gerencial',
        amountCents: netRevenueCents,
        percentOfNetRevenue: 100,
        isSubtotal: true,
      },
      {
        code: '4',
        label: '4. (-) Custo das Mercadorias Vendidas (CMV Histórico)',
        amountCents: -cogsCents,
        percentOfNetRevenue: pct(cogsCents),
        isNegative: true,
      },
      {
        code: '5',
        label: '5. (=) Lucro Bruto',
        amountCents: grossProfitCents,
        percentOfNetRevenue: pct(grossProfitCents),
        isSubtotal: true,
      },
      {
        code: '6',
        label: '6. (-) Despesas Comerciais & Marketing',
        amountCents: -commercialCents,
        percentOfNetRevenue: pct(commercialCents),
        isNegative: true,
      },
      {
        code: '7',
        label: '7. (-) Despesas Administrativas',
        amountCents: -adminCents,
        percentOfNetRevenue: pct(adminCents),
        isNegative: true,
      },
      {
        code: '8',
        label: '8. (-) Despesas Logísticas & Fretes',
        amountCents: -logisticsCents,
        percentOfNetRevenue: pct(logisticsCents),
        isNegative: true,
      },
      {
        code: '9',
        label: '9. (-) Outras Despesas Operacionais',
        amountCents: -otherOperCents,
        percentOfNetRevenue: pct(otherOperCents),
        isNegative: true,
      },
      {
        code: '10',
        label: '10. (=) Resultado Operacional',
        amountCents: operatingResultCents,
        percentOfNetRevenue: pct(operatingResultCents),
        isSubtotal: true,
      },
      {
        code: '11',
        label: '11. (-) Despesas Financeiras & Taxas de Pagamento',
        amountCents: -financialExpensesCents,
        percentOfNetRevenue: pct(financialExpensesCents),
        isNegative: true,
      },
      {
        code: '12',
        label: '12. (-) Tributos sobre o Resultado',
        amountCents: -taxesCents,
        percentOfNetRevenue: pct(taxesCents),
        isNegative: true,
      },
      {
        code: '13',
        label: '13. (=) Resultado Líquido Gerencial (Demo)',
        amountCents: netResultCents,
        percentOfNetRevenue: pct(netResultCents),
        isSubtotal: true,
      },
    ];
  },

  // === RENTABILIDADE, MARGEM VS MARKUP & VALORAÇÃO DE ESTOQUE ===
  getProductProfitability(range: FinanceDateRange): ProductProfitabilityRow[] {
    const orders = orderRepository
      .getAll()
      .filter((o) => o.orderStatus !== 'Cancelado' && isDateWithinRange(o.createdAt, range));
    const settings = this.getSettings();
    const shipments = ShippingService.getShipments();
    const shipmentByOrder = new Map(shipments.map((s) => [s.orderId, s]));

    const map = new Map<
      string,
      {
        sku: string;
        name: string;
        categoryName: string;
        unitsSold: number;
        revenueCents: number;
        discountsCents: number;
        feesCents: number;
        shippingCents: number;
        cogsCents: number;
      }
    >();

    for (const order of orders) {
      const orderShip = shipmentByOrder.get(order.id);
      const orderLogisticsCostCents = orderShip
        ? orderShip.carrierCostCents +
          orderShip.ownDeliveryCostCents +
          orderShip.assemblyCostCents
        : 0;
      const orderFeeCents = toCents(order.financialSummary.estimatedPaymentFee);
      const orderSubCents = Math.max(1, toCents(order.subtotal));

      for (const item of order.items) {
        const itemRevCents = toCents(item.subtotal);
        const share = itemRevCents / orderSubCents;
        const itemDiscount = Math.round(toCents(order.discountAmount) * share);
        const itemFee = Math.round(orderFeeCents * share);
        const itemShip = Math.round(orderLogisticsCostCents * share);
        const itemCogs = toCents(item.unitCostSnapshot) * item.quantity;

        const prev = map.get(item.productId);
        if (prev) {
          prev.unitsSold += item.quantity;
          prev.revenueCents += itemRevCents;
          prev.discountsCents += itemDiscount;
          prev.feesCents += itemFee;
          prev.shippingCents += itemShip;
          prev.cogsCents += itemCogs;
        } else {
          map.set(item.productId, {
            sku: item.productSku,
            name: item.productName,
            categoryName: item.categoryName,
            unitsSold: item.quantity,
            revenueCents: itemRevCents,
            discountsCents: itemDiscount,
            feesCents: itemFee,
            shippingCents: itemShip,
            cogsCents: itemCogs,
          });
        }
      }
    }

    // Produtos sem venda no período aparecem com referência de catálogo
    if (map.size === 0) {
      for (const prod of productRepository.getAll().slice(0, 8)) {
        const sale = toCents(prod.price);
        const cost = toCents(prod.costPrice);
        const gross = sale - cost;
        const margin = sale > 0 ? Number(((gross / sale) * 100).toFixed(1)) : 0;
        const markup = cost > 0 ? Number((((sale - cost) / cost) * 100).toFixed(1)) : 0;
        map.set(prod.id, {
          sku: prod.sku,
          name: prod.name,
          categoryName: prod.categoryName,
          unitsSold: 0,
          revenueCents: sale,
          discountsCents: 0,
          feesCents: 0,
          shippingCents: 0,
          cogsCents: cost,
        });
        void margin;
        void markup;
      }
    }

    return Array.from(map.entries()).map(([productId, r]) => {
      const netRevCents = Math.max(0, r.revenueCents - r.discountsCents);
      const grossProfitCents = netRevCents - r.cogsCents;
      const contributionMarginCents =
        grossProfitCents - r.feesCents - r.shippingCents;
      const grossMarginPercent =
        netRevCents > 0
          ? Number(((grossProfitCents / netRevCents) * 100).toFixed(1))
          : 0;
      const markupPercent =
        r.cogsCents > 0
          ? Number((((netRevCents - r.cogsCents) / r.cogsCents) * 100).toFixed(1))
          : 0;
      const avgSalePriceCents =
        r.unitsSold > 0 ? Math.round(netRevCents / r.unitsSold) : netRevCents;
      const unitCostCents =
        r.unitsSold > 0 ? Math.round(r.cogsCents / r.unitsSold) : r.cogsCents;

      return {
        productId,
        sku: r.sku,
        name: r.name,
        categoryName: r.categoryName,
        unitsSold: r.unitsSold,
        avgSalePriceCents,
        unitCostCents,
        revenueCents: netRevCents,
        discountsCents: r.discountsCents,
        feesCents: r.feesCents,
        shippingAllocatedCents: r.shippingCents,
        cogsCents: r.cogsCents,
        grossProfitCents,
        contributionMarginCents,
        grossMarginPercent,
        markupPercent,
        belowCost: r.cogsCents > netRevCents,
        lowMargin:
          grossMarginPercent > 0 &&
          grossMarginPercent < settings.lowMarginThresholdPercent,
      };
    });
  },

  getInventoryValuationSummary() {
    const products = productRepository.getAll();
    const movements = inventoryRepository.getMovements();
    const totalCostCents = products.reduce(
      (acc, p) => acc + toCents(p.costPrice) * Math.max(0, p.stockQuantity),
      0
    );
    const totalRetailCents = products.reduce(
      (acc, p) => acc + toCents(p.price) * Math.max(0, p.stockQuantity),
      0
    );
    const totalEntriesCostCents = movements
      .filter((m) => m.type === 'entry')
      .reduce((acc, m) => acc + toCents(m.totalCost ?? 0), 0);

    return {
      totalCostCents,
      totalRetailCents,
      potentialGrossProfitCents: totalRetailCents - totalCostCents,
      totalEntriesCostCents,
      productsCount: products.length,
    };
  },

  // === ALERTAS FINANCEIROS INTEGRADOS ===
  getFinancialAlerts(): FinancialAlertItem[] {
    const alerts: FinancialAlertItem[] = [];
    const today = todayIso();
    const settings = this.getSettings();
    const payables = this.getPayables();
    const receivables = this.syncReceivablesWithOrdersAndPayments();
    const accounts = this.getAccounts();
    const sessions = this.getCashSessions();
    const budget = this.getBudgetConfig();

    const overdueAp = payables.filter((p) => p.status === 'Vencida');
    if (overdueAp.length > 0) {
      const total = overdueAp.reduce((a, p) => a + p.pendingAmountCents, 0);
      alerts.push({
        id: 'alert-overdue-ap',
        severity: 'critical',
        title: `${overdueAp.length} conta(s) a pagar vencida(s)`,
        description: `Total vencido de ${formatCentsBRL(total)} aguardando regularização ou renegociação.`,
        category: 'overdue_payable',
        actionTab: 'payable',
      });
    }

    const upcomingLimit = addDaysIso(today, settings.nearDueDaysAlert);
    const upcomingAp = payables.filter(
      (p) =>
        (p.status === 'Pendente' || p.status === 'Parcial' || p.status === 'Parcelada') &&
        p.dueDate >= today &&
        p.dueDate <= upcomingLimit
    );
    if (upcomingAp.length > 0) {
      const total = upcomingAp.reduce((a, p) => a + p.pendingAmountCents, 0);
      alerts.push({
        id: 'alert-upcoming-ap',
        severity: 'warning',
        title: `${upcomingAp.length} obrigação(ões) vencem nos próximos ${settings.nearDueDaysAlert} dias`,
        description: `Valor previsto: ${formatCentsBRL(total)}.`,
        category: 'upcoming_payable',
        actionTab: 'payable',
      });
    }

    const overdueAr = receivables.filter((r) => r.status === 'Vencido');
    if (overdueAr.length > 0) {
      alerts.push({
        id: 'alert-overdue-ar',
        severity: 'warning',
        title: `${overdueAr.length} recebimento(s) em atraso`,
        description: 'Verifique cobranças e conciliação de pedidos pendentes.',
        category: 'overdue_receivable',
        actionTab: 'receivable',
      });
    }

    const pendingPayments = PaymentService.getTransactions().filter(
      (t) => t.status === 'Pendente' || t.status === 'Aguardando pagamento'
    );
    if (pendingPayments.length > 0) {
      alerts.push({
        id: 'alert-pending-pay',
        severity: 'info',
        title: `${pendingPayments.length} pagamento(s) aguardando confirmação`,
        description: 'Valores ainda não contabilizados no saldo disponível.',
        category: 'unreconciled',
        actionTab: 'reconciliation',
      });
    }

    const lowAccounts = accounts.filter(
      (a) => a.status === 'active' && this.getAccountBalanceCents(a.id) < 100000
    );
    if (lowAccounts.length > 0) {
      alerts.push({
        id: 'alert-low-acc',
        severity: 'warning',
        title: `${lowAccounts.length} conta(s) com saldo abaixo de R$ 1.000,00`,
        description: lowAccounts.map((a) => a.name).join(', '),
        category: 'low_balance',
        actionTab: 'accounts',
      });
    }

    const cashDiffs = sessions.filter(
      (s) => s.status === 'closed' && (s.differenceCents ?? 0) !== 0
    );
    if (cashDiffs.length > 0) {
      alerts.push({
        id: 'alert-cash-diff',
        severity: 'warning',
        title: `${cashDiffs.length} fechamento(s) de caixa com diferença`,
        description: 'Consulte o histórico de fechamentos ou registre ajuste auditável.',
        category: 'cash_diff',
        actionTab: 'cash-register',
      });
    }

    const thisMonthRange = resolveDateRangeFromPreset('this_month');
    const metrics = this.getDashboardMetrics(thisMonthRange);
    if (metrics.monthExpensesCents > budget.expenseLimitCents) {
      alerts.push({
        id: 'alert-over-budget',
        severity: 'critical',
        title: 'Despesas do mês acima do teto orçado',
        description: `Realizado ${formatCentsBRL(metrics.monthExpensesCents)} vs limite ${formatCentsBRL(budget.expenseLimitCents)}.`,
        category: 'over_budget',
        actionTab: 'reports',
      });
    }

    if (metrics.projectedBalanceCents < 0) {
      alerts.push({
        id: 'alert-neg-proj',
        severity: 'critical',
        title: 'Projeção de saldo negativa',
        description: `Saldo projetado de ${formatCentsBRL(metrics.projectedBalanceCents)}.`,
        category: 'negative_projection',
        actionTab: 'cashflow',
      });
    }

    return alerts;
  },
};
