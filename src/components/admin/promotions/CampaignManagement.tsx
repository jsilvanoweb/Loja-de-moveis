import { useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  X,
} from 'lucide-react';
import {
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_STATUS_STYLES,
  buildPromotionWhatsAppMessage,
} from '../../../data/promotionConfig';
import { STORE_CONFIG } from '../../../data/storeConfig';
import type { Campaign } from '../../../types/promotion';
import { buildWhatsAppUrl } from '../../../utils/whatsapp';
import { CampaignForm } from './CampaignForm';

interface CampaignManagementProps {
  campaigns: Campaign[];
  onSave: (
    input: Omit<Campaign, 'id' | 'createdAt'> & { id?: string }
  ) => void;
}

export function CampaignManagement({
  campaigns,
  onSave,
}: CampaignManagementProps) {
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [creating, setCreating] = useState(false);
  const [waCampaign, setWaCampaign] = useState<Campaign | null>(null);

  if (creating || editing) {
    return (
      <CampaignForm
        initial={editing}
        onSave={(payload) => {
          onSave(payload);
          setEditing(null);
          setCreating(false);
        }}
        onCancel={() => {
          setEditing(null);
          setCreating(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-brand-950">
            Campanhas Promocionais Comerciais
          </h3>
          <p className="text-stone-500">
            Black Friday, Semana do Consumidor, Liquidações, Aniversário e ações
            programadas (Fuso: America/Sao_Paulo).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="h-9 px-4 rounded-xl bg-brand-900 text-white font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Nova Campanha
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {campaigns.map((camp) => (
          <div
            key={camp.id}
            className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden shadow-xs flex flex-col justify-between"
          >
            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: camp.accentColor }}
                  >
                    <Megaphone className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-extrabold text-brand-950">
                        {camp.name}
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          CAMPAIGN_STATUS_STYLES[camp.status]
                        }`}
                      >
                        {CAMPAIGN_STATUS_LABELS[camp.status]}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {camp.commercialTitle} • -{camp.discountPercent}% OFF
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setWaCampaign(camp)}
                    title="Divulgar no WhatsApp"
                    className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(camp)}
                    title="Editar campanha"
                    className="p-1.5 rounded-lg text-stone-600 hover:bg-stone-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-stone-600">{camp.subtitle}</p>
              <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  {new Date(camp.startDateTime).toLocaleString('pt-BR')} até{' '}
                  {new Date(camp.endDateTime).toLocaleString('pt-BR')}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {waCampaign && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-stone-100 pb-2">
              <strong className="text-sm text-brand-950">
                Divulgar Campanha via WhatsApp
              </strong>
              <button type="button" onClick={() => setWaCampaign(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              readOnly
              rows={6}
              value={buildPromotionWhatsAppMessage({
                campaignName: waCampaign.commercialTitle,
                conditions: waCampaign.subtitle,
                endDateTime: waCampaign.endDateTime,
              })}
              className="w-full rounded-xl border border-stone-200 p-3 bg-cream-50/40"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWaCampaign(null)}
                className="h-9 px-4 rounded-xl border border-stone-200 font-semibold"
              >
                Fechar
              </button>
              <a
                href={buildWhatsAppUrl(
                  STORE_CONFIG.whatsapp,
                  buildPromotionWhatsAppMessage({
                    campaignName: waCampaign.commercialTitle,
                    conditions: waCampaign.subtitle,
                    endDateTime: waCampaign.endDateTime,
                  })
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setWaCampaign(null)}
                className="h-9 px-4 rounded-xl bg-emerald-600 text-white font-bold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
