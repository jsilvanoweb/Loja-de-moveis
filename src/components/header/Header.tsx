import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Truck,
  ShieldCheck,
  CreditCard,
  Headphones,
  Search,
  User,
  Heart,
  ShoppingCart,
  Menu,
  X,
  ChevronDown,
  Home,
  Sofa,
  BedDouble,
  Utensils,
  Tv,
  DoorClosed,
  Tag,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import { useCategoriesQuery, useProductsQuery } from '../../hooks/useStoreQueries';
import { useCart } from '../../contexts/CartContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { BrandLogo } from '../common/BrandLogo';
import { formatCurrencyBRL } from '../../utils/formatters';
import { useStoreAppearance } from '../appearance/ThemeProvider';
import { sanitizeHref } from '../../services/appearanceService';

const TOP_ICONS = {
  truck: Truck,
  shield: ShieldCheck,
  card: CreditCard,
  headphones: Headphones,
  sparkles: Sparkles,
};

const QUICK_ICON_BY_HREF: Record<string, typeof Home> = {
  '/': Home,
  '/ofertas': Tag,
};

function resolveMenuIcon(href: string) {
  if (QUICK_ICON_BY_HREF[href]) return QUICK_ICON_BY_HREF[href];
  if (href.includes('sofa')) return Sofa;
  if (href.includes('quarto')) return BedDouble;
  if (href.includes('mesa')) return Utensils;
  if (href.includes('rack') || href.includes('sala')) return Tv;
  if (href.includes('guarda')) return DoorClosed;
  if (href.includes('oferta')) return Tag;
  return Sparkles;
}

