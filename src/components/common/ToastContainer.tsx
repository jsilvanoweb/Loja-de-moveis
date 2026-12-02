import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles = {
          success: 'bg-brand-900 text-white border-brand-700',
          info: 'bg-stone-800 text-white border-stone-700',
          warning: 'bg-amber-500 text-stone-950 border-amber-400',
          error: 'bg-red-600 text-white border-red-500',
        }[toast.type];

        const Icon = {
          success: CheckCircle2,
          info: Info,
          warning: AlertTriangle,
          error: XCircle,
        }[toast.type];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${styles}`}
          >
            <Icon size={18} className="shrink-0" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-75 hover:opacity-100 p-0.5 rounded"
              aria-label="Fechar notificação"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
