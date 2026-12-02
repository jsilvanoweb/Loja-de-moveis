import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  MessageCircle,
  Pencil,
  Plus,
  Power,
  Search,
  Tags,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type { Customer, CustomerStatus, CustomerTag, PersonType } from '../../../types/customer';
import { TAG_COLOR_STYLES } from '../../../data/customerConfig';
import { formatCurrencyBRL } from '../../../utils/formatters';
import { formatDocumentMask, onlyDigits } from '../../../utils/validators';

interface CustomerListProps {
  customers: Customer[];
  tags: CustomerTag[];
  isLoading: boolean;
  onCreateNew: () => void;
  onViewProfile: (customer: Customer) => void;
  onEdit: (customer: Customer) => void;
  onToggleStatus: (customer: Customer) => void;
  onDeleteRequest: (customer: Customer) => void;
  onOpenWhatsApp: (customer: Customer) => void;
  onOpenTagsManager: () => void;
  onOpenImportCsv: () => void;
  onExportCsv: (filtered: Customer[]) => void;
}

type SortOption = 'newest' | 'name-asc' | 'spent-desc' | 'orders-desc';
const PAGE_SIZE = 6;

function formatDateBR(iso?: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function CustomerList({
  customers,
  tags,
  isLoading,
  onCreateNew,
  onViewProfile,
  onEdit,
  onToggleStatus,
  onDeleteRequest,
  onOpenWhatsApp,
  onOpenTagsManager,
  onOpenImportCsv,
  onExportCsv,
}: CustomerListProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CustomerStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | PersonType>('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [revealDocs, setRevealDocs] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const cities = useMemo(() => {
    const set = new Set<string>();
    customers.forEach((c) => {
      const addr = c.addresses.find((a) => a.isPrimary) ?? c.addresses[0];
      if (addr?.city) set.add(addr.city);
    });
    return Array.from(set).sort();
  }, [customers]);

  const tagMap = useMemo(
    () => new Map(tags.map((t) => [t.id, t])),
    [tags]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const digits = onlyDigits(q);

    const list = customers.filter((c) => {
      const addr = c.addresses.find((a) => a.isPrimary) ?? c.addresses[0];
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (digits.length >= 3 && onlyDigits(c.document).includes(digits));

      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesType = typeFilter === 'all' || c.personType === typeFilter;
      const matchesTag = tagFilter === 'all' || c.tagIds.includes(tagFilter);
      const matchesCity = cityFilter === 'all' || addr?.city === cityFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesType &&
        matchesTag &&
        matchesCity
      );
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name, 'pt-BR');
        case 'spent-desc':
          return b.totalSpent - a.totalSpent;
        case 'orders-desc':
          return b.ordersCount - a.ordersCount;
        case 'newest':
        default:
          return b.createdAt.localeCompare(a.createdAt);
      }
    });

    return list;
  }, [customers, search, statusFilter, typeFilter, tagFilter, cityFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* Barra de ações superiores */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenTagsManager}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:border-brand-700 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            <Tags size={14} className="text-brand-800" />
            <span>Etiquetas ({tags.length})</span>
          </button>

          <button
            type="button"
            onClick={onOpenImportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:border-brand-700 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            <Upload size={14} className="text-brand-800" />
            <span>Importar CSV</span>
          </button>

          <button
            type="button"
            onClick={() => onExportCsv(filtered)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-stone-200 hover:border-brand-700 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            <Download size={14} className="text-brand-800" />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setRevealDocs((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-stone-700 cursor-pointer"
            title="Alternar mascaramento de CPF/CNPJ"
          >
            {revealDocs ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{revealDocs ? 'Ocultar docs' : 'Revelar docs'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
        >
          <Plus size={16} />
          <span>Cadastrar Cliente</span>
        </button>
      </div>

      {/* Filtros e Pesquisa */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-4 relative">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Buscar por nome, código, CPF/CNPJ ou e-mail..."
              aria-label="Pesquisar clientes"
              className="w-full h-10 pl-9 pr-4 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-brand-700"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | CustomerStatus);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por status"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700"
            >
              <option value="all">Todos status</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as 'all' | PersonType);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por tipo de pessoa"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700"
            >
              <option value="all">PF e PJ</option>
              <option value="PF">Pessoa Física</option>
              <option value="PJ">Pessoa Jurídica</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por etiqueta"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700"
            >
              <option value="all">Todas etiquetas</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <select
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por cidade"
              className="flex-1 h-10 px-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs text-stone-700"
            >
              <option value="all">Cidades</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="Visualização em tabela"
                className={`p-2 rounded-xl border cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-brand-900 text-white border-brand-900'
                    : 'bg-stone-50 text-stone-600 border-stone-200'
                }`}
              >
                <List size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Visualização em cards"
                className={`p-2 rounded-xl border cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-brand-900 text-white border-brand-900'
                    : 'bg-stone-50 text-stone-600 border-stone-200'
                }`}
              >
                <LayoutGrid size={15} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-stone-500 pt-1">
          <span>
            Exibindo <strong>{filtered.length}</strong> cliente(s)
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Ordenar clientes"
            className="bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1 text-xs font-medium text-stone-700"
          >
            <option value="newest">Mais recentes</option>
            <option value="name-asc">Nome (A–Z)</option>
            <option value="spent-desc">Maior total de compras</option>
            <option value="orders-desc">Mais pedidos</option>
          </select>
        </div>
      </div>

      {/* Conteúdo: Carregando / Vazio / Tabela / Grade */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 bg-stone-100 rounded-xl w-full" />
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-12 text-center">
          <Users size={36} className="text-stone-400 mx-auto mb-3" />
          <h2 className="text-base font-bold text-stone-900">
            Nenhum cliente encontrado
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Ajuste os filtros de busca ou cadastre um novo cliente.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead>
                <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/80">
                  <th className="py-3.5 px-4">Cliente</th>
                  <th className="py-3.5 px-3">CPF / CNPJ</th>
                  <th className="py-3.5 px-3">Contato</th>
                  <th className="py-3.5 px-3">Cidade / UF</th>
                  <th className="py-3.5 px-3">Pedidos (Demo)</th>
                  <th className="py-3.5 px-3">Total (Demo)</th>
                  <th className="py-3.5 px-3">Última Compra</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Cadastro</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {paginated.map((c) => {
                  const addr = c.addresses.find((a) => a.isPrimary) ?? c.addresses[0];
                  return (
                    <tr key={c.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[240px]">
                          {c.avatar ? (
                            <img
                              src={c.avatar}
                              alt={c.name}
                              className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-brand-100"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-brand-900 text-gold-400 text-xs font-extrabold flex items-center justify-center shrink-0">
                              {getInitials(c.name)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onViewProfile(c)}
                              className="font-bold text-stone-900 hover:text-brand-900 text-left truncate max-w-[200px] block cursor-pointer"
                            >
                              {c.name}
                            </button>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              <span className="text-[10px] font-mono text-stone-400">
                                {c.code}
                              </span>
                              {c.tagIds.slice(0, 2).map((tid) => {
                                const tag = tagMap.get(tid);
                                if (!tag) return null;
                                return (
                                  <span
                                    key={tid}
                                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold border ${TAG_COLOR_STYLES[tag.color].badgeClass}`}
                                  >
                                    {tag.name}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono text-stone-600">
                        <span className="text-[10px] font-bold text-stone-400 block">
                          {c.personType}
                        </span>
                        {formatDocumentMask(c.document, revealDocs)}
                      </td>

                      <td className="py-3 px-3">
                        <p className="font-medium text-stone-800">{c.email}</p>
                        <p className="text-[11px] text-stone-500">
                          Tel: {c.phone}
                          {c.whatsapp ? ` • WhatsApp: ${c.whatsapp}` : ''}
                        </p>
                      </td>

                      <td className="py-3 px-3 text-stone-600">
                        {addr ? `${addr.city}/${addr.state}` : '—'}
                      </td>

                      <td className="py-3 px-3 font-bold text-stone-800">
                        {c.ordersCount}
                      </td>

                      <td className="py-3 px-3 font-bold text-brand-900">
                        {formatCurrencyBRL(c.totalSpent)}
                      </td>

                      <td className="py-3 px-3 text-stone-500">
                        {formatDateBR(c.lastPurchaseDate)}
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            c.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          {c.status === 'active' ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-stone-500">
                        {formatDateBR(c.createdAt)}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onViewProfile(c)}
                            title="Perfil completo"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(c)}
                            title="Editar cliente"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 cursor-pointer"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenWhatsApp(c)}
                            title="Abrir WhatsApp"
                            className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          >
                            <MessageCircle size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleStatus(c)}
                            title={c.status === 'active' ? 'Desativar' : 'Ativar'}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              c.status === 'active'
                                ? 'text-emerald-700 hover:text-amber-700 hover:bg-amber-50'
                                : 'text-stone-400 hover:text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(c)}
                            title="Excluir cliente"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Visualização em Cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginated.map((c) => {
            const addr = c.addresses.find((a) => a.isPrimary) ?? c.addresses[0];
            return (
              <article
                key={c.id}
                className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  {c.avatar ? (
                    <img
                      src={c.avatar}
                      alt={c.name}
                      className="w-12 h-12 rounded-full object-cover shrink-0 ring-2 ring-brand-100"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-brand-900 text-gold-400 text-sm font-extrabold flex items-center justify-center shrink-0">
                      {getInitials(c.name)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-stone-400">
                        {c.code} • {c.personType}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          c.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-stone-100 text-stone-600 border-stone-200'
                        }`}
                      >
                        {c.status === 'active' ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-stone-900 truncate mt-0.5">
                      {c.name}
                    </h3>
                    <p className="text-xs text-stone-500 truncate">{c.email}</p>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {addr ? `${addr.city}/${addr.state}` : 'Sem endereço'} •{' '}
                      {c.ordersCount} pedido(s)
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {c.tagIds.map((tid) => {
                    const tag = tagMap.get(tid);
                    if (!tag) return null;
                    return (
                      <span
                        key={tid}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${TAG_COLOR_STYLES[tag.color].badgeClass}`}
                      >
                        {tag.name}
                      </span>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                  <strong className="text-brand-900">
                    {formatCurrencyBRL(c.totalSpent)}
                  </strong>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onViewProfile(c)}
                      className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-900 font-bold cursor-pointer"
                    >
                      Perfil
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenWhatsApp(c)}
                      className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                      title="WhatsApp"
                    >
                      <MessageCircle size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(c)}
                      className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                      title="Editar"
                    >
                      <Pencil size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Paginação */}
      {filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200/80 px-4 py-3 text-xs text-stone-600">
          <p>
            Mostrando{' '}
            <strong className="text-stone-900">
              {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filtered.length)}
            </strong>{' '}
            de <strong className="text-stone-900">{filtered.length}</strong> clientes
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={14} />
              <span>Anterior</span>
            </button>
            {Array.from({ length: totalPages }).map((_, i) => {
              const page = i + 1;
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg font-bold cursor-pointer ${
                    safePage === page
                      ? 'bg-brand-900 text-white'
                      : 'border border-stone-200 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {page}
                </button>
              );
            })}
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 disabled:opacity-40 cursor-pointer"
            >
              <span>Próxima</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
