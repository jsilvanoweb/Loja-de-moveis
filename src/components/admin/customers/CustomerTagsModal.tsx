import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { CustomerTag, TagColorKey } from '../../../types/customer';
import { TAG_COLOR_STYLES } from '../../../data/customerConfig';

interface CustomerTagsModalProps {
  isOpen: boolean;
  tags: CustomerTag[];
  onClose: () => void;
  onCreate: (input: { name: string; color: TagColorKey }) => Promise<void>;
  onUpdate: (
    id: string,
    input: { name: string; color: TagColorKey }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const COLOR_KEYS = Object.keys(TAG_COLOR_STYLES) as TagColorKey[];

export function CustomerTagsModal({
  isOpen,
  tags,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: CustomerTagsModalProps) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<TagColorKey>('emerald');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState<TagColorKey>('emerald');

  if (!isOpen) return null;

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    await onCreate({ name: newName, color: newColor });
    setNewName('');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-brand-950">
              Etiquetas Personalizáveis
            </h2>
            <p className="text-xs text-stone-500">
              Classifique clientes livremente para qualquer segmento comercial.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form
            onSubmit={handleAdd}
            className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3"
          >
            <p className="text-xs font-extrabold text-stone-800">Nova Etiqueta</p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex.: Arquiteto Parceiro"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm"
              />
              <select
                value={newColor}
                onChange={(e) => setNewColor(e.target.value as TagColorKey)}
                className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold"
              >
                {COLOR_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {TAG_COLOR_STYLES[key].label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                <Plus size={14} />
                <span>Criar</span>
              </button>
            </div>
          </form>

          <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
            {tags.map((tag) => {
              const isEditing = editingId === tag.id;
              return (
                <div
                  key={tag.id}
                  className="p-3.5 bg-white flex items-center justify-between gap-3"
                >
                  {isEditing ? (
                    <div className="flex-1 flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-brand-700 text-xs font-semibold"
                      />
                      <select
                        value={editColor}
                        onChange={(e) => setEditColor(e.target.value as TagColorKey)}
                        className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs"
                      >
                        {COLOR_KEYS.map((k) => (
                          <option key={k} value={k}>
                            {TAG_COLOR_STYLES[k].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${TAG_COLOR_STYLES[tag.color].badgeClass}`}
                    >
                      {tag.name}
                    </span>
                  )}

                  <div className="flex items-center gap-1">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await onUpdate(tag.id, {
                              name: editName,
                              color: editColor,
                            });
                            setEditingId(null);
                          }}
                          className="p-1.5 rounded-lg bg-brand-900 text-white cursor-pointer"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg border border-stone-200 text-stone-600 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(tag.id);
                            setEditName(tag.name);
                            setEditColor(tag.color);
                          }}
                          className="p-1.5 rounded-lg text-stone-500 hover:bg-brand-50 cursor-pointer"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(tag.id)}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
