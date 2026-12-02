import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Power, Trash2, X } from 'lucide-react';
import type { Category, Subcategory } from '../../../types';
import {
  slugifyText,
  type SubcategoryUpsertPayload,
} from '../../../services/categoryRepository';

interface SubcategoriesModalProps {
  category: Category | null;
  onClose: () => void;
  onAdd: (categoryId: string, payload: SubcategoryUpsertPayload) => Promise<void>;
  onUpdate: (
    categoryId: string,
    subId: string,
    payload: SubcategoryUpsertPayload
  ) => Promise<void>;
  onToggleActive: (categoryId: string, subId: string) => Promise<void>;
  onDelete: (categoryId: string, subId: string) => Promise<void>;
}

export function SubcategoriesModal({
  category,
  onClose,
  onAdd,
  onUpdate,
  onToggleActive,
  onDelete,
}: SubcategoriesModalProps) {
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!category) return null;

  const subcategories = category.subcategoryItems ?? [];

  async function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    if (!category || !newName.trim()) return;
    await onAdd(category.id, {
      name: newName,
      slug: slugifyText(newName),
      description: newDesc,
      active: true,
    });
    setNewName('');
    setNewDesc('');
  }

  function startEdit(sub: Subcategory) {
    setEditingSubId(sub.id);
    setEditName(sub.name);
    setEditDesc(sub.description ?? '');
  }

  async function handleSaveEdit(sub: Subcategory) {
    if (!category || !editName.trim()) return;
    await onUpdate(category.id, sub.id, {
      name: editName,
      slug: slugifyText(editName),
      description: editDesc,
      active: sub.active,
    });
    setEditingSubId(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white/95 backdrop-blur-xs px-6 py-4 border-b border-stone-100 flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
              Subcategorias vinculadas
            </span>
            <h2 className="text-lg font-extrabold text-brand-950">{category.name}</h2>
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

        <div className="p-6 space-y-6">
          {/* Formulário rápido de nova subcategoria */}
          <form
            onSubmit={handleAddSubmit}
            className="bg-stone-50 rounded-2xl border border-stone-200/80 p-4 space-y-3"
          >
            <p className="text-xs font-extrabold text-stone-800">
              Adicionar Nova Subcategoria
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome (ex.: Painéis para TV)"
                className="sm:col-span-5 px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-brand-700"
              />
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Descrição curta (opcional)"
                className="sm:col-span-5 px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-brand-700"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
              >
                <Plus size={14} />
                <span>Adicionar</span>
              </button>
            </div>
          </form>

          {/* Lista de subcategorias */}
          {subcategories.length === 0 ? (
            <p className="text-xs text-stone-400 text-center py-6">
              Nenhuma subcategoria vinculada a {category.name} ainda.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 border border-stone-200 rounded-2xl overflow-hidden">
              {subcategories.map((sub) => {
                const isEditingThis = editingSubId === sub.id;
                const isConfirmingDel = confirmDeleteId === sub.id;

                return (
                  <div
                    key={sub.id}
                    className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    {isEditingThis ? (
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-brand-700 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          placeholder="Descrição opcional"
                          className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs"
                        />
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-stone-900">
                            {sub.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              sub.active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-stone-100 text-stone-500'
                            }`}
                          >
                            {sub.active ? 'Ativa' : 'Inativa'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-stone-400">
                          /{sub.slug}
                          {sub.description ? ` • ${sub.description}` : ''}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {isEditingThis ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(sub)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-900 text-white text-xs font-bold cursor-pointer"
                          >
                            <Check size={13} />
                            <span>Salvar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSubId(null)}
                            className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-600 cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : isConfirmingDel ? (
                        <>
                          <span className="text-[11px] text-rose-600 font-semibold mr-1">
                            Excluir?
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await onDelete(category.id, sub.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Sim
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-lg border border-stone-200 text-[11px] cursor-pointer"
                          >
                            Não
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(sub)}
                            title="Editar subcategoria"
                            className="p-1.5 rounded-lg text-stone-500 hover:bg-brand-50 hover:text-brand-900 cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleActive(category.id, sub.id)}
                            title={sub.active ? 'Desativar' : 'Ativar'}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              sub.active
                                ? 'text-emerald-700 hover:bg-amber-50'
                                : 'text-stone-400 hover:bg-emerald-50'
                            }`}
                          >
                            <Power size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(sub.id)}
                            title="Excluir subcategoria"
                            className="p-1.5 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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
          )}
        </div>
      </div>
    </div>
  );
}
