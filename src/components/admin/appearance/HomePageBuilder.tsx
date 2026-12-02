import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  FolderOpen,
  GripVertical,
  LayoutGrid,
  Plus,
  Trash2,
} from 'lucide-react';
import { SECTION_LIBRARY_CATALOG } from '../../../data/themesSeed';
import { sanitizeHref } from '../../../services/appearanceService';
import type {
  HomeSectionConfig,
  HomeSectionType,
  MediaAssetRecord,
  StoreAppearanceConfig,
} from '../../../types/appearance';
import { ResponsivePreview } from './ResponsivePreview';
import { MediaPickerModal } from './MediaLibrary';

interface HomePageBuilderProps {
  config: StoreAppearanceConfig;
  mode: 'builder' | 'sections-list';
  onChangeSections: (next: HomeSectionConfig[]) => void;
}

export function HomePageBuilder({
  config,
  mode,
  onChangeSections,
}: HomePageBuilderProps) {
  const ordered = [...config.sections].sort((a, b) => a.order - b.order);
  const [selectedId, setSelectedId] = useState<string>(ordered[0]?.id ?? '');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryCategory, setLibraryCategory] = useState<string>('Todas');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const selected = ordered.find((s) => s.id === selectedId) ?? ordered[0];

  function saveNormalized(nextList: HomeSectionConfig[]) {
    const normalized = nextList.map((s, idx) => ({ ...s, order: idx + 1 }));
    onChangeSections(normalized);
  }

  function updateSelected(patch: Partial<HomeSectionConfig>) {
    if (!selected) return;
    saveNormalized(
      ordered.map((s) =>
        s.id === selected.id
          ? {
              ...s,
              ...patch,
              ctaHref:
                patch.ctaHref !== undefined ? sanitizeHref(patch.ctaHref) : s.ctaHref,
            }
          : s
      )
    );
  }

  function addSectionFromLibrary(type: HomeSectionType) {
    const meta = SECTION_LIBRARY_CATALOG.find((m) => m.type === type);
    const id = `sec-${type}-${Date.now()}`;
    const newSection: HomeSectionConfig = {
      id,
      type,
      name: meta?.label || type,
      enabled: true,
      order: ordered.length + 1,
      title: meta?.defaultTitle || 'Nova Seção',
      subtitle: meta?.defaultSubtitle || '',
      eyebrow: 'DESTAQUE',
      ctaLabel: 'Ver mais',
      ctaHref: '/produtos',
      alignment: 'left',
      spacing: 'md',
      visibility: { desktop: true, tablet: true, mobile: true },
    };
    saveNormalized([...ordered, newSection]);
    setSelectedId(id);
    setLibraryOpen(false);
  }

  function moveSection(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;
    const copy = [...ordered];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    saveNormalized(copy);
  }

  function handleDrop(targetIndex: number) {
    if (dragIndex === null || dragIndex === targetIndex) return;
    const copy = [...ordered];
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(targetIndex, 0, moved);
    setDragIndex(null);
    saveNormalized(copy);
  }

  function duplicateSection(sec: HomeSectionConfig) {
    const copy: HomeSectionConfig = {
      ...sec,
      id: `sec-${sec.type}-${Date.now()}`,
      name: `${sec.name} (Cópia)`,
      order: ordered.length + 1,
    };
    saveNormalized([...ordered, copy]);
    setSelectedId(copy.id);
  }

  function handleSelectImage(asset: MediaAssetRecord) {
    updateSelected({
      image: asset.urlOrData,
      imageAlt: selected?.imageAlt || asset.altText,
    });
    setPickerOpen(false);
  }

  const filteredCatalog = SECTION_LIBRARY_CATALOG.filter(
    (item) => libraryCategory === 'Todas' || item.category === libraryCategory
  );

  return (
    <div className="space-y-5">
      {/* Cabeçalho do Editor */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <LayoutGrid size={17} className="text-brand-800" />
            {mode === 'builder'
              ? 'Editor Visual da Página Inicial'
              : 'Gerenciador de Seções da Home'}
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Arraste ou reordene blocos, clique na prévia para editar e adicione qualquer uma das 24 seções da biblioteca.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLibraryOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
        >
          <Plus size={15} />
          <span>{libraryOpen ? 'Fechar Biblioteca' : 'Adicionar Seção (24 tipos)'}</span>
        </button>
      </div>

      {/* Biblioteca de Seções */}
      {libraryOpen && (
        <div className="bg-white rounded-2xl border border-brand-200 p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-extrabold text-stone-900">
              Biblioteca de Seções Disponíveis
            </p>
            <div className="flex flex-wrap gap-1.5">
              {['Todas', 'Destaques', 'Produtos', 'Conteúdo', 'Conversão'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLibraryCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                    libraryCategory === cat
                      ? 'bg-brand-900 text-white'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[340px] overflow-y-auto pr-1">
            {filteredCatalog.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => addSectionFromLibrary(item.type)}
                className="text-left p-3.5 rounded-xl border border-stone-200 hover:border-brand-700 hover:bg-brand-50/50 transition-all cursor-pointer"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                  {item.category}
                </span>
                <p className="text-xs font-extrabold text-stone-900 mt-0.5">
                  {item.label}
                </p>
                <p className="text-[11px] text-stone-500 mt-1 leading-snug">
                  {item.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Layout 3 colunas no Builder ou 2 colunas na Lista */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Coluna Esquerda: Lista Ordenável de Seções */}
        <div
          className={`${
            mode === 'builder' ? 'xl:col-span-3' : 'xl:col-span-5'
          } bg-white rounded-2xl border border-stone-200 p-4 space-y-2.5`}
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-stone-500 px-1">
            Ordem das Seções ({ordered.length})
          </p>

          {ordered.map((sec, idx) => {
            const isActive = selected?.id === sec.id;
            return (
              <div
                key={sec.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(idx)}
                onClick={() => setSelectedId(sec.id)}
                className={`p-3 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? 'border-brand-900 bg-brand-50'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical size={15} className="text-stone-400 shrink-0 cursor-grab" />
                    <span className="text-[11px] font-mono text-stone-400">#{idx + 1}</span>
                    <span className="text-xs font-bold text-stone-900 truncate">
                      {sec.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      saveNormalized(
                        ordered.map((s) =>
                          s.id === sec.id ? { ...s, enabled: !s.enabled } : s
                        )
                      );
                    }}
                    className={`p-1 rounded-lg ${
                      sec.enabled ? 'text-emerald-700' : 'text-stone-400'
                    }`}
                    title={sec.enabled ? 'Ocultar seção' : 'Ativar seção'}
                  >
                    {sec.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between gap-1 pt-2 border-t border-stone-100">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSection(idx, -1);
                      }}
                      disabled={idx === 0}
                      className="p-1 rounded border border-stone-200 bg-white disabled:opacity-30 cursor-pointer"
                      aria-label="Mover seção para cima"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSection(idx, 1);
                      }}
                      disabled={idx === ordered.length - 1}
                      className="p-1 rounded border border-stone-200 bg-white disabled:opacity-30 cursor-pointer"
                      aria-label="Mover seção para baixo"
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateSection(sec);
                      }}
                      className="p-1 rounded border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 cursor-pointer"
                      title="Duplicar seção"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        saveNormalized(ordered.filter((s) => s.id !== sec.id));
                      }}
                      className="p-1 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Remover seção"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Coluna Central (apenas no Builder): Prévia Interativa */}
        {mode === 'builder' && (
          <div className="xl:col-span-6">
            <ResponsivePreview
              config={config}
              editorMode
              selectedSectionId={selected?.id}
              onSelectSection={(id) => setSelectedId(id)}
              showChrome={false}
            />
          </div>
        )}

        {/* Coluna Direita: Inspetor da Seção Selecionada */}
        <div
          className={`${
            mode === 'builder' ? 'xl:col-span-3' : 'xl:col-span-7'
          } bg-white rounded-2xl border border-stone-200 p-4 space-y-4`}
        >
          {selected ? (
            <>
              <div className="border-b border-stone-100 pb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                  Propriedades da Seção
                </span>
                <h4 className="text-sm font-extrabold text-stone-900 mt-0.5">
                  {selected.name}
                </h4>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Nome Interno no Editor
                  </label>
                  <input
                    type="text"
                    value={selected.name}
                    onChange={(e) => updateSelected({ name: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Título Exibido na Loja
                  </label>
                  <input
                    type="text"
                    value={selected.title}
                    onChange={(e) => updateSelected({ title: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Subtítulo / Descrição Curta
                  </label>
                  <textarea
                    rows={2}
                    value={selected.subtitle}
                    onChange={(e) => updateSelected({ subtitle: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-stone-200 text-xs"
                  />
                </div>

                {(selected.type === 'brand_story' ||
                  selected.type === 'institutional_text' ||
                  selected.type === 'video_banner') && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        Texto Completo do Bloco
                      </label>
                      <textarea
                        rows={3}
                        value={selected.bodyText ?? ''}
                        onChange={(e) => updateSelected({ bodyText: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-stone-200 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-stone-700">
                        Imagem do Bloco
                      </label>
                      <button
                        type="button"
                        onClick={() => setPickerOpen(true)}
                        className="w-full py-2 px-3 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FolderOpen size={14} />
                        Escolher da Biblioteca
                      </button>
                    </div>
                  </>
                )}

                {selected.type === 'featured_products' ||
                selected.type === 'flash_offers' ||
                selected.type === 'launches_grid' ||
                selected.type === 'best_sellers' ||
                selected.type === 'recommended_products' ? (
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Vitrine Vinculada
                    </label>
                    <select
                      value={selected.showcaseId ?? ''}
                      onChange={(e) =>
                        updateSelected({ showcaseId: e.target.value || undefined })
                      }
                      className="w-full h-9 px-3 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="">Automático pelo tipo da seção</option>
                      {config.showcases.map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          {sc.title}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Botão (CTA)
                    </label>
                    <input
                      type="text"
                      value={selected.ctaLabel ?? ''}
                      onChange={(e) => updateSelected({ ctaLabel: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-xl border border-stone-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Link
                    </label>
                    <input
                      type="text"
                      value={selected.ctaHref ?? ''}
                      onChange={(e) => updateSelected({ ctaHref: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-xl border border-stone-200 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Alinhamento
                    </label>
                    <select
                      value={selected.alignment}
                      onChange={(e) =>
                        updateSelected({
                          alignment: e.target.value as HomeSectionConfig['alignment'],
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="left">Esquerda</option>
                      <option value="center">Centralizado</option>
                      <option value="right">Direita</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Espaçamento
                    </label>
                    <select
                      value={selected.spacing}
                      onChange={(e) =>
                        updateSelected({
                          spacing: e.target.value as HomeSectionConfig['spacing'],
                        })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-stone-200 text-xs"
                    >
                      <option value="none">Nenhum</option>
                      <option value="sm">Compacto</option>
                      <option value="md">Médio</option>
                      <option value="lg">Amplo</option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-stone-700 mb-1.5">
                    Visibilidade por Dispositivo
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { key: 'desktop', label: 'Desktop' },
                        { key: 'tablet', label: 'Tablet' },
                        { key: 'mobile', label: 'Mobile' },
                      ] as const
                    ).map((dev) => (
                      <label
                        key={dev.key}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selected.visibility?.[dev.key] ?? true}
                          onChange={(e) =>
                            updateSelected({
                              visibility: {
                                desktop: selected.visibility?.desktop ?? true,
                                tablet: selected.visibility?.tablet ?? true,
                                mobile: selected.visibility?.mobile ?? true,
                                [dev.key]: e.target.checked,
                              },
                            })
                          }
                          className="accent-brand-900"
                        />
                        {dev.label}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-stone-500">
              Selecione uma seção para editar suas configurações.
            </p>
          )}
        </div>
      </div>

      <MediaPickerModal
        open={pickerOpen}
        defaultFolder="Institucional"
        onClose={() => setPickerOpen(false)}
        onSelect={handleSelectImage}
      />
    </div>
  );
}
