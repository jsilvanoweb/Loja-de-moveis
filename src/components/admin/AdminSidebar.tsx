import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Store, X } from 'lucide-react';
import { ADMIN_NAV_ITEMS, type AdminNavItem } from './adminNavigation';
import { useAdminAuthorization } from '../../contexts/AuthSecurityContext';
import type { AdminModuleKey } from '../../types/security';
import poltronaVerdeImg from '../../assets/images/poltrona-verde.jpg';

interface AdminSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SidebarSection {
  title?: string;
  items: { id: string; labelOverride?: string; defaultBadge?: string }[];
}

const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    items: [{ id: 'dashboard', labelOverride: 'Dashboard' }],
  },
  {
    title: 'LOJA',
    items: [
      { id: 'produtos', labelOverride: 'Produtos' },
      { id: 'categorias', labelOverride: 'Categorias' },
      { id: 'estoque', labelOverride: 'Estoque' },
      { id: 'pedidos', labelOverride: 'Pedidos', defaultBadge: '12' },
      { id: 'clientes', labelOverride: 'Clientes' },
    ],
  },
  {
    title: 'GESTÃO',
    items: [
      { id: 'financeiro', labelOverride: 'Financeiro' },
      { id: 'entregas', labelOverride: 'Entregas' },
      { id: 'promocoes', labelOverride: 'Promoções' },
      { id: 'pagamentos', labelOverride: 'Pagamentos' },
      { id: 'fornecedores', labelOverride: 'Fornecedores' },
      { id: 'whatsapp', labelOverride: 'WhatsApp' },
    ],
  },
  {
    title: 'ANÁLISE',
    items: [{ id: 'relatorios', labelOverride: 'Relatórios' }],
  },
  {
    title: 'CONFIGURAÇÃO',
    items: [
      { id: 'aparencia', labelOverride: 'Aparência' },
      { id: 'usuarios', labelOverride: 'Usuários' },
      { id: 'configuracoes', labelOverride: 'Configurações' },
    ],
  },
];

