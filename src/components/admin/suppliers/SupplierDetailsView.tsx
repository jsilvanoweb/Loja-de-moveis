import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  History,
  Lock,
  MessageSquarePlus,
  Package,
  Pencil,
  Power,
  Star,
  Trash2,
} from 'lucide-react';
import type { Supplier, SupplierRating } from '../../../types/supplier';
import { supplierRepository } from '../../../services/supplierRepository';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface SupplierDetailsViewProps {
  supplier: Supplier;
  onBack: () => void;
  onEdit: (supplier: Supplier) => void;
  onToggleStatus: (supplier: Supplier) => void;
  onSaveRating: (id: string, rating: SupplierRating) => Promise<void>;
  onAddNote: (
    id: string,
    input: { author: string; type: 'comentario' | 'ocorrencia'; text: string }
  ) => Promise<void>;
  onRemoveNote: (id: string, noteId: string) => Promise<void>;
}

type DetailTab = 'overview' | 'products' | 'history' | 'evaluations';

function formatDateTimeBR(iso: string): string {
  const [dPart, tPart] = iso.split('T');
  const [y, m, d] = dPart.split('-');
  return tPart ? `${d}/${m}/${y} ${tPart.slice(0, 5)}` : `${d}/${m}/${y}`;
}

export function SupplierDetailsView({
  supplier,
  onBack,
  onEdit,
  onToggleStatus,
  onSaveRating,
  onAddNote,
  onRemoveNote,
}: SupplierDetailsViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [ratingDraft, setRatingDraft] = useState<SupplierRating>(supplier.rating);
  const [noteType, setNoteType] = useState<'comentario' | 'ocorrencia'>('comentario');
  const [noteText, setNoteText] = useState('');

  const linkedProducts = supplierRepository.getLinkedProducts(supplier.id);
  const linkedMovements = supplierRepository.getLinkedMovements(supplier.id);

  const totalUnitsReceived = linkedMovements.reduce(
    (sum, m) => sum + m.quantityMoved,
    0
  );
  const totalPurchaseAmount = linkedMovements.reduce(
    (sum, m) =>
      sum +
      (m.totalCost ?? (m.unitCost ? m.unitCost * m.quantityMoved : 0)),
    0
  );

  const avgScore = (
    (supplier.rating.quality +
      supplier.rating.deadlines +
      supplier.rating.service +
      supplier.rating.commercialTerms) /
    4
  ).toFixed(1);

  async function handleNoteSubmit(e: FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    await onAddNote(supplier.id, {
      author: 'Ana Paula (Admin)',
      type: noteType,
      text: noteText,
    });
    setNoteText('');
  }

  return (
    <div className="space-y-6">
      {/* Topo */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 cursor-pointer shrink-0 mt-0.5"
            aria-label="Voltar para lista de fornecedores"
          >
            <ArrowLeft size={18} />
          </button>

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950">
                {supplier.tradeName}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  supplier.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-stone-100 text-stone-600 border-stone-200'
                }`}
              >
                {supplier.status === 'active' ? 'Ativo' : 'Inativo'}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                <Star size={12} className="fill-amber-400 text-amber-400" />
                <span>{avgScore} / 5,0</span>
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              {supplier.companyName} • CNPJ: <span className="font-mono">{supplier.cnpj}</span> •{' '}
              {supplier.segment}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleStatus(supplier)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            <Power size={14} />
            <span>{supplier.status === 'active' ? 'Desativar' : 'Ativar'}</span>
          </button>
          <button
            type="button"
            onClick={() => onEdit(supplier)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
          >
            <Pencil size={14} />
            <span>Editar Fornecedor</span>
          </button>
        </div>
      </div>

      {/* Abas */}
      <div className="flex flex-wrap items-center gap-1 border-b border-stone-200">
        {[
          { id: 'overview', label: 'Empresa, Contato e Comercial', icon: Building2 },
          {
            id: 'products',
            label: `Produtos Fornecidos (${linkedProducts.length})`,
            icon: Package,
          },
          {
            id: 'history',
            label: `Entradas e Compras (${linkedMovements.length})`,
            icon: History,
          },
          {
            id: 'evaluations',
            label: `Avaliação e Obs. Internas (${supplier.internalNotes.length})`,
            icon: Lock,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as DetailTab)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-brand-900 text-brand-900'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Aba 1: Empresa, Contato e Comercial */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs sm:text-sm">
          <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-extrabold text-brand-950 border-b border-stone-100 pb-2">
              Dados da Empresa
            </h2>
            <p><strong>Razão Social:</strong> {supplier.companyName}</p>
            <p><strong>Nome Fantasia:</strong> {supplier.tradeName}</p>
            <p><strong>CNPJ:</strong> <span className="font-mono">{supplier.cnpj}</span></p>
            <p>
              <strong>Inscrição Estadual:</strong>{' '}
              {supplier.stateRegistration || 'Não informada'}
            </p>
            <p><strong>Segmento:</strong> {supplier.segment}</p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-extrabold text-brand-950 border-b border-stone-100 pb-2">
              Informações de Contato
            </h2>
            <p><strong>Responsável:</strong> {supplier.contactName}</p>
            <p><strong>Telefone:</strong> {supplier.phone}</p>
            <p><strong>WhatsApp:</strong> {supplier.whatsapp || '—'}</p>
            <p><strong>E-mail:</strong> {supplier.email}</p>
            <p>
              <strong>Site:</strong>{' '}
              {supplier.website ? (
                <a
                  href={supplier.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-brand-900 hover:underline inline-flex items-center gap-1"
                >
                  <span>{supplier.website}</span>
                  <ExternalLink size={12} />
                </a>
              ) : (
                '—'
              )}
            </p>
            <p>
              <strong>Endereço:</strong>{' '}
              {supplier.address
                ? `${supplier.address} — ${supplier.city}/${supplier.state} (${supplier.zipCode})`
                : `${supplier.city}/${supplier.state}`}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-extrabold text-brand-950 border-b border-stone-100 pb-2">
              Condições Comerciais
            </h2>
            <p>
              <strong>Prazo médio de entrega:</strong> {supplier.avgDeliveryDays} dias
            </p>
            <p>
              <strong>Pedido mínimo:</strong>{' '}
              {formatCurrencyBRL(supplier.minOrderValue)}
            </p>
            <p><strong>Prazo de pagamento:</strong> {supplier.paymentTerm}</p>
            <p>
              <strong>Condições:</strong> {supplier.paymentConditions}
            </p>
            <p className="pt-1 text-stone-600">
              <strong>Observações:</strong>{' '}
              {supplier.commercialNotes || 'Nenhuma observação registrada.'}
            </p>
          </div>
        </div>
      )}

      {/* Aba 2: Produtos Fornecidos */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          {linkedProducts.length === 0 ? (
            <div className="p-10 text-center text-xs text-stone-500">
              Nenhum produto associado a este fornecedor ainda. Vincule-o no cadastro ou edição de produtos.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/80">
                    <th className="py-3 px-4">Produto</th>
                    <th className="py-3 px-3">SKU</th>
                    <th className="py-3 px-3">Categoria</th>
                    <th className="py-3 px-3">Vínculo</th>
                    <th className="py-3 px-3">Custo Ref.</th>
                    <th className="py-3 px-4">Estoque</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs">
                  {linkedProducts.map((p) => {
                    const isPrimary = p.primarySupplierId === supplier.id;
                    return (
                      <tr key={p.id} className="hover:bg-stone-50/70">
                        <td className="py-3 px-4 font-bold text-stone-900">{p.name}</td>
                        <td className="py-3 px-3 font-mono text-stone-500">{p.sku}</td>
                        <td className="py-3 px-3">{p.categoryName}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              isPrimary
                                ? 'bg-brand-100 text-brand-900'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {isPrimary ? 'Principal' : 'Alternativo'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold">
                          {formatCurrencyBRL(p.costPrice)}
                        </td>
                        <td className="py-3 px-4 font-bold text-brand-900">
                          {p.stockQuantity} un.
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-4 py-3 border-t border-stone-100 bg-stone-50 text-right">
            <Link
              to="/admin/produtos"
              className="text-xs font-bold text-brand-900 hover:underline"
            >
              Gerenciar vínculos no módulo de Produtos →
            </Link>
          </div>
        </div>
      )}

      {/* Aba 3: Histórico de Entradas e Compras */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
              <p className="text-xs font-semibold text-stone-500">Entradas Registradas</p>
              <p className="text-2xl font-extrabold text-stone-900 mt-1">
                {linkedMovements.length}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
              <p className="text-xs font-semibold text-stone-500">Unidades Recebidas</p>
              <p className="text-2xl font-extrabold text-brand-900 mt-1">
                {totalUnitsReceived} un.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs">
              <p className="text-xs font-semibold text-stone-500">
                Total em Compras (com custo informado)
              </p>
              <p className="text-2xl font-extrabold text-stone-900 mt-1">
                {formatCurrencyBRL(totalPurchaseAmount)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
            {linkedMovements.length === 0 ? (
              <div className="p-10 text-center text-xs text-stone-500">
                Nenhuma entrada de estoque registrada para este fornecedor até o momento.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[740px]">
                  <thead>
                    <tr className="bg-stone-50 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-200/80">
                      <th className="py-3 px-4">Data</th>
                      <th className="py-3 px-3">Produto</th>
                      <th className="py-3 px-3">Qtd.</th>
                      <th className="py-3 px-3">Custo Unit.</th>
                      <th className="py-3 px-3">Valor Total</th>
                      <th className="py-3 px-3">Nota Fiscal</th>
                      <th className="py-3 px-4">Responsável</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs">
                    {linkedMovements.map((m) => {
                      const total =
                        m.totalCost ??
                        (m.unitCost ? m.unitCost * m.quantityMoved : undefined);
                      return (
                        <tr key={m.id}>
                          <td className="py-3 px-4 text-stone-600">
                            {formatDateTimeBR(m.dateTime)}
                          </td>
                          <td className="py-3 px-3">
                            <p className="font-bold text-stone-900">{m.productName}</p>
                            {m.variationLabel && (
                              <p className="text-[11px] text-stone-400">
                                {m.variationLabel}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-3 font-extrabold text-emerald-700">
                            +{m.quantityMoved} un.
                          </td>
                          <td className="py-3 px-3">
                            {m.unitCost ? formatCurrencyBRL(m.unitCost) : '—'}
                          </td>
                          <td className="py-3 px-3 font-bold text-stone-900">
                            {total !== undefined ? formatCurrencyBRL(total) : '—'}
                          </td>
                          <td className="py-3 px-3 font-mono text-stone-600">
                            {m.invoiceNumber || '—'}
                          </td>
                          <td className="py-3 px-4">{m.responsible}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Aba 4: Avaliação Interna & Comentários Privados */}
      {activeTab === 'evaluations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Avaliação 1-5 */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-stone-900">
                  Avaliação Interna Privada
                </h2>
                <p className="text-[11px] text-stone-500">
                  Visível somente para administradores no painel
                </p>
              </div>
              <Lock size={15} className="text-brand-800" />
            </div>

            {(
              [
                { key: 'quality', label: 'Qualidade dos produtos' },
                { key: 'deadlines', label: 'Cumprimento dos prazos' },
                { key: 'service', label: 'Atendimento' },
                { key: 'commercialTerms', label: 'Condições comerciais' },
              ] as const
            ).map((item) => {
              const score = ratingDraft[item.key];
              return (
                <div key={item.key} className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-700">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          setRatingDraft((prev) => ({ ...prev, [item.key]: star }))
                        }
                        aria-label={`${item.label}: nota ${star}`}
                        className="p-0.5 cursor-pointer"
                      >
                        <Star
                          size={18}
                          className={
                            star <= score
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-stone-300'
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => onSaveRating(supplier.id, ratingDraft)}
              className="w-full py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
            >
              Salvar Avaliação Interna
            </button>
          </div>

          {/* Comentários e Ocorrências */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-extrabold text-stone-900 border-b border-stone-100 pb-3">
              Comentários e Ocorrências Internas
            </h2>

            <form onSubmit={handleNoteSubmit} className="space-y-2.5">
              <div className="flex flex-wrap gap-2">
                <select
                  value={noteType}
                  onChange={(e) =>
                    setNoteType(e.target.value as 'comentario' | 'ocorrencia')
                  }
                  className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold bg-stone-50"
                >
                  <option value="comentario">Comentário</option>
                  <option value="ocorrencia">Ocorrência</option>
                </select>
                <input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Registre um comentário, atraso ou observação interna..."
                  className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-stone-200 text-xs sm:text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
                >
                  <MessageSquarePlus size={14} />
                  <span>Registrar</span>
                </button>
              </div>
            </form>

            {supplier.internalNotes.length === 0 ? (
              <p className="text-xs text-stone-400 text-center py-6">
                Nenhuma observação ou ocorrência registrada para este fornecedor.
              </p>
            ) : (
              <div className="space-y-2.5">
                {supplier.internalNotes.map((note) => (
                  <div
                    key={note.id}
                    className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            note.type === 'ocorrencia'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-brand-100 text-brand-900'
                          }`}
                        >
                          {note.type === 'ocorrencia' ? 'Ocorrência' : 'Comentário'}
                        </span>
                        <span className="text-[11px] font-bold text-stone-700">
                          {note.author}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          {formatDateTimeBR(note.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-stone-700 leading-relaxed">
                        {note.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveNote(supplier.id, note.id)}
                      title="Remover registro"
                      className="p-1 rounded-lg text-stone-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
