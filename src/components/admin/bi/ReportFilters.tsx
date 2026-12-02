import { Calendar } from 'lucide-react';
import { resolveBiDateRange } from '../../../services/metricsService';
import type { BiDateRange, BiPeriodPreset } from '../../../types/bi';

interface ReportFiltersProps {
  range: BiDateRange;
  onChange: (next: BiDateRange) => void;
  label?: string;
}

const PRESETS: { id: BiPeriodPreset; label: string }[] = [
  { id: 'today', label: 'Hoje' },
  { id: 'yesterday', label: 'Ontem' },
  { id: '7d', label: 'Últimos 7 dias' },
  { id: '30d', label: 'Últimos 30 dias' },
  { id: 'this_month', label: 'Este mês' },
  { id: 'last_month', label: 'Mês anterior' },
  { id: '90d', label: 'Últimos 90 dias' },
  { id: 'this_quarter', label: 'Este trimestre' },
  { id: 'this_year', label: 'Este ano' },
  { id: 'custom', label: 'Personalizado' },
];

export function ReportFilters({
  range,
  onChange,
  label = 'Período:',
}: ReportFiltersProps) {
  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-500 mr-1">
          <Calendar size={14} />
          {label}
        </span>
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() =>
              onChange(resolveBiDateRange(p.id, range.startDate, range.endDate))
            }
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              range.preset === p.id
                ? 'bg-brand-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs">
        <input
          type="date"
          value={range.startDate}
          onChange={(e) =>
            onChange(resolveBiDateRange('custom', e.target.value, range.endDate))
          }
          className="h-8 px-2.5 rounded-lg border border-stone-200 bg-stone-50 text-xs font-semibold"
          aria-label="Data inicial do relatório"
        />
        <span className="text-stone-400">até</span>
        <input
          type="date"
          value={range.endDate}
          onChange={(e) =>
            onChange(resolveBiDateRange('custom', range.startDate, e.target.value))
          }
          className="h-8 px-2.5 rounded-lg border border-stone-200 bg-stone-50 text-xs font-semibold"
          aria-label="Data final do relatório"
        />
      </div>
    </div>
  );
}
