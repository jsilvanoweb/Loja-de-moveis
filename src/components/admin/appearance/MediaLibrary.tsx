import { useMemo, useState, type ChangeEvent } from 'react';
import {
  Check,
  Copy,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useAppearanceMutations,
  useCustomerReviewsQuery,
  useDraftAppearanceQuery,
  useInstitutionalPagesQuery,
  useMediaLibraryQuery,
} from '../../../hooks/useAppearance';
import { MEDIA_FOLDERS, MediaService } from '../../../services/mediaService';
import { useToast } from '../../../contexts/ToastContext';
import type { MediaAssetRecord, MediaFolder } from '../../../types/appearance';

interface MediaLibraryProps {
  pickerMode?: boolean;
  onSelectAsset?: (asset: MediaAssetRecord) => void;
  defaultFolder?: MediaFolder;
}

export function MediaLibrary({
  pickerMode = false,
  onSelectAsset,
  defaultFolder = 'Banners',
}: MediaLibraryProps) {
  const { showToast } = useToast();
  const { data: assets = [], refetch } = useMediaLibraryQuery();
  const { data: draftConfig } = useDraftAppearanceQuery();
  const { data: pages = [] } = useInstitutionalPagesQuery();
  const { data: reviews = [] } = useCustomerReviewsQuery();
  const { uploadMediaMutation } = useAppearanceMutations();

  const [selectedFolder, setSelectedFolder] = useState<'Todas' | MediaFolder>('Todas');
  const [uploadFolder, setUploadFolder] = useState<MediaFolder>(defaultFolder);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingAsset, setEditingAsset] = useState<MediaAssetRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editAlt, setEditAlt] = useState('');

  const filtered = useMemo(() => {
    return assets.filter((asset) => {
      if (selectedFolder !== 'Todas' && asset.folder !== selectedFolder) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return (
          asset.name.toLowerCase().includes(q) ||
          asset.altText.toLowerCase().includes(q) ||
          asset.folder.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [assets, selectedFolder, searchTerm]);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      for (const file of Array.from(files)) {
        const uploaded = await uploadMediaMutation.mutateAsync({
          file,
          folder: uploadFolder,
        });
        if (pickerMode && onSelectAsset) {
          onSelectAsset(uploaded);
        }
      }
      showToast('Imagem enviada com sucesso para a Biblioteca de Mídia!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao enviar imagem.',
        'error'
      );
    } finally {
      e.target.value = '';
    }
  }

  async function handleDelete(asset: MediaAssetRecord) {
    if (!draftConfig) return;
    try {
      await MediaService.deleteAssetIfUnused(asset, draftConfig, pages, reviews);
      await refetch();
      showToast(`Imagem "${asset.name}" removida da biblioteca.`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Imagem em uso, não foi possível excluir.',
        'error'
      );
    }
  }

  async function handleSaveMeta() {
    if (!editingAsset) return;
    await MediaService.updateAssetMetadata(editingAsset.id, {
      name: editName,
      altText: editAlt,
    });
    await refetch();
    setEditingAsset(null);
    showToast('Metadados da imagem atualizados.', 'success');
  }

  return (
    <div className="space-y-5">
      {/* Barra superior de upload e filtros */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              Biblioteca de Imagens & Mídia
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Armazenamento local seguro via IndexedDB (JPG, PNG, WebP, SVG/ICO até 2 MB).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={uploadFolder}
              onChange={(e) => setUploadFolder(e.target.value as MediaFolder)}
              className="h-10 px-3 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-700"
              aria-label="Pasta de destino do upload"
            >
              {MEDIA_FOLDERS.map((folder) => (
                <option key={folder} value={folder}>
                  Pasta: {folder}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer transition-colors">
              <Upload size={15} />
              <span>Enviar Imagem</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
                multiple={!pickerMode}
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-stone-100">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['Todas', ...MEDIA_FOLDERS] as const).map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setSelectedFolder(folder)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedFolder === folder
                    ? 'bg-brand-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {folder}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome ou alt..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-700"
            />
          </div>
        </div>
      </div>

      {/* Grade de imagens */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-10 text-center space-y-2">
          <FolderOpen size={32} className="mx-auto text-stone-400" />
          <p className="text-sm font-bold text-stone-700">
            Nenhuma imagem encontrada nesta pasta
          </p>
          <p className="text-xs text-stone-500">
            Faça upload de uma nova imagem acima ou selecione outra pasta.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((asset) => {
            const usage = draftConfig
              ? MediaService.getAssetUsage(asset, draftConfig, pages, reviews)
              : [];
            return (
              <article
                key={asset.id}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="aspect-[16/10] bg-stone-100 relative overflow-hidden">
                  <img
                    src={asset.urlOrData}
                    alt={asset.altText || asset.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-stone-900/75 text-white text-[10px] font-bold">
                    {asset.folder}
                  </span>
                  {usage.length > 0 && (
                    <span
                      title={usage.map((u) => `${u.area}: ${u.label}`).join(', ')}
                      className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold"
                    >
                      <Link2 size={10} />
                      Em uso ({usage.length})
                    </span>
                  )}
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-stone-900 truncate" title={asset.name}>
                      {asset.name}
                    </p>
                    <p className="text-[11px] text-stone-500 truncate mt-0.5">
                      Alt: {asset.altText || 'Sem descrição'}
                    </p>
                    <p className="text-[10px] text-stone-400 mt-1">
                      {MediaService.formatBytes(asset.sizeBytes)}
                      {asset.width && asset.height ? ` • ${asset.width}×${asset.height}px` : ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-stone-100">
                    {pickerMode && onSelectAsset ? (
                      <button
                        type="button"
                        onClick={() => onSelectAsset(asset)}
                        className="w-full py-2 px-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check size={14} />
                        Selecionar Imagem
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(asset.internalRef);
                            showToast(`Referência copiada: ${asset.internalRef}`, 'info');
                          }}
                          className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 cursor-pointer"
                          title="Copiar referência interna"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAsset(asset);
                            setEditName(asset.name);
                            setEditAlt(asset.altText);
                          }}
                          className="flex-1 py-1.5 px-2.5 rounded-lg border border-stone-200 text-[11px] font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                        >
                          Editar Info
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(asset)}
                          disabled={usage.length > 0}
                          className={`p-1.5 rounded-lg border text-xs ${
                            usage.length > 0
                              ? 'border-stone-100 text-stone-300 cursor-not-allowed'
                              : 'border-red-200 text-red-600 hover:bg-red-50 cursor-pointer'
                          }`}
                          title={
                            usage.length > 0
                              ? 'Em uso no layout atual'
                              : 'Excluir imagem'
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal de edição de metadados */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
                <ImageIcon size={16} className="text-brand-800" />
                Editar Imagem
              </h4>
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="p-1 rounded-lg hover:bg-stone-100"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nome do arquivo
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Texto alternativo (Alt SEO / Acessibilidade)
                </label>
                <input
                  type="text"
                  value={editAlt}
                  onChange={(e) => setEditAlt(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveMeta}
                className="px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold"
              >
                Salvar Metadados
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAssetRecord) => void;
  defaultFolder?: MediaFolder;
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  defaultFolder = 'Banners',
}: MediaPickerModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-stone-50 rounded-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-stone-200">
        <div className="bg-white px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              Selecionar Imagem da Biblioteca
            </h3>
            <p className="text-xs text-stone-500">
              Escolha uma mídia existente ou envie uma nova imagem diretamente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-600"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">
          <MediaLibrary
            pickerMode
            defaultFolder={defaultFolder}
            onSelectAsset={(asset) => {
              onSelect(asset);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
