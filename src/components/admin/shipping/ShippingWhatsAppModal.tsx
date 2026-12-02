import { useState } from 'react';
import { ExternalLink, MessageCircle, X } from 'lucide-react';
import { buildDeliveryWhatsAppTemplates } from '../../../data/shippingConfig';
import type { Shipment } from '../../../types/shipping';
import { buildWhatsAppUrl } from '../../../utils/whatsapp';

interface ShippingWhatsAppModalProps {
  shipment: Shipment | null;
  onClose: () => void;
}

export function ShippingWhatsAppModal({
  shipment,
  onClose,
}: ShippingWhatsAppModalProps) {
  const [selectedId, setSelectedId] = useState('scheduled');
  const [customMsg, setCustomMsg] = useState('');

  if (!shipment) return null;

  const templates = buildDeliveryWhatsAppTemplates(shipment);
  const active = templates.find((t) => t.id === selectedId) ?? templates[0];
  const currentMessage = customMsg || active.text;
  const whatsappUrl = buildWhatsAppUrl(
    shipment.customerPhoneSnapshot,
    currentMessage
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden">
        <div className="px-5 py-4 bg-brand-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold">
                WhatsApp Logístico — {shipment.orderNumber}
              </h3>
              <p className="text-[11px] text-white/75">
                {shipment.customerNameSnapshot} • {shipment.deliveryCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-2">
            {templates.map((tpl) => {
              const isSelected = tpl.id === active.id && !customMsg;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(tpl.id);
                    setCustomMsg('');
                  }}
                  className={`text-left px-3 py-2 rounded-xl font-semibold border ${
                    isSelected
                      ? 'bg-brand-900 text-white border-brand-900'
                      : 'bg-cream-50 text-stone-700 border-stone-200'
                  }`}
                >
                  {tpl.label}
                </button>
              );
            })}
          </div>

          <textarea
            rows={5}
            value={currentMessage}
            onChange={(e) => setCustomMsg(e.target.value)}
            className="w-full rounded-xl border border-stone-200 p-3 bg-cream-50/40"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-stone-200 font-semibold text-stone-600"
            >
              Fechar
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir conversa no WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
