import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Save, Trash2, Upload, X } from 'lucide-react';
import type { Category } from '../../../types';
import {
  slugifyText,
  type CategoryUpsertPayload,
} from '../../../services/categoryRepository';
import { readAndCompressImage } from '../../../utils/imageHelpers';
import { useToast } from '../../../contexts/ToastContext';
import { CATEGORY_ICON_OPTIONS } from '../../common/CategoryIcon';

interface CategoryFormModalProps {
  initialCategory?: Category | null;
  totalCategories: number;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (payload: CategoryUpsertPayload) => Promise<void>;
}

export function CategoryFormModal({
  initialCategory,
  totalCategories,
  isSaving,
  onClose,
  onSubmit,
}: CategoryFormModalProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(initialCategory);

  const [name, setName] = useState(initialCategory?.name ?? '');
  const [slug, setSlug] = useState(initialCategory?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [description, setDescription] = useState(initialCategory?.description ?? '');
  const [image, setImage] = useState(initialCategory?.image ?? '');
  const [iconName, setIconName] = useState(initialCategory?.iconName ?? 'Sofa');
  const [displayOrder, setDisplayOrder] = useState(
    String(initialCategory?.displayOrder ?? totalCategories + 1)
  );
  const [active, setActive] = useState(initialCategory?.active ?? true);
  const [featuredOnHome, setFeaturedOnHome] = useState(
    initialCategory?.featuredOnHome ?? true
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) {
      setSlug(slugifyText(value));
    }
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, 700);
      setImage(dataUrl);
      showToast('Imagem da categoria carregada.', 'success');
    } catch {
      showToast('Não foi possível processar a imagem.', 'error');
    } finally {
      e.target.value = '';
    }
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Informe o nome da categoria.';
    if (!slugifyText(slug || name)) next.slug = 'Informe um slug válido para a URL.';
    if (Number(displayOrder) < 1) {
      next.displayOrder = 'A ordem deve ser maior ou igual a 1.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) {
      showToast('Verifique os campos obrigatórios.', 'error');
      return;
    }

    await onSubmit({
      name,
      slug: slug || slugifyText(name),
      description,
      image,
      iconName,
      displayOrder: Math.max(1, Number(displayOrder) || 1),
      active,
      featuredOnHome,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-2xl max-h-[92vh] overflow-y-auto"
      >
        <div className="sticky top-0 bg-white/95 backdrop-blur-xs px-6 py-4 border-b border-stone-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-brand-950">
              {isEditing ? `Editar Categoria: ${initialCategory?.name}` : 'Nova Categoria'}
            </h2>
            <p className="text-xs text-stone-500">
              Configure exibição, slug, imagem ou ícone representativo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Nome da Categoria *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Ex.: Móveis para Sala"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                  errors.name
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-stone-200 focus:border-brand-700'
                }`}
              />
              {errors.name && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>
              )}
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Slug para URL *
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugifyText(e.target.value));
                }}
                placeholder="moveis-para-sala"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono focus:outline-none ${
                  errors.slug
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-stone-200 focus:border-brand-700'
                }`}
              />
              {errors.slug && (
                <p className="text-[11px] text-rose-600 mt-1">{errors.slug}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Ordem *
              </label>
              <input
                type="number"
                min="1"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>

            <div className="sm:col-span-12">
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Descrição
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva os tipos de móveis incluídos nesta categoria..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          {/* Imagem + Ícone */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start bg-stone-50 p-4 rounded-2xl border border-stone-200/80">
            <div className="sm:col-span-5 space-y-2.5">
              <label className="block text-xs font-bold text-stone-700">
                Imagem Representativa
              </label>
              {image ? (
                <div className="relative rounded-xl overflow-hidden border border-stone-200 bg-white">
                  <img
                    src={image}
                    alt="Prévia categoria"
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-white/90 text-rose-600 shadow-xs cursor-pointer"
                    title="Remover imagem (usará ícone)"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ) : (
                <div className="aspect-[4/3] rounded-xl border border-dashed border-stone-300 bg-white flex flex-col items-center justify-center text-stone-400 text-xs p-3 text-center">
                  <span>Sem foto — exibirá o ícone selecionado</span>
                </div>
              )}

              <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white border border-stone-200 hover:border-brand-700 text-xs font-bold text-brand-900 cursor-pointer">
                <Upload size={14} />
                <span>Enviar Imagem</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              <input
                type="url"
                value={image.startsWith('data:') ? '' : image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="Ou cole uma URL https://..."
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-brand-700"
              />
            </div>

            <div className="sm:col-span-7 space-y-2.5">
              <label className="block text-xs font-bold text-stone-700">
                Ícone Representativo
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {CATEGORY_ICON_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = iconName === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setIconName(opt.value)}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-brand-900 text-white border-brand-900'
                          : 'bg-white text-stone-600 border-stone-200 hover:border-brand-700'
                      }`}
                    >
                      <Icon size={17} />
                      <span className="truncate w-full text-center">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Flags */}
          <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-stone-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="rounded border-stone-300 text-brand-900"
              />
              <span>Categoria ativa (visível para clientes)</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featuredOnHome}
                onChange={(e) => setFeaturedOnHome(e.target.checked)}
                className="rounded border-stone-300 text-brand-900"
              />
              <span>Destacar na página inicial (Home)</span>
            </label>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-stone-100 bg-stone-50/70 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
          >
            <Save size={15} />
            <span>{isEditing ? 'Salvar Categoria' : 'Cadastrar Categoria'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
