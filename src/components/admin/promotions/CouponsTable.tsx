import { useMemo, useState } from 'react';
import {
  Copy,
  CopyPlus,
  Download,
  Eye,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import {
  COUPON_STATUS_LABELS,
  COUPON_STATUS_STYLES,
  DISCOUNT_KIND_LABELS,
} from '../../../data/promotionConfig';
import { useToast } from '../../../contexts/ToastContext';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import type { Coupon, CouponStatus } from '../../../types/promotion';
import { downloadCsvFile } from '../../../utils/customerCsv';
import { buildCouponsCsv } from '../../../utils/promotionCsv';

interface CouponsTableProps {
  coupons: Coupon[];
  onCreateNew: () => void;
  onEdit: (c: Coupon) => void;
  onViewDetails: (c: Coupon) => void;
  onDuplicate: (id: string) => void;
  onSetStatus: (id: string, status: CouponStatus) => void;
  onDeleteOrArchive: (id: string) => void;
}

export function CouponsTable({
  coupons,
  onCreateNew,
  onEdit,
  onViewDetails,
  onDuplicate,
  onSetStatus,
  onDeleteOrArchive,
}: CouponsTableProps) {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CouponStatus | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'createdAt' | 'usageCount' | 'code'>(
    'createdAt'
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = coupons.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (q) {
        return (
          c.code.toLowerCase().includes(q) ||
          c.internalName.toLowerCase().includes(q)
        );
      }
      return true;
    });
    list.sort((a, b) => {
      if (sortBy === 'usageCount') return b.usageCount - a.usageCount;
      if (sortBy === 'code') return a.code.localeCompare(b.code);
      return b.createdAt.localeCompare(a.createdAt);
    });
    return list;
  }, [coupons, search, statusFilter, sortBy]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Código ${code} copiado!`, 'info');
    } catch {
      showToast('Não foi possível copiar.', 'error');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por código ou nome interno..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-cream-50 border border-stone-200 text-xs sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as CouponStatus | 'ALL')
            }
            className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
          >
            <option value="ALL">Todos status</option>
            {(['active', 'scheduled', 'paused', 'ended', 'exhausted'] as CouponStatus[]).map(
              (st) => (
                <option key={st} value={st}>
                  {COUPON_STATUS_LABELS[st]}
                </option>
              )
            )}
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'createdAt' | 'usageCount' | 'code')
            }
            className="h-10 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
          >
            <option value="createdAt">Mais recentes</option>
            <option value="usageCount">Mais utilizados</option>
            <option value="code">Ordem alfabética</option>
          </select>

          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                `cupons-meular-${new Date().toISOString().slice(0, 10)}.csv`,
                buildCouponsCsv(filtered)
              )
            }
            className="h-10 px-3.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={onCreateNew}
            className="h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-950 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Novo Cupom
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1050px]">
          <thead>
            <tr className="bg-cream-50 border-b border-stone-200/70 text-[11px] uppercase tracking-wider text-stone-500">
              <th className="py-3 px-4 font-bold">Código</th>
              <th className="py-3 px-3 font-bold">Nome interno</th>
              <th className="py-3 px-3 font-bold">Tipo</th>
              <th className="py-3 px-3 font-bold">Desconto</th>
              <th className="py-3 px-3 font-bold text-center">Usos</th>
              <th className="py-3 px-3 font-bold text-center">Limite</th>
              <th className="py-3 px-3 font-bold">Início</th>
              <th className="py-3 px-3 font-bold">Encerramento</th>
              <th className="py-3 px-3 font-bold">Status</th>
              <th className="py-3 px-4 font-bold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-xs">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-cream-50/60">
                <td className="py-3.5 px-4 font-mono font-extrabold text-brand-950 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <span>{c.code}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(c.code)}
                      title="Copiar código"
                      className="p-1 rounded hover:bg-stone-100 text-stone-500"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </td>
                <td className="py-3.5 px-3 font-semibold text-brand-950">
                  {c.internalName}
                </td>
                <td className="py-3.5 px-3 text-stone-600">
                  {DISCOUNT_KIND_LABELS[c.discountKind]}
                </td>
                <td className="py-3.5 px-3 font-bold text-emerald-700">
                  {c.discountKind === 'fixed'
                    ? formatCentsBRL(c.discountValue)
                    : c.discountKind === 'free_shipping'
                    ? 'Frete Grátis'
                    : `${c.discountValue}%`}
                </td>
                <td className="py-3.5 px-3 text-center font-bold">
                  {c.usageCount}
                </td>
                <td className="py-3.5 px-3 text-center text-stone-600">
                  {c.totalUsageLimit ?? 'Ilimitado'}
                </td>
                <td className="py-3.5 px-3 text-stone-600 whitespace-nowrap">
                  {c.startDate} {c.startTime}
                </td>
                <td className="py-3.5 px-3 text-stone-600 whitespace-nowrap">
                  {c.endDate} {c.endTime}
                </td>
                <td className="py-3.5 px-3">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                      COUPON_STATUS_STYLES[c.status]
                    }`}
                  >
                    {COUPON_STATUS_LABELS[c.status]}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onViewDetails(c)}
                      title="Detalhes e histórico"
                      className="p-1.5 rounded-lg text-brand-900 hover:bg-brand-50"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(c)}
                      title="Editar cupom"
                      className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicate(c.id)}
                      title="Duplicar cupom"
                      className="p-1.5 rounded-lg text-sky-700 hover:bg-sky-50"
                    >
                      <CopyPlus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSetStatus(
                          c.id,
                          c.status === 'active' ? 'paused' : 'active'
                        )
                      }
                      title={c.status === 'active' ? 'Pausar' : 'Ativar'}
                      className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50"
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOrArchive(c.id)}
                      title={
                        c.usageCount > 0
                          ? 'Encerrar (histórico preservado)'
                          : 'Excluir cupom'
                      }
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
