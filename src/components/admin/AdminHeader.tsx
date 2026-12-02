import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ADMIN_NAV_ITEMS } from './adminNavigation';
import { useAdminNotificationsQuery } from '../../hooks/useAdminQueries';
import {
  useAdminAuthentication,
  useAdminAuthorization,
} from '../../contexts/AuthSecurityContext';
import { useToast } from '../../contexts/ToastContext';
import type { AdminNotification } from '../../types/admin';
import cliente1Img from '../../assets/images/cliente-1.jpg';

interface AdminHeaderProps {
  onOpenMobileMenu: () => void;
  onToggleDesktopSidebar: () => void;
}

export function AdminHeader({ onOpenMobileMenu }: AdminHeaderProps) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: initialNotifications = [] } = useAdminNotificationsQuery();
  const { currentUser, allDemoUsers, switchDemoOperator, logoutDemo } =
    useAdminAuthentication();
  const { canPerformAction } = useAdminAuthorization();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    }

    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const notifications: AdminNotification[] = initialNotifications.map((n) => ({
    ...n,
    read: n.read || readIds.includes(n.id),
  }));
  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredModules =
    searchQuery.trim().length > 0
      ? ADMIN_NAV_ITEMS.filter((item) =>
          item.label.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : [];

  function handleMarkAllRead() {
    setReadIds(notifications.map((n) => n.id));
    showToast('Todas as notificações foram marcadas como lidas.', 'info');
  }

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#f6f3eb]/90 backdrop-blur-md border-b border-[#e7e1d3] px-4 sm:px-7 flex items-center justify-between gap-4">
      {/* Esquerda: Botão mobile + Barra de Busca com atalho Ctrl K */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu lateral"
          className="lg:hidden p-2 rounded-xl bg-white border border-[#e6e0d2] text-stone-700 hover:bg-stone-50"
        >
          <Menu size={18} />
        </button>

        <div ref={searchRef} className="relative flex-1 max-w-md">
          <div className="relative flex items-center">
            <Search
              size={15}
              className="absolute left-3.5 text-stone-400 pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Buscar produto, pedido, cliente ou código..."
              aria-label="Buscar produto, pedido, cliente ou código"
              className="w-full h-10 pl-10 pr-20 rounded-xl bg-white/95 border border-[#e5dfd0] text-xs sm:text-[13px] text-stone-800 placeholder:text-stone-400 shadow-2xs focus:outline-none focus:border-[#183f2a] transition-all"
            />
            <div className="hidden sm:flex items-center gap-1 absolute right-2.5 pointer-events-none">
              <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-stone-500 bg-[#f4f0e7] border border-[#e2dccd] rounded">
                Ctrl
              </kbd>
              <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-stone-500 bg-[#f4f0e7] border border-[#e2dccd] rounded">
                K
              </kbd>
            </div>
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-xl shadow-xl border border-stone-200 py-1.5 z-50">
              {filteredModules.length > 0 ? (
                filteredModules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate(mod.to);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-sm text-stone-700 hover:bg-[#f4f8f5] hover:text-[#143725] cursor-pointer"
                    >
                      <Icon size={16} className="text-[#18432c] shrink-0" />
                      <span>{mod.label}</span>
                    </button>
                  );
                })
              ) : (
                <p className="px-4 py-3 text-xs text-stone-500">
                  Nenhum módulo encontrado para "{searchQuery}".
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Direita: + Novo produto + Notificações + Perfil Admin */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {canPerformAction('produtos', 'create') && (
          <Link
            to="/admin/produtos?acao=novo"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 sm:px-4 rounded-xl bg-[#163826] hover:bg-[#0f291b] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus size={15} />
            <span className="hidden sm:inline">Novo produto</span>
            <span className="sm:hidden">Novo</span>
          </Link>
        )}

        {/* Notificações */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notificações do painel"
            className="relative w-9 h-9 rounded-xl bg-white hover:bg-stone-50 border border-[#e5dfd0] text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D8A84E] text-[#112A1C] text-[10px] font-extrabold flex items-center justify-center shadow-2xs">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100">
                <span className="text-xs font-extrabold uppercase tracking-wider text-stone-800">
                  Notificações ({unreadCount})
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-semibold text-brand-900 hover:underline cursor-pointer"
                  >
                    Marcar lidas
                  </button>
                )}
              </div>

              <div className="divide-y divide-stone-100 max-h-72 overflow-y-auto">
                {notifications.map((notif) => (
                  <Link
                    key={notif.id}
                    to={notif.linkTo}
                    onClick={() => {
                      setReadIds((prev) =>
                        prev.includes(notif.id) ? prev : [...prev, notif.id]
                      );
                      setNotifOpen(false);
                    }}
                    className={`block px-4 py-3 hover:bg-stone-50 transition-colors ${
                      !notif.read ? 'bg-brand-50/40' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-stone-900">{notif.title}</p>
                      <span className="text-[10px] text-stone-400 shrink-0">
                        {notif.timeAgo}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5 leading-snug">
                      {notif.description}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Perfil Admin */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl hover:bg-white/80 transition-colors cursor-pointer"
            aria-expanded={profileOpen}
          >
            <img
              src={cliente1Img}
              alt={currentUser?.displayName ?? 'Admin'}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-[#dfd7c5] shrink-0"
            />
            <div className="hidden md:flex flex-col text-left leading-tight">
              <span className="text-xs font-bold text-[#18241e]">
                {currentUser?.displayName ?? 'Admin'}
              </span>
              <span className="text-[10px] text-stone-500">
                {currentUser?.roleName ?? 'Administrador'}
              </span>
            </div>
            <ChevronDown size={14} className="text-stone-500 hidden md:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-stone-200 py-2 z-50">
              <div className="px-4 py-2.5 border-b border-stone-100">
                <p className="text-xs font-bold text-stone-900">
                  {currentUser?.fullName ?? 'Administrador'}
                </p>
                <p className="text-[11px] text-stone-500 truncate">
                  {currentUser?.email ?? 'admin@meularmoveis.com.br'}
                </p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-brand-900/10 text-brand-900 text-[10px] font-bold">
                  {currentUser?.roleName ?? 'Administrador'}
                </span>
              </div>

              <div className="px-4 py-2 border-b border-stone-100">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1.5">
                  Alternar Operador (Demo RBAC)
                </p>
                <div className="flex flex-wrap gap-1">
                  {allDemoUsers
                    .filter((u) => u.status === 'active')
                    .slice(0, 6)
                    .map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          switchDemoOperator(u.id);
                          setProfileOpen(false);
                          showToast(
                            `Perfil alternado para ${u.displayName} (${u.roleName}).`,
                            'info'
                          );
                        }}
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer ${
                          currentUser?.id === u.id
                            ? 'bg-brand-900 text-white'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        {u.roleName}
                      </button>
                    ))}
                </div>
              </div>

              <Link
                to="/admin/usuarios"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-900"
              >
                <ShieldCheck size={15} />
                <span>Usuários e Permissões</span>
              </Link>
              <Link
                to="/admin/login"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-900"
              >
                <User size={15} />
                <span>Tela de Login Admin</span>
              </Link>
              <Link
                to="/admin/configuracoes"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-900"
              >
                <Settings size={15} />
                <span>Configurações</span>
              </Link>
              <div className="border-t border-stone-100 mt-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logoutDemo();
                    showToast('Sessão encerrada.', 'info');
                    navigate('/admin/login');
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <LogOut size={15} />
                  <span>Encerrar Sessão</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
