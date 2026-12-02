import { useState } from 'react';
import { FolderOpen, Image as ImageIcon, Trash2 } from 'lucide-react';
import type { BrandIdentitySettings, MediaAssetRecord } from '../../../types/appearance';
import { MediaPickerModal } from './MediaLibrary';

interface BrandSettingsProps {
  brand: BrandIdentitySettings;
  sectionMode: 'identity' | 'logos';
  onChange: (next: BrandIdentitySettings) => void;
}

type LogoSlotKey = 'mainLogo' | 'altLogo' | 'darkLogo' | 'favicon' | 'ogShareImage';

export function BrandSettings({ brand, sectionMode, onChange }: BrandSettingsProps) {
  const [pickerTarget, setPickerTarget] = useState<LogoSlotKey | null>(null);

  function updateField<K extends keyof BrandIdentitySettings>(
    key: K,
    value: BrandIdentitySettings[K]
  ) {
    onChange({ ...brand, [key]: value });
  }

  function handleSelectMedia(asset: MediaAssetRecord) {
    if (!pickerTarget) return;
    onChange({ ...brand, [pickerTarget]: asset.urlOrData });
    setPickerTarget(null);
  }

  const logoSlots: {
    key: LogoSlotKey;
    label: string;
    helper: string;
    darkPreview?: boolean;
  }[] = [
    {
      key: 'mainLogo',
      label: 'Logotipo Principal (Cabeçalho Claro)',
      helper: 'Deixe vazio para exibir o ícone vetorial padrão + nome da marca.',
    },
    {
      key: 'altLogo',
      label: 'Logotipo Alternativo / Compacto',
      helper: 'Usado como alternativa em layouts secundários.',
    },
    {
      key: 'darkLogo',
      label: 'Logotipo para Fundo Escuro (Rodapé)',
      helper: 'Versão branca ou clara para contraste sobre o rodapé escuro.',
      darkPreview: true,
    },
    {
      key: 'favicon',
      label: 'Favicon do Navegador',
      helper: 'Ícone quadrado (PNG, SVG ou ICO) aplicado à aba da loja.',
    },
    {
      key: 'ogShareImage',
      label: 'Imagem de Compartilhamento Social (OG Image)',
      helper: 'Exibida ao compartilhar o link da loja em redes sociais.',
    },
  ];

  return (
    <div className="space-y-6">
      {sectionMode === 'identity' ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              Identidade Visual & Dados Comerciais
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Personalize a apresentação da marca no cabeçalho, rodapé e metadados da vitrine.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Nome Comercial da Loja
              </label>
              <input
                type="text"
                value={brand.storeName}
                onChange={(e) => updateField('storeName', e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Nome Curto / Abreviação
              </label>
              <input
                type="text"
                value={brand.shortName}
                onChange={(e) => updateField('shortName', e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Slogan Principal
              </label>
              <input
                type="text"
                value={brand.slogan}
                onChange={(e) => updateField('slogan', e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Segmento de Atuação
              </label>
              <input
                type="text"
                value={brand.segment}
                onChange={(e) => updateField('segment', e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Descrição Institucional da Marca
            </label>
            <textarea
              rows={3}
              value={brand.description}
              onChange={(e) => updateField('description', e.target.value)}
              className="w-full p-3.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-stone-100">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Telefone de Atendimento
              </label>
              <input
                type="text"
                value={brand.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                WhatsApp (somente números com DDI)
              </label>
              <input
                type="text"
                value={brand.whatsapp}
                onChange={(e) => updateField('whatsapp', e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                E-mail Comercial
              </label>
              <input
                type="email"
                value={brand.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">CNPJ</label>
              <input
                type="text"
                value={brand.cnpj}
                onChange={(e) => updateField('cnpj', e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Endereço Comercial
              </label>
              <input
                type="text"
                value={brand.address}
                onChange={(e) => updateField('address', e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-sm"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-stone-900">
                Logotipos, Favicon & Compartilhamento
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Selecione ativos da Biblioteca de Mídia ou utilize a marca vetorial nativa.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-stone-600">Exibição:</label>
              <select
                value={brand.logoMode}
                onChange={(e) =>
                  updateField(
                    'logoMode',
                    e.target.value as BrandIdentitySettings['logoMode']
                  )
                }
                className="h-9 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
              >
                <option value="svg_plus_text">Logo + Nome & Slogan</option>
                <option value="image_only">Somente Imagem do Logo</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Texto Alternativo (Alt do Logotipo)
            </label>
            <input
              type="text"
              value={brand.logoAltText}
              onChange={(e) => updateField('logoAltText', e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-sm max-w-lg"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {logoSlots.map((slot) => {
              const currentSrc = brand[slot.key];
              return (
                <div
                  key={slot.key}
                  className="rounded-2xl border border-stone-200 p-4 space-y-3"
                >
                  <div>
                    <p className="text-xs font-extrabold text-stone-900">{slot.label}</p>
                    <p className="text-[11px] text-stone-500">{slot.helper}</p>
                  </div>

                  <div
                    className={`h-24 rounded-xl border border-dashed border-stone-300 flex items-center justify-center p-3 overflow-hidden ${
                      slot.darkPreview ? 'bg-brand-950' : 'bg-stone-50'
                    }`}
                  >
                    {currentSrc ? (
                      <img
                        src={currentSrc}
                        alt={slot.label}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-stone-400">
                        <ImageIcon size={16} />
                        <span>Usando padrão do sistema</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerTarget(slot.key)}
                      className="flex-1 py-2 px-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen size={13} />
                      <span>{currentSrc ? 'Trocar Imagem' : 'Escolher da Biblioteca'}</span>
                    </button>
                    {currentSrc && (
                      <button
                        type="button"
                        onClick={() => updateField(slot.key, '')}
                        className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Remover imagem personalizada"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        defaultFolder="Logotipos"
        onClose={() => setPickerTarget(null)}
        onSelect={handleSelectMedia}
      />
    </div>
  );
}
