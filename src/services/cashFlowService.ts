import type { FinanceDateRange } from '../types/finance';
import { FinanceService, isDateWithinRange } from './financeService';
import { fromCents, toCents } from './installmentCalculator';
import { orderRepository } from './orderRepository';
import { PaymentService } from './paymentService';

export interface CashFlowLedgerRow {
  id: string;
  date: string;
  description: string;
  direction: 'in' | 'out';
  movementTypeLabel: string;
  categoryName: string;
  accountId: string;
  accountName: string;
  amountCents: number;
  statusLabel: string;
  isRealized: boolean;
  accumulatedBalanceCents: number;
  originLabel: string;
}

export interface CashFlowSnapshot {
  openingBalanceCents: number;
  realizedInCents: number;
  realizedOutCents: number;
  projectedInCents: number;
  projectedOutCents: number;
  accumulatedBalanceCents: number;
  availableBalanceCents: number;
  projectedBalanceCents: number;
  rows: CashFlowLedgerRow[];
}

export interface FinanceChartsBundle {
  revenueVsExpense: { label: string; receitas: number; despesas: number }[];
  revenueEvolution: { label: string; faturamento: number; liquido: number }[];
  operatingResult: { label: string; lucroBruto: number; resultado: number }[];
  dailyCashFlow: { label: string; entradas: number; saidas: number; saldo: number }[];
  monthlyCashFlow: { label: string; entradas: number; saidas: number }[];
  expensesByCategory: { name: string; value: number; color: string }[];
  revenuesByOrigin: { name: string; value: number }[];
  costsBySupplier: { name: string; value: number }[];
  receiptsByMethod: { name: string; value: number }[];
  forecastInOut: { label: string; previstoEntrada: number; previstoSaida: number }[];
  marginEvolution: { label: string; margem: number }[];
}

function formatDayShort(dateStr: string): string {
  const [, m, d] = dateStr.slice(0, 10).split('-');
  return d && m ? `${d}/${m}` : dateStr;
}

function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return m && y ? `${m}/${y.slice(-2)}` : monthKey;
}

