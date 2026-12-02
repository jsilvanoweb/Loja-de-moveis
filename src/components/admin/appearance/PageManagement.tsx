import { useState } from 'react';
import { ExternalLink, FileText, Plus, Trash2, X } from 'lucide-react';
import {
  useAppearanceMutations,
  useInstitutionalPagesQuery,
} from '../../../hooks/useAppearance';
import { slugifyPageTitle } from '../../../services/contentService';
import { useToast } from '../../../contexts/ToastContext';
import type { InstitutionalPage } from '../../../types/appearance';

export function PageManagement() {
  const { showToast } = useToast();
  const { data: pages = [] } = useInstitutionalPagesQuery();
  const { savePageMutation, deletePageMutation } = useAppearanceMutations();

  const [editing, setEditing] = useState<InstitutionalPage | null>(null);

  function createBlankPage() {
    setEditing({
      id: `page-${Date.now()}`,
      title: 'Nova Página Institucional',
      slug: `nova-pagina-${Date.now().toString().slice(-4)}`,
      eyebrow: 'INSTITUCIONAL',
      summary: 'Resumo informativo exibido no topo da página.',
      blocks: [
        {
          id: `blk-${Date.now()}`,
          heading: 'Subtítulo da seção',
          body: 'Escreva aqui o conteúdo detalhado desta página institucional.',
        },
      ],
      active: true,
      showInFooter: true,
      showInHeader: false,
      seoTitle: '',
      seoDescription: '',
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleSave() {
    if (!editing) return;
    await savePageMutation.mutateAsync(editing);
    showToast(`Página "${editing.title}" salva com sucesso!`, 'success');
    setEditing(null);
  }

  async function handleDelete(page: InstitutionalPage) {
    await deletePageMutation.mutateAsync(page.id);
    showToast(`Página "${page.title}" excluída.`, 'info');
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-stone-900 flex items-center gap-2">
            <FileText size={17} className="text-brand-800" />
            Páginas Institucionais ({pages.length})
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Crie e edite páginas acessíveis em <code className="text-brand-900">/pagina/slug</code> sem código HTML inseguro.
          </p>
        </div>
        <button
          type="button"
          onClick={createBlankPage}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
        >
          <Plus size={14} />
          Nova Página
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pages.map((page) => (
          <article
            key={page.id}
            className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between gap-4 shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                  {page.eyebrow || 'Institucional'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    page.active
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {page.active ? 'Publicada' : 'Oculta'}
                </span>
              </div>
              <h4 className="text-sm font-extrabold text-stone-900 mt-1">{page.title}</h4>
              <p className="text-[11px] font-mono text-stone-400 mt-0.5">
                /pagina/{page.slug}
              </p>
              <p className="text-xs text-stone-600 mt-2 line-clamp-2">{page.summary}</p>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setEditing(page)}
                className="flex-1 py-2 px-3 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Editar Página
              </button>
              <a
                href={`/pagina/${page.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
                title="Abrir na loja"
              >
                <ExternalLink size={14} />
              </a>
              <button
                type="button"
                onClick={() => handleDelete(page)}
                className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                title="Excluir"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Modal Editor de Página */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <h4 className="text-base font-extrabold text-stone-900">
                Editar Página Institucional
              </h4>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Título
                  </label>
                  <input
                    type="text"
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        title: e.target.value,
                        slug: slugifyPageTitle(e.target.value),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Slug (/pagina/...)
                  </label>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) =>
                      setEditing({ ...editing, slug: slugifyPageTitle(e.target.value) })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Resumo Introdutório
                </label>
                <textarea
                  rows={2}
                  value={editing.summary}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className="w-full p-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-stone-800">
                    Blocos de Conteúdo
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        blocks: [
                          ...editing.blocks,
                          {
                            id: `blk-${Date.now()}`,
                            heading: 'Novo Tópico',
                            body: 'Conteúdo do tópico...',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-xs font-bold cursor-pointer"
                  >
                    <Plus size={12} /> Bloco
                  </button>
                </div>
                {editing.blocks.map((blk) => (
                  <div
                    key={blk.id}
                    className="p-3 rounded-xl border border-stone-200 bg-stone-50 space-y-2"
                  >
                    <input
                      type="text"
                      value={blk.heading}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          blocks: editing.blocks.map((b) =>
                            b.id === blk.id ? { ...b, heading: e.target.value } : b
                          ),
                        })
                      }
                      placeholder="Título do tópico"
                      className="w-full h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs font-bold"
                    />
                    <textarea
                      rows={3}
                      value={blk.body}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          blocks: editing.blocks.map((b) =>
                            b.id === blk.id ? { ...b, body: e.target.value } : b
                          ),
                        })
                      }
                      className="w-full p-2.5 rounded-lg border border-stone-200 bg-white text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 pt-2 border-t border-stone-100">
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.active}
                    onChange={(e) =>
                      setEditing({ ...editing, active: e.target.checked })
                    }
                    className="accent-brand-900"
                  />
                  Página Ativa / Publicada
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.showInFooter}
                    onChange={(e) =>
                      setEditing({ ...editing, showInFooter: e.target.checked })
                    }
                    className="accent-brand-900"
                  />
                  Listar no Rodapé
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-stone-200 flex justify-end gap-2 bg-stone-50">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
              >
                Salvar Página
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
