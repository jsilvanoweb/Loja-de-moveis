import { Activity, Boxes, Package, Settings, ShoppingBag } from 'lucide-react';
import type { AdminActivityItem } from '../../types/admin';

interface RecentActivitiesProps {
  activities: AdminActivityItem[];
}

const ACTIVITY_ICONS = {
  order: ShoppingBag,
  stock: Boxes,
  product: Package,
  system: Settings,
};

export function RecentActivities({ activities }: RecentActivitiesProps) {
  return (
    <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs flex flex-col">
      <div className="px-5 py-4 border-b border-stone-100 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-900 flex items-center justify-center">
          <Activity size={16} />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-stone-900">
            Atividades Recentes
          </h2>
          <p className="text-xs text-stone-500">Últimos eventos registrados no painel</p>
        </div>
      </div>

      <div className="p-4 space-y-3 flex-1">
        {activities.map((item) => {
          const Icon = ACTIVITY_ICONS[item.type];
          return (
            <div
              key={item.id}
              className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-stone-50 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-900 flex items-center justify-center shrink-0 mt-0.5">
                <Icon size={15} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-stone-800 leading-snug">
                  <strong className="font-bold text-stone-900">{item.user}</strong>{' '}
                  {item.action}
                </p>
                <div className="flex items-center gap-2 mt-1 text-[11px] text-stone-400">
                  <span className="font-semibold text-brand-800">{item.module}</span>
                  <span>•</span>
                  <span>{item.timestamp}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
