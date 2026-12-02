import { useState } from 'react';
import { ExternalLink, MessageCircle, X } from 'lucide-react';
import { buildOrderWhatsAppTemplates } from '../../../data/orderConfig';
import type { Order } from '../../../types/order';
import { buildWhatsAppUrl } from '../../../utils/whatsapp';

interface OrderWhatsAppModalProps {
  order: Order | null;
  onClose: () => void;
}

export function OrderWhatsAppModal({
  order,
  onClose,
}: OrderWhatsAppModalProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState('confirm');
  const [customMessage, setCustomMessage] = useState('');

  if (!order) return null;

  const templates = buildOrderWhatsAppTemplates(order);
  const activeTemplate =
    templates.find((t) => t.id === selectedTemplateId) ?? templates[0];
  const currentMessage = customMessage || activeTemplate.text;
  const whatsappUrl = buildWhatsAppUrl(order.customerPhoneSnapshot, currentMessage);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-brand-950 text-white">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold">
                WhatsApp — Pedido {order.orderNumber}
              </h3>
              <p className="text-[11px] text-white/75">
                {order.customerNameSnapshot} • {order.customerPhoneSnapshot}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <p className="text-xs font-bold text-stone-700 mb-2">
              Modelo de mensagem
            </p>
            <div className="grid grid-cols-2 gap-2">
              {templates.map((tpl) => {
                const active = tpl.id === activeTemplate.id && !customMessage;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setSelectedTemplateId(tpl.id);
                      setCustomMessage('');
                    }}
                    className={`text-left px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-brand-900 text-white border-brand-900'
                        : 'bg-cream-50 text-stone-700 border-stone-200 hover:border-brand-700'
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Prévia da mensagem (editável)
            </label>
            <textarea
              rows={5}
              value={currentMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full rounded-xl border border-stone-200 p-3 text-xs text-brand-950 bg-cream-50/50 focus:outline-none focus:ring-2 focus:ring-brand-900/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Fechar
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir no WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
