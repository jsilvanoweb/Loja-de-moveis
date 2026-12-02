import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { useCategoriesQuery } from '../../../hooks/useStoreQueries';
import { useCampaignsQuery } from '../../../hooks/usePromotions';
import { useInstitutionalPagesQuery } from '../../../hooks/useAppearance';
import { sanitizeHref } from '../../../services/appearanceService';
import type { MenuItem, MenuLinkType, NavigationMenus } from '../../../types/appearance';

interface MenuBuilderProps {
  menus: NavigationMenus;
  onChange: (next: NavigationMenus) => void;
}

type MenuScopeKey = keyof NavigationMenus;

const MENU_SCOPES: { key: MenuScopeKey; label: string }[] = [
  { key: 'main', label: 'Menu Principal' },
  { key: 'categories', label: 'Menu de Categorias' },
  { key: 'mobile', label: 'Menu Mobile' },
  { key: 'institutional', label: 'Menu Institucional' },
  { key: 'footer', label: 'Links Extras Rodapé' },
];

export function MenuBuilder({ menus, onChange }: MenuBuilderProps) {
  const [scope, setScope] = useState<MenuScopeKey>('main');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const { data: categories = [] } = useCategoriesQuery();
  const { data: campaigns = [] } = useCampaignsQuery();
  const { data: pages = [] } = useInstitutionalPagesQuery();

  const items = [...menus[scope]].sort((a, b) => a.order - b.order);

  function saveScope(nextList: MenuItem[]) {
    const normalized = nextList.map((item, idx) => ({ ...item, order: idx + 1 }));
    onChange({ ...menus, [scope]: normalized });
  }

  function handleAdd(type: MenuLinkType, label: string, href: string) {
    const newItem: MenuItem = {
      id: `menu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label,
      href: sanitizeHref(href),
      type,
      openInNewTab: false,
      active: true,
      order: items.length + 1,
    };
    saveScope([...items, newItem]);
  }

  function updateItem(id: string, patch: Partial<MenuItem>) {
    saveScope(
      items.map((it) =>
        it.id === id
          ? {
              ...it,
              ...patch,
              href: patch.href !== undefined ? sanitizeHref(patch.href) : it.href,
            }
          : it
      )
    );
  }

  function moveItem(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    saveScope(copy);
  }

  function handleDrop(targetIndex: number) {
    if (dragIndex === null || dragIndex === targetIndex) return;
    const copy = [...items];
    const [moved] = copy.splice(dragIndex, 1);
    copy.splice(targetIndex, 0, moved);
    setDragIndex(null);
    saveScope(copy);
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-stone-900">
              Menus de Navegação
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Arraste os links ou use as setas para reordenar. Todos os destinos passam por validação de URL segura.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleAdd('internal', 'Novo Link', '/produtos')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={14} />
            Adicionar Link
          </button>
        </div>

        {/* Seletor de menu */}
        <div className="flex flex-wrap gap-2 border-b border-stone-100 pb-3">
          {MENU_SCOPES.map((sc) => (
            <button
              key={sc.key}
              type="button"
              onClick={() => setScope(sc.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                scope === sc.key
                  ? 'bg-brand-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {sc.label} ({menus[sc.key].length})
            </button>
          ))}
        </div>

        {/* Atalhos rápidos para inserir Categoria, Campanha ou Página */}
        <div className="flex flex-wrap items-center gap-2 bg-stone-50 p-3 rounded-xl border border-stone-200 text-xs">
          <span className="font-bold text-stone-600">Inserir atalho pronto:</span>
          <select
            defaultValue=""
            onChange={(e) => {
              const cat = categories.find((c) => c.slug === e.target.value);
              if (cat) {
                handleAdd('category', cat.name, `/produtos?categoria=${cat.slug}`);
              }
              e.target.value = '';
            }}
            className="h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs"
          >
            <option value="">+ Categoria do catálogo...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            defaultValue=""
            onChange={(e) => {
              const camp = campaigns.find((c) => c.id === e.target.value);
              if (camp) {
                handleAdd('campaign', camp.name, camp.targetLink || '/ofertas');
              }
              e.target.value = '';
            }}
            className="h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs"
          >
            <option value="">+ Campanha Promocional...</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            defaultValue=""
            onChange={(e) => {
              const pg = pages.find((p) => p.slug === e.target.value);
              if (pg) {
                handleAdd('page', pg.title, `/pagina/${pg.slug}`);
              }
              e.target.value = '';
            }}
            className="h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-xs"
          >
            <option value="">+ Página Institucional...</option>
            {pages.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        {/* Lista ordenável */}
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div
              key={item.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="p-3 rounded-xl border border-stone-200 bg-white flex flex-col lg:flex-row lg:items-center gap-3 shadow-2xs"
            >
              <div className="flex items-center gap-2 shrink-0">
                <GripVertical size={16} className="text-stone-400 cursor-grab" />
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  className="p-1 rounded border border-stone-200 disabled:opacity-30 cursor-pointer"
                  aria-label="Mover para cima"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === items.length - 1}
                  className="p-1 rounded border border-stone-200 disabled:opacity-30 cursor-pointer"
                  aria-label="Mover para baixo"
                >
                  <ArrowDown size={13} />
                </button>
              </div>

              <input
                type="text"
                value={item.label}
                onChange={(e) => updateItem(item.id, { label: e.target.value })}
                placeholder="Rótulo do menu"
                className="h-9 px-3 rounded-lg border border-stone-200 text-xs font-bold lg:w-44"
              />

              <input
                type="text"
                value={item.href}
                onChange={(e) => updateItem(item.id, { href: e.target.value })}
                placeholder="/produtos"
                className="h-9 px-3 rounded-lg border border-stone-200 text-xs font-mono flex-1"
              />

              <input
                type="text"
                value={item.highlightBadge ?? ''}
                onChange={(e) =>
                  updateItem(item.id, { highlightBadge: e.target.value })
                }
                placeholder="Badge (opcional)"
                className="h-9 px-2.5 rounded-lg border border-stone-200 text-xs lg:w-28"
              />

              <div className="flex items-center gap-3 shrink-0">
                <label className="inline-flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.active}
                    onChange={(e) => updateItem(item.id, { active: e.target.checked })}
                    className="accent-brand-900"
                  />
                  Ativo
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.openInNewTab}
                    onChange={(e) =>
                      updateItem(item.id, { openInNewTab: e.target.checked })
                    }
                    className="accent-brand-900"
                  />
                  Nova aba
                </label>
                <button
                  type="button"
                  onClick={() => saveScope(items.filter((i) => i.id !== item.id))}
                  className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Excluir item"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
