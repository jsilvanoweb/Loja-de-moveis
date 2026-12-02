import { useMemo, useState } from 'react';
import {
  Building2,
  Eye,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { Supplier, SupplierStatus } from '../../../types/supplier';
import { supplierRepository } from '../../../services/supplierRepository';

interface SupplierListProps {
  suppliers: Supplier[];
  isLoading: boolean;
  onCreateNew: () => void;
  onViewDetails: (supplier: Supplier) => void;
  onEdit: (supplier: Supplier) => void;
  onToggleStatus: (supplier: Supplier) => void;
  onDeleteRequest: (supplier: Supplier) => void;
}

function getAverageScore(s: Supplier): number {
  const { quality, deadlines, service, commercialTerms } = s.rating;
  return Number(((quality + deadlines + service + commercialTerms) / 4).toFixed(1));
}

function formatDateBR(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export function SupplierList({
  suppliers,
  isLoading,
  onCreateNew,
  onViewDetails,
  onEdit,
  onToggleStatus,
  onDeleteRequest,
}: SupplierListProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SupplierStatus>('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [segmentFilter, setSegmentFilter] = useState('all');

  const cities = useMemo(
    () => Array.from(new Set(suppliers.map((s) => s.city).filter(Boolean))).sort(),
    [suppliers]
  );
  const segments = useMemo(
    () => Array.from(new Set(suppliers.map((s) => s.segment).filter(Boolean))).sort(),
    [suppliers]
  );

  const summary = useMemo(() => {
    const active = suppliers.filter((s) => s.status === 'active').length;
    const totalLinked = suppliers.reduce(
      (sum, s) => sum + supplierRepository.getLinkedProducts(s.id).length,
      0
    );
    const avgScore =
      suppliers.length > 0
        ? (
            suppliers.reduce((sum, s) => sum + getAverageScore(s), 0) / suppliers.length
          ).toFixed(1)
        : '—';

    return {
      total: suppliers.length,
      active,
      totalLinked,
      avgScore,
    };
  }, [suppliers]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const digits = q.replace(/\D/g, '');
    return suppliers.filter((s) => {
      const matchesSearch =
        !q ||
        s.tradeName.toLowerCase().includes(q) ||
        s.companyName.toLowerCase().includes(q) ||
        s.contactName.toLowerCase().includes(q) ||
        s.cnpj.toLowerCase().includes(q) ||
        (digits.length >= 3 && s.cnpj.replace(/\D/g, '').includes(digits));
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchesCity = cityFilter === 'all' || s.city === cityFilter;
      const matchesSegment = segmentFilter === 'all' || s.segment === segmentFilter;
      return matchesSearch && matchesStatus && matchesCity && matchesSegment;
    });
  }, [suppliers, search, statusFilter, cityFilter, segmentFilter]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-950 tracking-tight">
            Fornecedores
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
            Gerencie fabricantes, contatos comerciais, produtos fornecidos e avaliações internas.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Plus size={17} />
          <span>Cadastrar Fornecedor</span>
        </button>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Total Cadastrado</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">{summary.total}</p>
          <p className="text-[11px] text-stone-400 mt-0.5">Parceiros registrados</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Fornecedores Ativos</p>
          <p className="text-2xl font-extrabold text-brand-900 mt-1">{summary.active}</p>
          <p className="text-[11px] text-emerald-700 mt-0.5">Disponíveis para compras</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Vínculos com Produtos</p>
          <p className="text-2xl font-extrabold text-stone-900 mt-1">
            {summary.totalLinked}
          </p>
          <p className="text-[11px] text-stone-400 mt-0.5">Associações no catálogo</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
          <p className="text-xs font-semibold text-stone-500">Avaliação Média</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1 inline-flex items-center gap-1.5">
            <span>{summary.avgScore}</span>
            <Star size={18} className="fill-amber-400 text-amber-400" />
          </p>
          <p className="text-[11px] text-stone-400 mt-0.5">Nota interna privada</p>
        </div>
      </div>

      {/* Pesquisa e filtros */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por nome, CNPJ ou responsável..."
              aria-label="Pesquisar fornecedores"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm focus:outline-none focus:bg-white focus:border-brand-700"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | SupplierStatus)
              }
              aria-label="Filtrar por status"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="all">Todos os status</option>
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="Filtrar por cidade"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="all">Todas as cidades</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value)}
              aria-label="Filtrar por segmento"
              className="w-full h-10 px-3 rounded-xl bg-stone-50 border border-stone-200 text-xs sm:text-sm text-stone-700"
            >
              <option value="all">Todos os segmentos</option>
              {segments.map((seg) => (
                <option key={seg} value={seg}>
                  {seg}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tabela */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 bg-stone-100 rounded-xl w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-12 text-center">
          <Building2 size={36} className="text-stone-400 mx-auto mb-3" />
          <h2 className="text-base font-bold text-stone-900">
            Nenhum fornecedor encontrado
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Ajuste os filtros ou cadastre um novo fornecedor parceiro.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/80">
                  <th className="py-3.5 px-4">Fornecedor</th>
                  <th className="py-3.5 px-3">CNPJ</th>
                  <th className="py-3.5 px-3">Responsável</th>
                  <th className="py-3.5 px-3">Telefone</th>
                  <th className="py-3.5 px-3">Cidade / UF</th>
                  <th className="py-3.5 px-3">Produtos</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Cadastro</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                {filtered.map((sup) => {
                  const linkedCount = supplierRepository.getLinkedProducts(sup.id).length;
                  const score = getAverageScore(sup);
                  return (
                    <tr key={sup.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => onViewDetails(sup)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-bold text-stone-900 group-hover:text-brand-900">
                            {sup.tradeName}
                          </p>
                          <p className="text-[11px] text-stone-400 truncate max-w-[210px]">
                            {sup.segment} • ★ {score}
                          </p>
                        </button>
                      </td>

                      <td className="py-3 px-3 font-mono text-xs text-stone-600">
                        {sup.cnpj}
                      </td>

                      <td className="py-3 px-3 text-xs font-medium text-stone-800">
                        {sup.contactName}
                      </td>

                      <td className="py-3 px-3 text-xs text-stone-600">
                        <span className="inline-flex items-center gap-1">
                          <Phone size={12} className="text-brand-800" />
                          <span>{sup.phone}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 text-xs text-stone-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} className="text-stone-400" />
                          <span>
                            {sup.city}/{sup.state}
                          </span>
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-900 text-xs font-bold">
                          {linkedCount} produto(s)
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            sup.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          {sup.status === 'active' ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-xs text-stone-500">
                        {formatDateBR(sup.createdAt)}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onViewDetails(sup)}
                            title="Detalhes do fornecedor"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(sup)}
                            title="Editar fornecedor"
                            className="p-1.5 rounded-lg text-stone-500 hover:text-brand-900 hover:bg-brand-50 cursor-pointer"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleStatus(sup)}
                            title={
                              sup.status === 'active'
                                ? 'Desativar fornecedor'
                                : 'Ativar fornecedor'
                            }
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              sup.status === 'active'
                                ? 'text-emerald-700 hover:text-amber-700 hover:bg-amber-50'
                                : 'text-stone-400 hover:text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(sup)}
                            title="Excluir fornecedor"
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
      )}
    </div>
  );
}
