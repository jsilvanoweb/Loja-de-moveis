import { Clock } from 'lucide-react';
import { DELIVERY_STATUS_STYLES } from '../../data/shippingConfig';
import type { DeliveryTimelineEvent } from '../../types/shipping';

interface DeliveryTimelineProps {
  events: DeliveryTimelineEvent[];
}

export function DeliveryTimeline({ events }: DeliveryTimelineProps) {
  return (
    <div className="space-y-3">
      {events.map((ev) => (
        <div
          key={ev.id}
          className="flex items-start gap-3 border-l-2 border-brand-200 pl-3.5 py-0.5"
        >
          <Clock className="w-3.5 h-3.5 text-gold-600 shrink-0 mt-1" />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold text-brand-950">{ev.title}</p>
                {ev.status && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      DELIVERY_STATUS_STYLES[ev.status]
                    }`}
                  >
                    {ev.status}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-stone-400">
                {new Date(ev.createdAt).toLocaleString('pt-BR')} • {ev.actor}
              </span>
            </div>
            <p className="text-xs text-stone-600 mt-0.5">{ev.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
