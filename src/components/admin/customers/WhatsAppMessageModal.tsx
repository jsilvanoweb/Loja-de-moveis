import { useEffect, useState } from 'react';
import { ExternalLink, MessageCircle, X } from 'lucide-react';
import type { Customer } from '../../../types/customer';
import { CUSTOMER_MODULE_CONFIG } from '../../../data/customerConfig';
import { buildWhatsAppUrl } from '../../../utils/whatsapp';
import { onlyDigits } from '../../../utils/validators';

interface WhatsAppMessageModalProps {
  customer: Customer | null;
  onClose: () => void;
}

export function WhatsAppMessageModal({
  customer,
  onClose,
}: WhatsAppMessageModalProps) {
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (customer) {
      const templates = CUSTOMER_MODULE_CONFIG.whatsappTemplates(customer.name);
      setMessage(templates[0]?.text ?? '');
    }
  }, [customer]);

  if (!customer) return null;

  const targetPhone = customer.whatsapp || customer.phone;
  const hasPhone = onlyDigits(targetPhone).length >= 10;
  const templates = CUSTOMER_MODULE_CONFIG.whatsappTemplates(customer.name);
  const waUrl = hasPhone ? buildWhatsAppUrl(targetPhone, message) : '#';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-lg p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <MessageCircle size={20} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                Conversa via WhatsApp
              </h2>
              <p className="text-xs text-stone-500">
                {customer.name} • {targetPhone || 'Sem número cadastrado'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-bold text-stone-700">
            Modelos rápidos de mensagem:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setMessage(tpl.text)}
                className="px-2.5 py-1 rounded-full bg-stone-100 hover:bg-brand-50 text-[11px] font-semibold text-stone-700 hover:text-brand-900 cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            Mensagem personalizada (não é enviada automaticamente):
          </label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3 rounded-xl border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-brand-700"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          {hasPhone ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <span>Abrir no WhatsApp</span>
              <ExternalLink size={14} />
            </a>
          ) : (
            <span className="px-4 py-2 rounded-xl bg-stone-200 text-stone-500 text-xs font-semibold">
              Número inválido
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
