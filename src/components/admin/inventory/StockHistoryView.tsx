import { useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  History,
  Lock,
  Search,
  Sliders,
} from 'lucide-react';
import type { Product } from '../../../types';
import type { StockMovement, StockMovementType } from '../../../types/inventory';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface StockHistoryViewProps {
  movements: StockMovement[];
  products: Product[];
}

type PeriodFilter = 'all' | 'today' | '7d' | '30d' | 'custom';

const TYPE_META: Record<
  StockMovementType,
  { label: string; badgeClass: string; icon: typeof ArrowUpCircle }
> = {
  entry: {
    label: 'Entrada',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: ArrowUpCircle,
  },
  exit: {
    label: 'Saída',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: ArrowDownCircle,
  },
  adjustment: {
    label: 'Ajuste',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Sliders,
  },
  order_reservation: {
    label: 'Reserva Pedido',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: ArrowDownCircle,
  },
  order_release: {
    label: 'Estorno Pedido',
    badgeClass: 'bg-brand-50 text-brand-900 border-brand-200',
    icon: ArrowUpCircle,
  },
};

function formatDateTimeBR(iso: string): string {
  const [dPart, tPart] = iso.split('T');
  const [y, m, d] = dPart.split('-');
  return `${d}/${m}/${y} ${tPart ? tPart.slice(0, 5) : ''}`;
}

export function StockHistoryView({ movements, products }: StockHistoryViewProps) {
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | StockMovementType>('all');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    return movements.filter((mov) => {
      const movDateStr = mov.dateTime.slice(0, 10);
      const matchesProduct =
        productFilter === 'all' || mov.productId === productFilter;
      const matchesType = typeFilter === 'all' || mov.type === typeFilter;
      const matchesSearch =
        !q ||
        mov.productName.toLowerCase().includes(q) ||
        mov.productSku.toLowerCase().includes(q) ||
        mov.responsible.toLowerCase().includes(q) ||
        (mov.reason ?? '').toLowerCase().includes(q) ||
        (mov.invoiceNumber ?? '').toLowerCase().includes(q);

      let matchesPeriod = true;
      if (periodFilter === 'today') {
        matchesPeriod = movDateStr === todayStr;
      } else if (periodFilter === '7d' || periodFilter === '30d') {
        const days = periodFilter === '7d' ? 7 : 30;
        const limit = new Date(now);
        limit.setDate(limit.getDate() - days);
        matchesPeriod = movDateStr >= limit.toISOString().slice(0, 10);
      } else if (periodFilter === 'custom') {
        if (startDate && movDateStr < startDate) matchesPeriod = false;
        if (endDate && movDateStr > endDate) matchesPeriod = false;
      }

      return matchesProduct && matchesType && matchesSearch && matchesPeriod;
    });
  }, [
    movements,
    search,
    productFilter,
    typeFilter,
    periodFilter,
    startDate,
    endDate,
  ]);

  return (
    <div className="space-y-4">
      {/* Aviso de integridade */}
      <div className="flex items-center justify-between gap-3 bg-brand-50/70 border border-brand-200/70 rounded-2xl px-4 py-3 text-xs text-brand-900">
        <div className="flex items-center gap-2">
          <Lock size={15} className="shrink-0" />
          <span>
            <strong>Rastreabilidade garantida:</strong> todas as entradas, saídas e ajustes são imutáveis e não podem ser apagados.
          </span>
        </div>
        <span className="font-bold shrink-0">{filtered.length} registro(s)</span>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por produto, SKU, responsável ou NF..."
              className="w-full h-10 pl-9 pr-4 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-brand-700"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              aria-label="Filtrar histórico por produto"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="all">Todos os produtos</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'all' | StockMovementType)
              }
              aria-label="Filtrar por tipo de movimentação"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="all">Todos os tipos</option>
              <option value="entry">Entrada</option>
              <option value="exit">Saída</option>
              <option value="adjustment">Ajuste</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value as PeriodFilter)}
              aria-label="Filtrar por período"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="all">Todo o período</option>
              <option value="today">Hoje</option>
              <option value="7d">Últimos 7 dias</option>
              <option value="30d">Últimos 30 dias</option>
              <option value="custom">Período personalizado</option>
            </select>
          </div>
        </div>

        {periodFilter === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            <label className="flex items-center gap-2">
              <span className="font-semibold text-stone-600">De:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-stone-200"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="font-semibold text-stone-600">Até:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-stone-200"
              />
            </label>
          </div>
        )}
      </div>

      {/* Tabela de Histórico */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <History size={34} className="text-stone-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-stone-900">
              Nenhuma movimentação encontrada
            </p>
            <p className="text-xs text-stone-500 mt-1">
              Ajuste os filtros de período, produto ou tipo para visualizar o histórico.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/80">
                  <th className="py-3.5 px-4">Produto</th>
                  <th className="py-3.5 px-3">Tipo</th>
                  <th className="py-3.5 px-3">Movimentado</th>
                  <th className="py-3.5 px-3">Anterior</th>
                  <th className="py-3.5 px-3">Posterior</th>
                  <th className="py-3.5 px-3">Data e Horário</th>
                  <th className="py-3.5 px-3">Responsável</th>
                  <th className="py-3.5 px-4">Observações / Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {filtered.map((mov) => {
                  const meta = TYPE_META[mov.type];
                  const Icon = meta.icon;
                  const signedQty =
                    mov.type === 'entry' || mov.type === 'order_release'
                      ? `+${mov.quantityMoved}`
                      : mov.type === 'exit' || mov.type === 'order_reservation'
                        ? `-${mov.quantityMoved}`
                        : mov.quantityMoved > 0
                          ? `+${mov.quantityMoved}`
                          : `${mov.quantityMoved}`;

                  return (
                    <tr key={mov.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-stone-900">{mov.productName}</p>
                        <p className="text-[11px] font-mono text-stone-400">
                          {mov.productSku}
                          {mov.variationLabel ? ` • ${mov.variationLabel}` : ''}
                        </p>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
                        >
                          <Icon size={12} />
                          <span>{meta.label}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 font-extrabold text-stone-900">
                        {signedQty} un.
                      </td>

                      <td className="py-3 px-3 text-stone-500">{mov.previousStock} un.</td>

                      <td className="py-3 px-3 font-bold text-brand-900">
                        {mov.newStock} un.
                      </td>

                      <td className="py-3 px-3 text-stone-600">
                        {formatDateTimeBR(mov.dateTime)}
                      </td>

                      <td className="py-3 px-3 font-medium text-stone-800">
                        {mov.responsible}
                      </td>

                      <td className="py-3 px-4 text-stone-600 max-w-xs">
                        <div className="space-y-0.5">
                          {mov.reason && (
                            <p className="font-semibold text-stone-800">
                              Motivo: {mov.reason}
                            </p>
                          )}
                          {mov.supplier && (
                            <p className="text-[11px]">
                              Fornecedor: {mov.supplier}
                              {mov.invoiceNumber ? ` • ${mov.invoiceNumber}` : ''}
                            </p>
                          )}
                          {mov.unitCost && (
                            <p className="text-[11px] font-semibold text-brand-900">
                              Unit.: {formatCurrencyBRL(mov.unitCost)}
                              {mov.totalCost
                                ? ` • Total: ${formatCurrencyBRL(mov.totalCost)}`
                                : ''}
                            </p>
                          )}
                          {mov.notes && <p className="text-[11px]">{mov.notes}</p>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
