import { Clock, ShieldCheck, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import type {
  BusinessCommercialSettings,
  MaintenanceSettingsState,
} from '../../types/settings';

interface MaintenanceScreenProps {
  maintenance: MaintenanceSettingsState;
  business: BusinessCommercialSettings;
}

export function MaintenanceScreen({
  maintenance,
  business,
}: MaintenanceScreenProps) {
  return (
    <div className="min-h-screen bg-[#f6f4ef] flex flex-col items-center justify-center p-6">
      <div className="max-w-xl w-full bg-white rounded-3xl border border-stone-200 shadow-xl p-8 sm:p-10 text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-900 text-gold-400 flex items-center justify-center shadow-md">
          <Wrench size={30} />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-800">
            {business.storeName}
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
            {maintenance.publicTitle}
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            {maintenance.publicMessage}
          </p>
        </div>

        {maintenance.expectedReturnText && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
            <Clock size={14} />
            {maintenance.expectedReturnText}
          </div>
        )}

        <div className="pt-4 border-t border-stone-100 text-xs text-stone-500 space-y-2">
          <p>
            Atendimento:{' '}
            <strong className="text-stone-800">{business.servicePhone}</strong> •{' '}
            <strong className="text-stone-800">{business.serviceEmail}</strong>
          </p>
          {maintenance.showAdminBypassNotice && (
            <div className="pt-2">
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 transition-colors"
              >
                <ShieldCheck size={14} /> Acesso Administrativo (/admin)
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
