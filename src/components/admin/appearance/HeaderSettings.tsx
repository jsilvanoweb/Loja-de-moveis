import { Plus, Trash2 } from 'lucide-react';
import type { HeaderSettings as HeaderSettingsType, HeaderTopBarItem } from '../../../types/appearance';

interface HeaderSettingsProps {
  header: HeaderSettingsType;
  onChange: (next: HeaderSettingsType) => void;
}

export function HeaderSettings({ header, onChange }: HeaderSettingsProps) {
  function addTopBarItem() {
    const item: HeaderTopBarItem = {
      id: `tb-${Date.now()}`,
      text: 'Novo aviso comercial no topo',
      icon: 'sparkles',
    };
    onChange({ ...header, topBarItems: [...header.topBarItems, item] });
  }

  function updateTopBarItem(id: string, patch: Partial<HeaderTopBarItem>) {
    onChange({
      ...header,
      topBarItems: header.topBarItems.map((it) =>
        it.id === id ? { ...it, ...patch } : it
      ),
    });
  }

  function removeTopBarItem(id: string) {
    onChange({
      ...header,
      topBarItems: header.topBarItems.filter((it) => it.id !== id),
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div>
          <h3 className="text-base font-extrabold text-stone-900">
            Configurações do Cabeçalho da Loja
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Personalize posição da marca, faixa promocional, barra superior e ícones visíveis.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Posição do Logotipo
            </label>
            <select
              value={header.logoPlacement}
              onChange={(e) =>
                onChange({
                  ...header,
                  logoPlacement: e.target.value as 'left' | 'center',
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value="left">À Esquerda (Padrão)</option>
              <option value="center">Equilibrado Central</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Altura do Cabeçalho
            </label>
            <select
              value={header.headerHeight}
              onChange={(e) =>
                onChange({
                  ...header,
                  headerHeight: e.target.value as HeaderSettingsType['headerHeight'],
                })
              }
              className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
            >
              <option value="compact">Compacto</option>
              <option value="normal">Normal (Padrão)</option>
              <option value="tall">Amplo</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-stone-200 w-full cursor-pointer">
              <input
                type="checkbox"
                checked={header.stickyHeader}
                onChange={(e) =>
                  onChange({ ...header, stickyHeader: e.target.checked })
                }
                className="accent-brand-900"
              />
              <span className="text-xs font-bold text-stone-800">
                Manter cabeçalho fixo ao rolar
              </span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-stone-100">
          {[
            { key: 'showTopBar', label: 'Exibir Barra Superior (Vantagens)' },
            { key: 'showPromoStrip', label: 'Exibir Faixa Promocional Extra no Topo' },
            { key: 'showSearch', label: 'Exibir Campo de Busca Inteligente' },
            { key: 'showAccount', label: 'Exibir Botão Minha Conta' },
            { key: 'showFavorites', label: 'Exibir Botão Favoritos' },
            { key: 'showCart', label: 'Exibir Carrinho com Contador' },
            { key: 'showWhatsAppAction', label: 'Exibir Atalho WhatsApp no Header' },
            { key: 'showCategoryBar', label: 'Exibir Barra de Categorias & Menu' },
          ].map((toggle) => {
            const k = toggle.key as keyof HeaderSettingsType;
            return (
              <label
                key={toggle.key}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(header[k])}
                  onChange={(e) =>
                    onChange({ ...header, [k]: e.target.checked })
                  }
                  className="accent-brand-900"
                />
                <span className="text-xs font-semibold text-stone-800">
                  {toggle.label}
                </span>
              </label>
            );
          })}
        </div>

        {header.showPromoStrip && (
          <div className="pt-2">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Texto da Faixa Promocional Superior
            </label>
            <input
              type="text"
              value={header.promoStripText}
              onChange={(e) =>
                onChange({ ...header, promoStripText: e.target.value })
              }
              className="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>
        )}
      </div>

      {/* Itens da Barra Superior */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-extrabold text-stone-900">
              Textos Comerciais da Barra Superior
            </h4>
            <p className="text-xs text-stone-500">
              Mensagens curtas exibidas acima do logotipo (até 4 itens recomendados).
            </p>
          </div>
          <button
            type="button"
            onClick={addTopBarItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
          >
            <Plus size={14} />
            Adicionar Item
          </button>
        </div>

        <div className="space-y-2.5">
          {header.topBarItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50"
            >
              <select
                value={item.icon}
                onChange={(e) =>
                  updateTopBarItem(item.id, {
                    icon: e.target.value as HeaderTopBarItem['icon'],
                  })
                }
                className="h-9 px-2.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
              >
                <option value="truck">Caminhão / Frete</option>
                <option value="shield">Segurança</option>
                <option value="card">Pagamento</option>
                <option value="headphones">Atendimento</option>
                <option value="sparkles">Destaque</option>
              </select>
              <input
                type="text"
                value={item.text}
                onChange={(e) => updateTopBarItem(item.id, { text: e.target.value })}
                className="flex-1 h-9 px-3 rounded-lg border border-stone-200 bg-white text-xs"
              />
              <button
                type="button"
                onClick={() => removeTopBarItem(item.id)}
                className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer self-end sm:self-auto"
                title="Remover"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
