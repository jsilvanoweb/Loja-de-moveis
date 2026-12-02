import { useMemo, useState } from 'react';
import { AlertTriangle, Calendar } from 'lucide-react';
import {
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_STATUS_STYLES,
} from '../../../data/promotionConfig';
import { CampaignService } from '../../../services/campaignService';
import type { Campaign } from '../../../types/promotion';

interface CampaignCalendarProps {
  campaigns: Campaign[];
}

type ViewMode = 'daily' | 'weekly' | 'monthly' | 'list';

export function CampaignCalendar({ campaigns }: CampaignCalendarProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [focusDate, setFocusDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const conflicts = useMemo(
    () => CampaignService.detectCalendarConflicts(),
    [campaigns]
  );

  const visible = useMemo(() => {
    if (viewMode === 'list') return campaigns;
    if (viewMode === 'daily') {
      return campaigns.filter(
        (c) =>
          c.startDateTime.slice(0, 10) <= focusDate &&
          c.endDateTime.slice(0, 10) >= focusDate
      );
    }
    if (viewMode === 'weekly') {
      const base = new Date(`${focusDate}T12:00:00`).getTime();
      const weekEnd = new Date(base + 7 * 86400000).toISOString().slice(0, 10);
      return campaigns.filter(
        (c) =>
          c.startDateTime.slice(0, 10) <= weekEnd &&
          c.endDateTime.slice(0, 10) >= focusDate
      );
    }
    const ym = focusDate.slice(0, 7);
    return campaigns.filter(
      (c) => c.startDateTime.slice(0, 7) <= ym && c.endDateTime.slice(0, 7) >= ym
    );
  }, [campaigns, viewMode, focusDate]);

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-brand-900" />
            Calendário Promocional
          </h3>
          <p className="text-stone-500">
            Campanhas programadas, ativas, encerradas e detecção automática de
            conflitos.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['daily', 'Diária'],
              ['weekly', 'Semanal'],
              ['monthly', 'Mensal'],
              ['list', 'Todas'],
            ] as [ViewMode, string][]
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`px-3 py-1.5 rounded-xl font-bold border ${
                viewMode === id
                  ? 'bg-brand-900 text-white border-brand-900'
                  : 'bg-cream-50 text-stone-700 border-stone-200'
              }`}
            >
              {lbl}
            </button>
          ))}
          {viewMode !== 'list' && (
            <input
              type="date"
              value={focusDate}
              onChange={(e) => setFocusDate(e.target.value)}
              className="h-8 px-2 rounded-xl border border-stone-200"
            />
          )}
        </div>
      </div>

      {conflicts.length > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            Conflitos de Produtos/Categorias Detectados ({conflicts.length})
          </p>
          {conflicts.map((cf) => (
            <p key={cf.id} className="text-[11px]">
              • <strong>{cf.campaignA}</strong> × <strong>{cf.campaignB}</strong>:{' '}
              {cf.reason}
            </p>
          ))}
        </div>
      )}

      <div className="divide-y divide-stone-100">
        {visible.length === 0 ? (
          <p className="py-8 text-center text-stone-500">
            Nenhuma campanha para o recorte selecionado.
          </p>
        ) : (
          visible.map((c) => (
            <div
              key={c.id}
              className="py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-bold text-brand-950">{c.name}</p>
                <p className="text-stone-500">
                  {new Date(c.startDateTime).toLocaleDateString('pt-BR')} até{' '}
                  {new Date(c.endDateTime).toLocaleDateString('pt-BR')} •
                  Prioridade {c.priority}
                </p>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  CAMPAIGN_STATUS_STYLES[c.status]
                }`}
              >
                {CAMPAIGN_STATUS_LABELS[c.status]}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