export function Header() {
  const navigate = useNavigate();
  const { config } = useStoreAppearance();
  const { header, menus, colors, brand } = config;

  const { totalItems } = useCart();
  const { favoriteCount } = useFavorites();
  const { data: storeCategories = [] } = useCategoriesQuery();
  const { data: storeProducts = [] } = useProductsQuery();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const searchResults =
    searchTerm.trim().length >= 2
      ? storeProducts
        .filter(
          (p) =>
            p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.categoryName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.sku.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .slice(0, 5)
      : [];

  const mainNavItems = [...menus.main]
    .filter((item) => item.active)
    .sort((a, b) => a.order - b.order);

  const mobileNavItems = [...menus.mobile]
    .filter((item) => item.active)
    .sort((a, b) => a.order - b.order);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setCategoriesOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setSearchFocused(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      navigate(`/produtos?busca=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/produtos');
    }
  }

  const paddingClass =
    header.headerHeight === 'compact'
      ? 'py-2'
      : header.headerHeight === 'tall'
        ? 'py-5'
        : 'py-3.5';

  return (
    <header
      className={`w-full ${header.stickyHeader ? 'sticky top-0' : 'relative'
        } z-40 shadow-sm`}
    >
      {/* Faixa promocional opcional no topo */}
      {header.showPromoStrip && header.promoStripText && (
        <div
          className="text-center text-[11px] font-bold py-1.5 px-4"
          style={{
            backgroundColor: colors.accent,
            color: colors.promoBadgeText,
          }}
        >
          {header.promoStripText}
        </div>
      )}

      {/* Barra superior institucional */}
      {header.showTopBar && header.topBarItems.length > 0 && (
        <div
          className="text-[11px] sm:text-xs py-2 border-b border-white/10"
          style={{
            backgroundColor: colors.primaryDark,
            color: header.topBarText || '#ffffff',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-1">
            {header.topBarItems.map((item, idx) => {
              const Icon = TOP_ICONS[item.icon] ?? Truck;
              const visibility = idx >= 2 ? 'hidden md:flex' : 'flex';
              return (
                <div key={item.id} className={`${visibility} items-center gap-1.5 font-medium`}>
                  <Icon size={14} className="text-gold-400 shrink-0" />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Cabeçalho principal */}
      <div
        className="bg-white"
        style={{ backgroundColor: colors.headerBg, color: colors.headerText }}
      >
        <div
          className={`max-w-7xl mx-auto px-4 ${paddingClass} flex items-center justify-between gap-4`}
        >
          <div
            className={`flex items-center gap-3 ${header.logoPlacement === 'center' ? 'lg:flex-1' : ''
              }`}
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-brand-900 hover:bg-brand-50 transition-colors"
              aria-label="Abrir menu"
            >
              <Menu size={24} />
            </button>
            <div className="relative h-10 sm:h-11 w-[74px] sm:w-[90px] shrink-0 flex items-start">
              <BrandLogo floating className="relative z-40 -mt-3 sm:-mt-3.5" />
            </div>
          </div>

          {/* Campo de busca desktop */}
          {header.showSearch && (
            <div ref={searchRef} className="hidden md:block flex-1 max-w-xl relative">
              <form onSubmit={handleSearchSubmit} className="relative flex items-center">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setSearchFocused(true);
                  }}
                  onFocus={() => setSearchFocused(true)}
                  placeholder="O que você procura?"
                  aria-label="Buscar móveis"
                  className="w-full h-11 pl-5 pr-14 rounded-full bg-stone-100 border border-stone-200/80 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-brand-700 focus:ring-2 focus:ring-brand-900/10 transition-all"
                />
                <button
                  type="submit"
                  aria-label="Pesquisar"
                  className="absolute right-1.5 w-8 h-8 rounded-full bg-brand-900 hover:bg-brand-800 text-white flex items-center justify-center transition-colors cursor-pointer"
                  style={{
                    backgroundColor: colors.button,
                    color: colors.buttonText,
                  }}
                >
                  <Search size={16} />
                </button>
              </form>

              {/* Sugestões instantâneas */}
              {searchFocused && searchTerm.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50">
                  {searchResults.length > 0 ? (
                    <div className="divide-y divide-stone-100">
                      {searchResults.map((product) => (
                        <Link
                          key={product.id}
                          to={`/produto/${product.slug}`}
                          onClick={() => setSearchFocused(false)}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-brand-50/70 transition-colors"
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-11 h-11 rounded-lg object-cover shrink-0 bg-stone-100"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-stone-800 truncate">
                              {product.name}
                            </p>
                            <p className="text-xs text-stone-500">{product.categoryName}</p>
                          </div>
                          <span className="text-sm font-bold text-brand-900 shrink-0">
                            {formatCurrencyBRL(product.price)}
                          </span>
                        </Link>
                      ))}
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="w-full py-2.5 text-center text-xs font-semibold text-brand-900 bg-stone-50 hover:bg-brand-50 transition-colors cursor-pointer"
                      >
                        Ver todos os resultados para "{searchTerm}"
                      </button>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-sm text-stone-500">
                      Nenhum item encontrado para "{searchTerm}".
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Ações do usuário */}
          <div className="flex items-center gap-3 sm:gap-6">
            {header.showWhatsAppAction && (
              <a
                href={`https://wa.me/${brand.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden xl:flex flex-col items-center gap-0.5 text-emerald-700 hover:text-emerald-800 transition-colors"
              >
                <MessageCircle size={20} />
                <span className="text-[11px] font-medium">WhatsApp</span>
              </a>
            )}

            {header.showAccount && (
              <Link
                to="/minha-conta"
                className="hidden sm:flex flex-col items-center gap-0.5 text-stone-700 hover:text-brand-900 transition-colors group"
              >
                <User size={21} className="group-hover:scale-105 transition-transform" />
                <span className="text-[11px] font-medium">Minha Conta</span>
              </Link>
            )}

            {header.showFavorites && (
              <Link
                to="/produtos?favoritos=true"
                className="relative flex flex-col items-center gap-0.5 text-stone-700 hover:text-brand-900 transition-colors group"
              >
                <div className="relative">
                  <Heart size={21} className="group-hover:scale-105 transition-transform" />
                  {favoriteCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[17px] h-[17px] px-1 rounded-full bg-gold-500 text-brand-950 text-[10px] font-bold flex items-center justify-center">
                      {favoriteCount}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium hidden sm:inline">Favoritos</span>
              </Link>
            )}

            {header.showCart && (
              <Link
                to="/carrinho"
                className="relative flex flex-col items-center gap-0.5 text-stone-700 hover:text-brand-900 transition-colors group"
              >
                <div className="relative">
                  <ShoppingCart size={21} className="group-hover:scale-105 transition-transform" />
                  <span
                    data-testid="cart-badge"
                    className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs"
                  >
                    {totalItems}
                  </span>
                </div>
                <span className="text-[11px] font-medium hidden sm:inline">Carrinho</span>
              </Link>
            )}
          </div>
        </div>

        {/* Busca mobile */}
        {header.showSearch && (
          <div className="md:hidden px-4 pb-3">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="O que você procura?"
                aria-label="Buscar móveis"
                className="w-full h-10 pl-4 pr-12 rounded-full bg-stone-100 border border-stone-200 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:border-brand-700"
              />
              <button
                type="submit"
                aria-label="Pesquisar"
                className="absolute right-1 w-8 h-8 rounded-full bg-brand-900 text-white flex items-center justify-center"
              >
                <Search size={15} />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Barra de categorias e navegação */}
      {header.showCategoryBar && (
        <nav
          className="hidden lg:block bg-brand-900 text-white border-t border-white/10"
          style={{ backgroundColor: colors.primary }}
        >
          <div className="max-w-7xl mx-auto px-4 lg:pl-32 flex items-center justify-between h-11">
            {/* Botão dropdown Categorias */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoriesOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 bg-brand-800 hover:bg-brand-700 text-white px-4 py-1.5 rounded-md text-sm font-semibold transition-colors cursor-pointer"
                aria-expanded={categoriesOpen}
              >
                <Menu size={16} />
                <span>Categorias</span>
                <ChevronDown
                  size={15}
                  className={`transition-transform duration-200 ${categoriesOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {categoriesOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-72 bg-white text-stone-800 rounded-xl shadow-2xl border border-stone-200 py-2 z-50 max-h-[75vh] overflow-y-auto">
                  {storeCategories.map((category) => {
                    const activeSubs = (category.subcategoryItems ?? []).filter(
                      (s) => s.active
                    );
                    return (
                      <div key={category.id} className="border-b border-stone-100/70 last:border-b-0">
                        <Link
                          to={`/produtos?categoria=${category.slug}`}
                          onClick={() => setCategoriesOpen(false)}
                          className="flex items-center justify-between px-4 py-2.5 text-sm font-semibold hover:bg-brand-50 hover:text-brand-900 transition-colors"
                        >
                          <span>{category.name}</span>
                          <span className="text-xs text-stone-400">
                            {category.productCount}
                          </span>
                        </Link>
                        {activeSubs.length > 0 && (
                          <div className="px-4 pb-2 flex flex-wrap gap-1">
                            {activeSubs.slice(0, 4).map((sub) => (
                              <Link
                                key={sub.id}
                                to={`/produtos?categoria=${category.slug}&subcategoria=${encodeURIComponent(sub.name)}`}
                                onClick={() => setCategoriesOpen(false)}
                                className="text-[11px] px-2 py-0.5 rounded-full bg-stone-100 hover:bg-brand-100 text-stone-600 hover:text-brand-900 transition-colors"
                              >
                                {sub.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div className="border-t border-stone-100 mt-1 pt-1">
                    <Link
                      to="/categorias"
                      onClick={() => setCategoriesOpen(false)}
                      className="block px-4 py-2 text-xs font-bold text-brand-900 hover:bg-brand-50"
                    >
                      Ver todas as categorias →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Links horizontais */}
            <ul className="flex items-center gap-6 xl:gap-8 text-[13px] font-medium">
              <li key="fixed-home">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-white/90 hover:text-gold-400 transition-colors"
                >
                  <Home size={15} className="text-gold-400/90" />
                  <span>Home</span>
                </Link>
              </li>
              {mainNavItems.map((item) => {
                const Icon = resolveMenuIcon(item.href);
                const safeTo = sanitizeHref(item.href);
                return (
                  <li key={item.id}>
                    <Link
                      to={safeTo}
                      target={item.openInNewTab ? '_blank' : undefined}
                      rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-1.5 text-white/90 hover:text-gold-400 transition-colors"
                    >
                      <Icon size={15} className="text-gold-400/90" />
                      <span>{item.label}</span>
                      {item.highlightBadge && (
                        <span className="px-1.5 py-0.5 rounded-full bg-gold-500 text-brand-950 text-[9px] font-extrabold uppercase">
                          {item.highlightBadge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      )}

      {/* Menu Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
            <div className="p-4 border-b border-stone-200 flex items-center justify-between bg-brand-900 text-white">
              <BrandLogo variant="light" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X size={22} />
              </button>
            </div>

            <div className="p-4 space-y-5 flex-1">
              <div className="flex flex-col gap-1">
                <Link
                  to="/minha-conta"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-900"
                >
                  <User size={18} className="text-brand-900" />
                  Minha Conta
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-900"
                >
                  <ShieldCheck size={18} className="text-brand-900" />
                  Painel Administrativo
                </Link>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">
                  Navegação
                </p>
                <ul className="space-y-1">
                  {mobileNavItems.map((item) => {
                    const Icon = resolveMenuIcon(item.href);
                    return (
                      <li key={item.id}>
                        <Link
                          to={sanitizeHref(item.href)}
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-stone-700 hover:bg-brand-50 hover:text-brand-900"
                        >
                          <Icon size={17} className="text-brand-800" />
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2">
                  Todas as Categorias
                </p>
                <ul className="space-y-1">
                  {storeCategories.map((category) => (
                    <li key={category.id}>
                      <Link
                        to={`/produtos?categoria=${category.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-stone-600 hover:bg-brand-50 hover:text-brand-900"
                      >
                        <span>{category.name}</span>
                        <span className="text-xs text-stone-400">{category.productCount}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
