import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  MessageCircle,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  DELIVERY_STATUS_LIST,
  DELIVERY_STATUS_STYLES,
} from '../../../data/shippingConfig';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type {
  Carrier,
  DeliveryStatus,
  Shipment,
} from '../../../types/shipping';
import { downloadCsvFile } from '../../../utils/customerCsv';
import { buildShipmentsCsv } from '../../../utils/shippingCsv';

interface ShippingTableProps {
  shipments: Shipment[];
  carriers: Carrier[];
  onViewShipment: (s: Shipment) => void;
  onWhatsAppShipment: (s: Shipment) => void;
  onPrintShipment: (s: Shipment) => void;
}

type PeriodFilter = 'all' | 'today' | '7d' | '30d';
type SortField = 'createdAt' | 'estimatedDate' | 'freightChargedCents';

const PAGE_SIZE = 8;

export function ShippingTable({
  shipments,
  carriers,
  onViewShipment,
  onWhatsAppShipment,
  onPrintShipment,
}: ShippingTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [carrierFilter, setCarrierFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | 'ALL'>(
    'ALL'
  );
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    shipments.forEach((s) => {
      if (s.deliveryAddressSnapshot) {
        set.add(
          `${s.deliveryAddressSnapshot.city}/${s.deliveryAddressSnapshot.state}`
        );
      }
    });
    return Array.from(set).sort();
  }, [shipments]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);

    const list = shipments.filter((s) => {
      if (q) {
        const hit =
          s.deliveryCode.toLowerCase().includes(q) ||
          s.orderNumber.toLowerCase().includes(q) ||
          s.customerNameSnapshot.toLowerCase().includes(q) ||
          s.trackingCode.toLowerCase().includes(q);
        if (!hit) return false;
      }

      if (cityFilter !== 'ALL') {
        const cityStr = s.deliveryAddressSnapshot
          ? `${s.deliveryAddressSnapshot.city}/${s.deliveryAddressSnapshot.state}`
          : 'Retirada';
        if (cityStr !== cityFilter) return false;
      }

      if (carrierFilter !== 'ALL' && s.carrierId !== carrierFilter) {
        return false;
      }

      if (statusFilter !== 'ALL' && s.status !== statusFilter) {
        return false;
      }

      if (periodFilter === 'today') {
        if (s.createdAt.slice(0, 10) !== todayKey) return false;
      } else if (periodFilter === '7d' || periodFilter === '30d') {
        const days = periodFilter === '7d' ? 7 : 30;
        const diff =
          (now.getTime() - new Date(s.createdAt).getTime()) /
          (1000 * 60 * 60 * 24);
        if (diff > days) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'freightChargedCents') {
        cmp = a.freightChargedCents - b.freightChargedCents;
      } else if (sortField === 'estimatedDate') {
        cmp = a.estimatedDate.localeCompare(b.estimatedDate);
      } else {
        cmp = a.createdAt.localeCompare(b.createdAt);
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [
    shipments,
    searchTerm,
    periodFilter,
    cityFilter,
    carrierFilter,
    statusFilter,
    sortField,
    sortAsc,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleSort = (f: SortField) => {
    if (sortField === f) setSortAsc((p) => !p);
    else {
      setSortField(f);
      setSortAsc(false);
    }
    setPage(1);
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-stone-100 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar entrega, pedido, cliente ou rastreio..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-cream-50 border border-stone-200 text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={periodFilter}
              onChange={(e) => {
                setPeriodFilter(e.target.value as PeriodFilter);
                setPage(1);
              }}
              aria-label="Filtrar por período"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
            >
              <option value="all">Todo período</option>
              <option value="today">Hoje</option>
              <option value="7d">Últimos 7 dias</option>
              <option value="30d">Últimos 30 dias</option>
            </select>

            <select
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por cidade"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
            >
              <option value="ALL">Todas cidades</option>
              {uniqueCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={carrierFilter}
              onChange={(e) => {
                setCarrierFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por transportadora"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
            >
              <option value="ALL">Todas transportadoras</option>
              {carriers.map((car) => (
                <option key={car.id} value={car.id}>
                  {car.tradeName}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as DeliveryStatus | 'ALL');
                setPage(1);
              }}
              aria-label="Filtrar por situação"
              className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
            >
              <option value="ALL">Todas situações</option>
              {DELIVERY_STATUS_LIST.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setPeriodFilter('all');
                setCityFilter('ALL');
                setCarrierFilter('ALL');
                setStatusFilter('ALL');
                setPage(1);
              }}
              className="h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpar
            </button>

            <button
              type="button"
              onClick={() =>
                downloadCsvFile(
                  `entregas-meular-${new Date().toISOString().slice(0, 10)}.csv`,
                  buildShipmentsCsv(filtered)
                )
              }
              className="h-10 px-3.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-stone-500">
          <span>
            <strong className="text-brand-950">{filtered.length}</strong>{' '}
            entregas encontradas
          </span>
          <button
            type="button"
            onClick={() => toggleSort(sortField)}
            className="inline-flex items-center gap-1 font-semibold text-stone-600 hover:text-brand-900"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            Ordenar por{' '}
            {sortField === 'estimatedDate'
              ? 'Previsão'
              : sortField === 'freightChargedCents'
              ? 'Frete'
              : 'Criação'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1260px]">
          <thead>
            <tr className="bg-cream-50 border-b border-stone-200/70 text-[11px] uppercase tracking-wider text-stone-500">
              <th className="py-3 px-4 font-bold">Entrega</th>
              <th className="py-3 px-3 font-bold">Pedido</th>
              <th className="py-3 px-3 font-bold">Cliente</th>
              <th className="py-3 px-3 font-bold">Cidade / UF</th>
              <th className="py-3 px-3 font-bold">Endereço</th>
              <th className="py-3 px-3 font-bold">Modalidade</th>
              <th className="py-3 px-3 font-bold">Transportadora / Motorista</th>
              <th className="py-3 px-3 font-bold">
                <button type="button" onClick={() => toggleSort('estimatedDate')}>
                  Previsão
                </button>
              </th>
              <th className="py-3 px-3 font-bold text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('freightChargedCents')}
                >
                  Frete
                </button>
              </th>
              <th className="py-3 px-3 font-bold text-right">Custo</th>
              <th className="py-3 px-3 font-bold">Rastreio</th>
              <th className="py-3 px-3 font-bold">Situação</th>
              <th className="py-3 px-4 font-bold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-xs">
            {paginated.length === 0 ? (
              <tr>
                <td
                  colSpan={13}
                  className="py-10 px-6 text-center text-stone-500"
                >
                  Nenhuma entrega encontrada para os filtros aplicados.
                </td>
              </tr>
            ) : (
              paginated.map((s) => {
                const addr = s.deliveryAddressSnapshot;
                const costCents =
                  s.carrierCostCents +
                  s.ownDeliveryCostCents +
                  s.additionalCostCents;
                return (
                  <tr key={s.id} className="hover:bg-cream-50/60">
                    <td className="py-3.5 px-4 font-bold text-brand-950 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewShipment(s)}
                        className="hover:underline"
                      >
                        {s.deliveryCode}
                      </button>
                      {s.isPartialDelivery && (
                        <span className="block text-[10px] text-amber-800">
                          Entrega parcial
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-brand-900 whitespace-nowrap">
                      {s.orderNumber}
                    </td>
                    <td className="py-3.5 px-3 max-w-[160px] truncate font-semibold text-brand-950">
                      {s.customerNameSnapshot}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-stone-700">
                      {addr ? `${addr.city}/${addr.state}` : 'Loja Física'}
                    </td>
                    <td className="py-3.5 px-3 max-w-[180px] truncate text-stone-600">
                      {addr
                        ? `${addr.street}, ${addr.number}`
                        : 'Retirada no balcão'}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-stone-700">
                      {s.methodName}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-stone-700">
                      {s.carrierName || s.driverName || 'A definir'}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap text-stone-700">
                      {new Date(
                        `${s.scheduledDate || s.estimatedDate}T12:00:00`
                      ).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold text-brand-950 whitespace-nowrap">
                      {s.freightChargedCents > 0
                        ? formatCentsBRL(s.freightChargedCents)
                        : 'Grátis'}
                    </td>
                    <td className="py-3.5 px-3 text-right text-stone-600 whitespace-nowrap">
                      {formatCentsBRL(costCents)}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[11px] text-stone-600 whitespace-nowrap">
                      {s.trackingCode}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                          DELIVERY_STATUS_STYLES[s.status]
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewShipment(s)}
                          title="Detalhes da entrega"
                          className="p-1.5 rounded-lg text-brand-900 hover:bg-brand-50"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onWhatsAppShipment(s)}
                          title="Enviar atualização WhatsApp"
                          className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintShipment(s)}
                          title="Imprimir documentos logísticos"
                          className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-5 py-3.5 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
          <span>
            Página <strong>{safePage}</strong> de <strong>{totalPages}</strong>
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="h-8 px-2.5 rounded-lg border border-stone-200 disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Anterior
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="h-8 px-2.5 rounded-lg border border-stone-200 disabled:opacity-40 inline-flex items-center gap-1"
            >
              Próxima
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