export const CashFlowService = {
  getCashFlowSnapshot(
    range: FinanceDateRange,
    mode: 'realized' | 'projected',
    accountFilter = 'all'
  ): CashFlowSnapshot {
    const accounts = FinanceService.getAccounts();
    const accountById = new Map(accounts.map((a) => [a.id, a.name]));

    const filteredAccounts =
      accountFilter === 'all'
        ? accounts.filter((a) => a.status === 'active')
        : accounts.filter((a) => a.id === accountFilter);

    const openingBalanceCents = filteredAccounts.reduce(
      (acc, a) => acc + a.initialBalanceCents,
      0
    );

    const rawRows: Omit<CashFlowLedgerRow, 'accumulatedBalanceCents'>[] = [];

    // 1. Transações manuais (exceto transferências internas sem filtro de conta específica)
    for (const tx of FinanceService.getManualTransactions()) {
      if (tx.status === 'cancelado') continue;
      if (accountFilter === 'all' && tx.origin === 'transfer') continue;
      if (accountFilter !== 'all' && tx.accountId !== accountFilter) continue;

      const isRealized = tx.status === 'pago_recebido' || tx.status === 'parcial';
      const date = (isRealized ? tx.settlementDate : tx.dueDate) || tx.dueDate;
      if (!isDateWithinRange(date, range)) continue;

      const isOut =
        tx.type === 'expense' || tx.type === 'transfer_out' || tx.type === 'reversal';

      rawRows.push({
        id: tx.id,
        date,
        description: tx.description,
        direction: isOut ? 'out' : 'in',
        movementTypeLabel:
          tx.type === 'transfer_out' || tx.type === 'transfer_in'
            ? 'Transferência'
            : isOut
              ? 'Saída'
              : 'Entrada',
        categoryName: tx.categoryName,
        accountId: tx.accountId,
        accountName: tx.accountName,
        amountCents: isRealized ? tx.settledAmountCents : tx.netAmountCents,
        statusLabel: isRealized ? 'Realizado' : 'Previsto',
        isRealized,
        originLabel: tx.origin === 'recurring' ? 'Recorrência' : tx.origin === 'transfer' ? 'Transferência' : tx.origin === 'refund_reversal' ? 'Estorno' : 'Lançamento Manual',
      });
    }

    // 2. Contas a Receber (Pedidos & Pagamentos sincronizados)
    for (const ar of FinanceService.syncReceivablesWithOrdersAndPayments()) {
      if (ar.status === 'Cancelado' || ar.status === 'Estornado') continue;
      if (accountFilter !== 'all' && ar.accountId !== accountFilter) continue;

      // Parcelas/baixas efetivamente liquidadas
      for (const h of ar.history) {
        if (accountFilter !== 'all' && h.accountId !== accountFilter) continue;
        if (!isDateWithinRange(h.date, range)) continue;
        rawRows.push({
          id: `cf-ar-h-${h.id}`,
          date: h.date,
          description: `${ar.description} (${ar.methodLabel})`,
          direction: 'in',
          movementTypeLabel: 'Entrada',
          categoryName: ar.categoryName,
          accountId: h.accountId,
          accountName: h.accountName,
          amountCents: h.amountCents,
          statusLabel: 'Realizado',
          isRealized: true,
          originLabel: ar.orderNumber ? `Pedido ${ar.orderNumber}` : 'Contas a Receber',
        });
      }

      // Saldo futuro / aguardando liquidação (apenas no modo projetado!)
      if (ar.pendingAmountCents > 0) {
        const projDate = ar.expectedSettlementDate || ar.dueDate;
        if (isDateWithinRange(projDate, range)) {
          rawRows.push({
            id: `cf-ar-proj-${ar.id}`,
            date: projDate,
            description: `${ar.description} (${ar.status})`,
            direction: 'in',
            movementTypeLabel: 'Entrada Prevista',
            categoryName: ar.categoryName,
            accountId: ar.accountId,
            accountName: accountById.get(ar.accountId) ?? 'Conta Principal',
            amountCents: ar.pendingAmountCents,
            statusLabel: ar.status,
            isRealized: false,
            originLabel: ar.orderNumber ? `Pedido ${ar.orderNumber}` : 'Recebível Futuro',
          });
        }
      }
    }

    // 3. Contas a Pagar (Baixas realizadas + obrigações futuras no projetado)
    for (const ap of FinanceService.getPayables()) {
      if (ap.status === 'Cancelada') continue;
      if (accountFilter !== 'all' && ap.accountId !== accountFilter) continue;

      for (const h of ap.history) {
        if (accountFilter !== 'all' && h.accountId !== accountFilter) continue;
        if (!isDateWithinRange(h.date, range)) continue;
        rawRows.push({
          id: `cf-ap-h-${h.id}`,
          date: h.date,
          description: ap.description,
          direction: 'out',
          movementTypeLabel: 'Saída',
          categoryName: ap.categoryName,
          accountId: h.accountId,
          accountName: h.accountName,
          amountCents: h.amountCents,
          statusLabel: 'Realizado',
          isRealized: true,
          originLabel: ap.supplierName || 'Contas a Pagar',
        });
      }

      if (ap.pendingAmountCents > 0 && isDateWithinRange(ap.dueDate, range)) {
        rawRows.push({
          id: `cf-ap-proj-${ap.id}`,
          date: ap.dueDate,
          description: ap.description,
          direction: 'out',
          movementTypeLabel: 'Saída Prevista',
          categoryName: ap.categoryName,
          accountId: ap.accountId,
          accountName: accountById.get(ap.accountId) ?? 'Conta Principal',
          amountCents: ap.pendingAmountCents,
          statusLabel: ap.status,
          isRealized: false,
          originLabel: ap.supplierName || 'Obrigação a Pagar',
        });
      }
    }

    const visibleRaw = rawRows
      .filter((r) => (mode === 'realized' ? r.isRealized : true))
      .sort((a, b) => a.date.localeCompare(b.date));

    let running = openingBalanceCents;
    const rows: CashFlowLedgerRow[] = visibleRaw.map((row) => {
      running += row.direction === 'in' ? row.amountCents : -row.amountCents;
      return {
        ...row,
        accumulatedBalanceCents: running,
      };
    });

    const realizedInCents = rawRows
      .filter((r) => r.isRealized && r.direction === 'in')
      .reduce((a, r) => a + r.amountCents, 0);
    const realizedOutCents = rawRows
      .filter((r) => r.isRealized && r.direction === 'out')
      .reduce((a, r) => a + r.amountCents, 0);
    const projectedInCents = rawRows
      .filter((r) => !r.isRealized && r.direction === 'in')
      .reduce((a, r) => a + r.amountCents, 0);
    const projectedOutCents = rawRows
      .filter((r) => !r.isRealized && r.direction === 'out')
      .reduce((a, r) => a + r.amountCents, 0);

    const availableBalanceCents =
      accountFilter === 'all'
        ? FinanceService.getConsolidatedAvailableBalanceCents()
        : FinanceService.getAccountBalanceCents(accountFilter);

    const projectedBalanceCents =
      availableBalanceCents + projectedInCents - projectedOutCents;

    return {
      openingBalanceCents,
      realizedInCents,
      realizedOutCents,
      projectedInCents,
      projectedOutCents,
      accumulatedBalanceCents: running,
      availableBalanceCents,
      projectedBalanceCents,
      rows,
    };
  },

  getChartsBundle(range: FinanceDateRange): FinanceChartsBundle {
    const snapshot = this.getCashFlowSnapshot(range, 'projected');
    const categories = FinanceService.getCategories();
    const catColorByName = new Map(categories.map((c) => [c.name, c.color]));

    const orders = orderRepository
      .getAll()
      .filter((o) => o.orderStatus !== 'Cancelado' && isDateWithinRange(o.createdAt, range));
    const payables = FinanceService.getPayables();
    const manualTxs = FinanceService.getManualTransactions().filter(
      (t) => t.status !== 'cancelado' && t.origin !== 'transfer'
    );

    // Agrupamento diário para gráficos temporais
    const byDay = new Map<
      string,
      {
        inReal: number;
        outReal: number;
        inProj: number;
        outProj: number;
        grossSales: number;
        cogs: number;
      }
    >();

    const ensureDay = (d: string) => {
      if (!byDay.has(d)) {
        byDay.set(d, {
          inReal: 0,
          outReal: 0,
          inProj: 0,
          outProj: 0,
          grossSales: 0,
          cogs: 0,
        });
      }
      return byDay.get(d)!;
    };

    for (const r of snapshot.rows) {
      const b = ensureDay(r.date);
      if (r.isRealized) {
        if (r.direction === 'in') b.inReal += r.amountCents;
        else b.outReal += r.amountCents;
      } else {
        if (r.direction === 'in') b.inProj += r.amountCents;
        else b.outProj += r.amountCents;
      }
    }

    for (const o of orders) {
      const d = o.createdAt.slice(0, 10);
      const b = ensureDay(d);
      b.grossSales += toCents(o.total);
      b.cogs += o.items.reduce(
        (acc, i) => acc + toCents(i.unitCostSnapshot) * i.quantity,
        0
      );
    }

    const sortedDays = Array.from(byDay.keys()).sort();
    let runningBalance = snapshot.openingBalanceCents;

    const dailyCashFlow: FinanceChartsBundle['dailyCashFlow'] = [];
    const revenueVsExpense: FinanceChartsBundle['revenueVsExpense'] = [];
    const revenueEvolution: FinanceChartsBundle['revenueEvolution'] = [];
    const operatingResult: FinanceChartsBundle['operatingResult'] = [];
    const forecastInOut: FinanceChartsBundle['forecastInOut'] = [];
    const marginEvolution: FinanceChartsBundle['marginEvolution'] = [];

    for (const d of sortedDays) {
      const item = byDay.get(d)!;
      runningBalance += item.inReal - item.outReal;
      const lbl = formatDayShort(d);
      const revCents = Math.max(item.grossSales, item.inReal);
      const totalExpCents = item.outReal + item.outProj;
      const grossProfitCents = revCents - item.cogs;
      const operResCents = grossProfitCents - totalExpCents;
      const margin =
        revCents > 0 ? Number(((grossProfitCents / revCents) * 100).toFixed(1)) : 0;

      dailyCashFlow.push({
        label: lbl,
        entradas: fromCents(item.inReal),
        saidas: fromCents(item.outReal),
        saldo: fromCents(runningBalance),
      });
      revenueVsExpense.push({
        label: lbl,
        receitas: fromCents(revCents),
        despesas: fromCents(totalExpCents),
      });
      revenueEvolution.push({
        label: lbl,
        faturamento: fromCents(revCents),
        liquido: fromCents(Math.max(0, revCents - Math.round(revCents * 0.03))),
      });
      operatingResult.push({
        label: lbl,
        lucroBruto: fromCents(grossProfitCents),
        resultado: fromCents(operResCents),
      });
      forecastInOut.push({
        label: lbl,
        previstoEntrada: fromCents(item.inProj),
        previstoSaida: fromCents(item.outProj),
      });
      marginEvolution.push({
        label: lbl,
        margem: margin,
      });
    }

    // Fluxo Mensal
    const byMonth = new Map<string, { inCents: number; outCents: number }>();
    for (const r of snapshot.rows) {
      const m = r.date.slice(0, 7);
      const curr = byMonth.get(m) ?? { inCents: 0, outCents: 0 };
      if (r.direction === 'in') curr.inCents += r.amountCents;
      else curr.outCents += r.amountCents;
      byMonth.set(m, curr);
    }
    const monthlyCashFlow = Array.from(byMonth.keys())
      .sort()
      .map((m) => ({
        label: formatMonthShort(m),
        entradas: fromCents(byMonth.get(m)!.inCents),
        saidas: fromCents(byMonth.get(m)!.outCents),
      }));

    // Despesas por Categoria
    const expCatMap = new Map<string, number>();
    for (const t of manualTxs) {
      if (t.type === 'expense' && isDateWithinRange(t.competenceDate, range)) {
        expCatMap.set(
          t.categoryName,
          (expCatMap.get(t.categoryName) ?? 0) + t.netAmountCents
        );
      }
    }
    for (const ap of payables) {
      if (ap.status !== 'Cancelada' && isDateWithinRange(ap.competenceDate, range)) {
        expCatMap.set(
          ap.categoryName,
          (expCatMap.get(ap.categoryName) ?? 0) + ap.originalAmountCents
        );
      }
    }
    const expensesByCategory = Array.from(expCatMap.entries()).map(
      ([name, cents]) => ({
        name,
        value: fromCents(cents),
        color: catColorByName.get(name) ?? '#64748b',
      })
    );

    // Receitas por Origem
    const originMap = new Map<string, number>();
    for (const o of orders) {
      originMap.set(
        o.salesOrigin,
        (originMap.get(o.salesOrigin) ?? 0) + toCents(o.total)
      );
    }
    for (const t of manualTxs) {
      if (t.type === 'income' && isDateWithinRange(t.competenceDate, range)) {
        originMap.set(
          'Receita Manual / Serviços',
          (originMap.get('Receita Manual / Serviços') ?? 0) + t.netAmountCents
        );
      }
    }
    const revenuesByOrigin = Array.from(originMap.entries()).map(([name, cents]) => ({
      name,
      value: fromCents(cents),
    }));

    // Custos por Fornecedor
    const supMap = new Map<string, number>();
    for (const ap of payables) {
      if (ap.status !== 'Cancelada' && ap.supplierName) {
        supMap.set(
          ap.supplierName,
          (supMap.get(ap.supplierName) ?? 0) + ap.originalAmountCents
        );
      }
    }
    const costsBySupplier = Array.from(supMap.entries()).map(([name, cents]) => ({
      name,
      value: fromCents(cents),
    }));

    // Recebimentos por Forma de Pagamento
    const methodMap = new Map<string, number>();
    for (const tx of PaymentService.getTransactions()) {
      if (
        tx.status === 'Aprovado' &&
        isDateWithinRange(tx.approvedAt ?? tx.createdAt, range)
      ) {
        methodMap.set(
          tx.methodLabel,
          (methodMap.get(tx.methodLabel) ?? 0) + tx.netAmountCents
        );
      }
    }
    const receiptsByMethod = Array.from(methodMap.entries()).map(([name, cents]) => ({
      name,
      value: fromCents(cents),
    }));

    return {
      revenueVsExpense,
      revenueEvolution,
      operatingResult,
      dailyCashFlow,
      monthlyCashFlow,
      expensesByCategory,
      revenuesByOrigin,
      costsBySupplier,
      receiptsByMethod,
      forecastInOut,
      marginEvolution,
    };
  },
};