export function AdminSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const location = useLocation();
  const { canAccessModule, canPerformAction } = useAdminAuthorization();
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({});

  const navMap = new Map<string, AdminNavItem>(
    ADMIN_NAV_ITEMS.filter((item) => canAccessModule(item.id as AdminModuleKey)).map(
      (item) => [item.id, item]
    )
  );

  function toggleSubmenu(id: string) {
    setOpenSubmenus((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function renderNavContent(isMobileDrawer: boolean) {
    const isCollapsed = !isMobileDrawer && collapsed;

    return (
      <div className="relative flex flex-col h-full min-h-0 overflow-hidden bg-gradient-to-b from-[#133524] via-[#0F2C1D] to-[#0A1F14] text-white select-none">
        {/* Foto decorativa sutil da poltrona no rodapé da sidebar igual ao design */}
        {!isCollapsed && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 overflow-hidden">
            <img
              src={poltronaVerdeImg}
              alt=""
              className="w-full h-full object-cover object-center opacity-35 mix-blend-luminosity scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0E291B] via-[#0C2418]/75 to-[#091A11]/90" />
          </div>
        )}

        {/* Topo da Sidebar com Logotipo */}
        <div
          className={`relative z-10 h-16 shrink-0 flex items-center px-4 border-b border-white/[0.07] ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link
            to="/admin"
            onClick={isMobileDrawer ? onCloseMobile : undefined}
            className="flex items-center gap-2.5 min-w-0"
            title="MeuLar Móveis"
          >
            <svg
              width="30"
              height="28"
              viewBox="0 0 64 56"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
            >
              <path
                d="M7 24L32 6L57 24"
                stroke="#D8B36A"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M14 21V47C14 48.6569 15.3431 50 17 50H47C48.6569 50 50 48.6569 50 47V21"
                stroke="#E4C88B"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="23" y="31" width="18" height="12" rx="2" stroke="#D8B36A" strokeWidth="2.4" />
            </svg>
            {!isCollapsed && (
              <div className="flex flex-col leading-none truncate">
                <span className="text-[17px] font-bold tracking-tight text-white truncate">
                  MeuLar
                </span>
                <span className="text-[11px] font-medium text-emerald-100/75 mt-0.5">
                  Móveis
                </span>
              </div>
            )}
          </Link>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar menu administrativo"
              className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
            >
              <X size={18} />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Recolher menu lateral"
                className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                title="Recolher sidebar"
              >
                <PanelLeftClose size={16} />
              </button>
            )
          )}
        </div>

        {/* Botão expandir quando recolhido */}
        {isCollapsed && !isMobileDrawer && (
          <div className="relative z-10 flex justify-center py-2.5 border-b border-white/10 shrink-0">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expandir menu lateral"
              className="p-2 rounded-lg text-white/75 hover:text-[#D8B36A] hover:bg-white/10 cursor-pointer"
              title="Expandir sidebar"
            >
              <PanelLeftOpen size={18} />
            </button>
          </div>
        )}

        {/* Lista de Módulos com rolagem independente pelo botão do mouse */}
        <nav
          aria-label="Navegação administrativa"
          className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-y-contain py-3.5 px-3 space-y-1 sidebar-scroll"
        >
          {SIDEBAR_SECTIONS.map((section, sectionIdx) => {
            const availableItems = section.items
              .map((entry) => ({
                entry,
                nav: navMap.get(entry.id),
              }))
              .filter((pair): pair is { entry: typeof pair.entry; nav: AdminNavItem } =>
                Boolean(pair.nav)
              );

            if (availableItems.length === 0) return null;

            return (
              <div key={section.title ?? `sec-${sectionIdx}`} className={sectionIdx > 0 ? 'pt-3' : ''}>
                {section.title && !isCollapsed && (
                  <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-100/45">
                    {section.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {availableItems.map(({ entry, nav }) => {
                    const Icon = nav.icon;
                    const label = entry.labelOverride ?? nav.label;
                    const badge = nav.badge ?? entry.defaultBadge;

                    const visibleSubItems = nav.subItems?.filter((sub) => {
                      if (sub.to.includes('acao=novo') || sub.to.includes('aba=create-user')) {
                        return canPerformAction(nav.id as AdminModuleKey, 'create');
                      }
                      return true;
                    });
                    const hasSubmenus = Boolean(visibleSubItems && visibleSubItems.length > 0);
                    const isExpanded = Boolean(openSubmenus[nav.id]);
                    const isRouteActive =
                      nav.to === '/admin'
                        ? location.pathname === '/admin'
                        : location.pathname.startsWith(nav.to);

                    return (
                      <div key={nav.id}>
                        <div className="flex items-center group">
                          <NavLink
                            to={nav.to}
                            end={nav.to === '/admin'}
                            onClick={isMobileDrawer ? onCloseMobile : undefined}
                            title={isCollapsed ? label : undefined}
                            className={`flex-1 flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
                              isCollapsed ? 'justify-center' : ''
                            } ${
                              isRouteActive
                                ? 'bg-[#214B35]/95 text-white ring-1 ring-[#D4AE5F]/35 shadow-xs'
                                : 'text-emerald-100/75 hover:bg-white/[0.08] hover:text-white'
                            }`}
                          >
                            <Icon
                              size={17}
                              className={`shrink-0 ${
                                isRouteActive
                                  ? 'text-[#E1BA6B]'
                                  : 'text-emerald-200/65 group-hover:text-emerald-100'
                              }`}
                            />
                            {!isCollapsed && (
                              <>
                                <span className="flex-1 truncate">{label}</span>
                                {badge && (
                                  <span className="min-w-[20px] h-5 px-1.5 text-[10px] font-bold rounded-full bg-[#D8A84E] text-[#112A1C] inline-flex items-center justify-center">
                                    {badge}
                                  </span>
                                )}
                              </>
                            )}
                          </NavLink>

                          {hasSubmenus && !isCollapsed && (
                            <button
                              type="button"
                              onClick={() => toggleSubmenu(nav.id)}
                              aria-label={`Alternar submenu ${label}`}
                              className="p-1.5 ml-0.5 rounded-lg text-emerald-100/40 hover:text-white hover:bg-white/10 opacity-70 group-hover:opacity-100 cursor-pointer transition-all"
                            >
                              <ChevronDown
                                size={13}
                                className={`transition-transform duration-200 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          )}
                        </div>

                        {hasSubmenus && !isCollapsed && isExpanded && (
                          <div className="mt-1 ml-6 pl-3 border-l border-white/15 space-y-0.5">
                            {visibleSubItems?.map((sub) => {
                              const currentFull = `${location.pathname}${location.search}`;
                              const subActive = currentFull === sub.to;
                              return (
                                <Link
                                  key={sub.to}
                                  to={sub.to}
                                  onClick={isMobileDrawer ? onCloseMobile : undefined}
                                  className={`block px-2.5 py-1.5 rounded-lg text-[11px] transition-colors ${
                                    subActive
                                      ? 'text-[#E1BA6B] font-semibold bg-white/10'
                                      : 'text-emerald-100/65 hover:text-white hover:bg-white/5'
                                  }`}
                                >
                                  {sub.label}
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Rodapé discreto da Sidebar */}
        <div className="relative z-10 p-3 border-t border-white/10 shrink-0 backdrop-blur-[2px]">
          <Link
            to="/"
            onClick={isMobileDrawer ? onCloseMobile : undefined}
            title="Visualizar Loja Pública"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl bg-black/25 hover:bg-[#D8A84E] hover:text-[#102A1C] text-emerald-50/90 text-xs font-semibold transition-colors border border-white/10 ${
              isCollapsed ? 'justify-center' : ''
            }`}
          >
            <Store size={15} className="shrink-0" />
            {!isCollapsed && <span>Visualizar Loja</span>}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Sidebar Desktop com altura travada à viewport para rolagem exclusiva do menu */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-300 border-r border-[#123322]/20 ${
          collapsed ? 'w-20' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen overflow-hidden">
          {renderNavContent(false)}
        </div>
      </aside>

      {/* Drawer Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative w-64 max-w-[85vw] h-full z-10 shadow-2xl overflow-hidden">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
