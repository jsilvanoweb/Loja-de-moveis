import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  DollarSign,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Lock,
  MapPin,
  MessageCircle,
  Pencil,
  Power,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import type {
  ContactPreference,
  Customer,
  CustomerAddress,
  CustomerTag,
} from '../../../types/customer';
import { CUSTOMER_MODULE_CONFIG, TAG_COLOR_STYLES } from '../../../data/customerConfig';
import { ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from '../../../data/orderConfig';
import { orderRepository } from '../../../services/orderRepository';
import { formatCurrencyBRL } from '../../../utils/formatters';
import { formatDocumentMask } from '../../../utils/validators';
import { AddressManager } from '../../common/AddressManager';

interface CustomerProfileViewProps {
  customer: Customer;
  tags: CustomerTag[];
  onBack: () => void;
  onEdit: (customer: Customer) => void;
  onToggleStatus: (customer: Customer) => void;
  onToggleTag: (customerId: string, tagId: string) => Promise<void>;
  onOpenWhatsApp: (customer: Customer) => void;
  onSaveAddresses: (customerId: string, addresses: CustomerAddress[]) => Promise<void>;
  onAddSupportLog: (
    customerId: string,
    input: {
      channel: ContactPreference | 'Presencial';
      subject: string;
      notes: string;
      agentName: string;
    }
  ) => Promise<void>;
  onSaveInternalNotes: (customerId: string, notes: string) => Promise<void>;
  onUpdatePrivacy: (
    customerId: string,
    input: { marketingOptIn?: boolean; preferredChannel?: ContactPreference }
  ) => Promise<void>;
  onRequestPrivacyAction: (
    customerId: string,
    kind: 'update' | 'anonymization'
  ) => Promise<void>;
}

type ProfileTab =
  | 'overview'
  | 'data'
  | 'addresses'
  | 'orders'
  | 'financial'
  | 'support'
  | 'activities';

function formatDateTimeBR(iso?: string): string {
  if (!iso) return '—';
  const [dPart, tPart] = iso.split('T');
  const [y, m, d] = dPart.split('-');
  return tPart ? `${d}/${m}/${y} ${tPart.slice(0, 5)}` : `${d}/${m}/${y}`;
}

export function CustomerProfileView({
  customer,
  tags,
  onBack,
  onEdit,
  onToggleStatus,
  onToggleTag,
  onOpenWhatsApp,
  onSaveAddresses,
  onAddSupportLog,
  onSaveInternalNotes,
  onUpdatePrivacy,
  onRequestPrivacyAction,
}: CustomerProfileViewProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [revealDoc, setRevealDoc] = useState(false);
  const [notesDraft, setNotesDraft] = useState(customer.internalNotes);
  const [supportChannel, setSupportChannel] = useState<ContactPreference | 'Presencial'>('WhatsApp');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportNotes, setSupportNotes] = useState('');

  async function handleSupportSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supportSubject.trim() || !supportNotes.trim()) return;
    await onAddSupportLog(customer.id, {
      channel: supportChannel,
      subject: supportSubject,
      notes: supportNotes,
      agentName: 'Ana Paula (Admin)',
    });
    setSupportSubject('');
    setSupportNotes('');
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Perfil */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 cursor-pointer shrink-0"
              aria-label="Voltar"
            >
              <ArrowLeft size={18} />
            </button>

            {customer.avatar ? (
              <img
                src={customer.avatar}
                alt={customer.name}
                className="w-14 h-14 rounded-full object-cover ring-2 ring-brand-100 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-brand-900 text-gold-400 text-lg font-extrabold flex items-center justify-center shrink-0">
                {customer.name.slice(0, 2).toUpperCase()}
              </div>
            )}

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950">
                  {customer.name}
                </h1>
                <span className="text-xs font-mono text-stone-400">
                  {customer.code}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    customer.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-stone-100 text-stone-600 border-stone-200'
                  }`}
                >
                  {customer.status === 'active' ? 'Ativo' : 'Inativo'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 mt-1">
                <span>{customer.email}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 font-mono">
                  {customer.personType}: {formatDocumentMask(customer.document, revealDoc)}
                  <button
                    type="button"
                    onClick={() => setRevealDoc((p) => !p)}
                    className="text-brand-800 hover:text-brand-900 cursor-pointer ml-1"
                    title="Mostrar/Ocultar documento"
                  >
                    {revealDoc ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                </span>
                <span>•</span>
                <span>Origem: {customer.origin}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenWhatsApp(customer)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              <MessageCircle size={14} />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleStatus(customer)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
            >
              <Power size={14} />
              <span>{customer.status === 'active' ? 'Desativar' : 'Ativar'}</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(customer)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer"
            >
              <Pencil size={14} />
              <span>Editar</span>
            </button>
          </div>
        </div>

        {/* Etiquetas clicáveis */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-stone-100">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 mr-1">
            Etiquetas:
          </span>
          {tags.map((tag) => {
            const active = customer.tagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => onToggleTag(customer.id, tag.id)}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                  active
                    ? TAG_COLOR_STYLES[tag.color].badgeClass
                    : 'bg-stone-50 text-stone-400 border-stone-200 hover:text-stone-600'
                }`}
              >
                {active ? '✓ ' : '+ '}
                {tag.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Abas */}
      <div className="flex flex-wrap items-center gap-1 border-b border-stone-200">
        {[
          { id: 'overview', label: 'Visão geral', icon: User },
          { id: 'data', label: 'Dados cadastrais e Privacidade', icon: FileText },
          { id: 'addresses', label: `Endereços (${customer.addresses.length})`, icon: MapPin },
          { id: 'orders', label: `Histórico de pedidos (${customer.ordersCount})`, icon: ShoppingBag },
          { id: 'financial', label: 'Financeiro', icon: DollarSign },
          { id: 'support', label: `Atendimentos (${customer.supportLogs.length})`, icon: Headphones },
          { id: 'activities', label: `Atividades (${customer.activities.length})`, icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as ProfileTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'border-brand-900 text-brand-900'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Visão geral */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs sm:text-sm">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-extrabold text-brand-950 border-b border-stone-100 pb-2">
              Contatos Principais
            </h2>
            <p><strong>Telefone:</strong> {customer.phone}</p>
            <p><strong>Secundário:</strong> {customer.secondaryPhone || '—'}</p>
            <p><strong>WhatsApp:</strong> {customer.whatsapp || '—'}</p>
            <p><strong>E-mail:</strong> {customer.email}</p>
            <p><strong>Preferência:</strong> {customer.contactPreference}</p>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-extrabold text-brand-950 border-b border-stone-100 pb-2">
              Indicadores Comerciais (Demo)
            </h2>
            <p><strong>Pedidos realizados:</strong> {customer.ordersCount}</p>
            <p>
              <strong>Total acumulado:</strong>{' '}
              <span className="font-extrabold text-brand-900">
                {formatCurrencyBRL(customer.totalSpent)}
              </span>
            </p>
            <p>
              <strong>Última compra:</strong>{' '}
              {formatDateTimeBR(customer.lastPurchaseDate)}
            </p>
            <p>
              <strong>Preferências:</strong>{' '}
              {customer.purchasePreferences || 'Não informado'}
            </p>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-extrabold text-brand-950 border-b border-stone-100 pb-2">
              Observações Internas
            </h2>
            <textarea
              rows={3}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-stone-200 text-xs"
              placeholder="Adicione observações privadas..."
            />
            <button
              type="button"
              onClick={() => onSaveInternalNotes(customer.id, notesDraft)}
              className="px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
            >
              Salvar Observações
            </button>
          </div>
        </div>
      )}

      {/* 2. Dados cadastrais & Privacidade */}
      {activeTab === 'data' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs sm:text-sm">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <h2 className="text-sm font-extrabold text-brand-950">
                Dados Cadastrais
              </h2>
              <button
                type="button"
                onClick={() => onEdit(customer)}
                className="text-xs font-bold text-brand-900 hover:underline cursor-pointer"
              >
                Editar tudo
              </button>
            </div>
            <p><strong>Código:</strong> {customer.code}</p>
            <p><strong>Tipo:</strong> {customer.personType === 'PF' ? 'Pessoa Física' : 'Pessoa Jurídica'}</p>
            <p><strong>Nome / Razão Social:</strong> {customer.name}</p>
            {customer.tradeName && <p><strong>Nome Fantasia:</strong> {customer.tradeName}</p>}
            <p><strong>Documento:</strong> {formatDocumentMask(customer.document, revealDoc)}</p>
            {customer.birthDate && <p><strong>Nascimento:</strong> {formatDateTimeBR(customer.birthDate)}</p>}
            {customer.stateRegistration && <p><strong>IE:</strong> {customer.stateRegistration}</p>}
            <p><strong>Data de cadastro:</strong> {formatDateTimeBR(customer.createdAt)}</p>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 border-b border-stone-100 pb-2">
              <ShieldCheck size={17} className="text-brand-900" />
              <h2 className="text-sm font-extrabold text-brand-950">
                Privacidade e Proteção de Dados (LGPD)
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center gap-2 font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customer.privacy.marketingOptIn}
                  onChange={(e) =>
                    onUpdatePrivacy(customer.id, { marketingOptIn: e.target.checked })
                  }
                />
                <span>Autoriza comunicações promocionais e ofertas</span>
              </label>

              <div className="flex items-center gap-3">
                <span className="font-bold text-stone-700">Canal preferencial:</span>
                <select
                  value={customer.privacy.preferredChannel}
                  onChange={(e) =>
                    onUpdatePrivacy(customer.id, {
                      preferredChannel: e.target.value as ContactPreference,
                    })
                  }
                  className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white"
                >
                  {CUSTOMER_MODULE_CONFIG.contactPreferences.map((pref) => (
                    <option key={pref} value={pref}>
                      {pref}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-stone-100 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onRequestPrivacyAction(customer.id, 'update')}
                  className="px-3.5 py-2 rounded-xl border border-stone-200 hover:border-brand-700 font-semibold text-stone-700 cursor-pointer"
                >
                  Solicitar Atualização Cadastral
                </button>
                <button
                  type="button"
                  onClick={() => onRequestPrivacyAction(customer.id, 'anonymization')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 font-semibold text-amber-900 cursor-pointer"
                >
                  <Lock size={13} />
                  <span>Solicitar Anonimização / Exclusão LGPD</span>
                </button>
              </div>

              {(customer.privacy.updateRequestedAt ||
                customer.privacy.anonymizationRequestedAt) && (
                <div className="p-2.5 rounded-xl bg-stone-50 text-[11px] text-stone-600 space-y-1">
                  {customer.privacy.updateRequestedAt && (
                    <p>
                      Última solicitação de atualização:{' '}
                      {formatDateTimeBR(customer.privacy.updateRequestedAt)}
                    </p>
                  )}
                  {customer.privacy.anonymizationRequestedAt && (
                    <p>
                      Solicitação de anonimização registrada em:{' '}
                      {formatDateTimeBR(customer.privacy.anonymizationRequestedAt)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Endereços */}
      {activeTab === 'addresses' && (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs">
          <AddressManager
            addresses={customer.addresses}
            onChange={(next) => {
              void onSaveAddresses(customer.id, next);
            }}
          />
        </div>
      )}

      {/* 4. Histórico de pedidos */}
      {activeTab === 'orders' && (() => {
        const customerOrders = orderRepository.getByCustomerId(customer.id);
        return (
          <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-100 bg-brand-50/50 text-xs text-brand-900 flex items-center justify-between gap-2">
              <span>
                <strong>Sincronizado com Pedidos:</strong> pedidos registrados para este cliente aparecem automaticamente aqui.
              </span>
              <Link
                to="/admin/pedidos?status=novo"
                className="font-bold text-brand-900 hover:underline shrink-0"
              >
                + Novo pedido
              </Link>
            </div>
            {customerOrders.length === 0 ? (
              <div className="p-10 text-center text-xs text-stone-500">
                Nenhum pedido vinculado a este cliente até o momento.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 text-stone-500 uppercase text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Pedido</th>
                      <th className="py-3 px-3">Data</th>
                      <th className="py-3 px-3">Itens</th>
                      <th className="py-3 px-3">Pagamento</th>
                      <th className="py-3 px-3">Valor</th>
                      <th className="py-3 px-3">Situação</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {customerOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-cream-50/50">
                        <td className="py-3 px-4 font-bold text-brand-900">
                          {ord.orderNumber}
                        </td>
                        <td className="py-3 px-3">
                          {formatDateTimeBR(ord.createdAt)}
                        </td>
                        <td className="py-3 px-3 text-stone-600">
                          {ord.itemsCount}{' '}
                          {ord.itemsCount === 1 ? 'item' : 'itens'}
                        </td>
                        <td className="py-3 px-3">
                          <span className="block font-medium text-stone-700">
                            {ord.paymentMethod}
                          </span>
                          <span
                            className={`inline-block mt-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                              PAYMENT_STATUS_STYLES[ord.paymentStatus]
                            }`}
                          >
                            {ord.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold text-brand-950">
                          {formatCurrencyBRL(ord.total)}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              ORDER_STATUS_STYLES[ord.orderStatus]
                            }`}
                          >
                            {ord.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            to={`/admin/pedidos?pedido=${ord.id}`}
                            className="inline-flex items-center gap-1 font-bold text-brand-900 hover:underline"
                          >
                            Ver pedido
                            <ExternalLink size={12} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {/* 5. Financeiro */}
      {activeTab === 'financial' && (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-100 bg-brand-50/50 text-xs text-brand-900">
            <strong>Módulo Financeiro futuro:</strong> espaço preparado para pagamentos confirmados, parcelas pendentes e estornos.
          </div>
          {customer.demoFinancials.length === 0 ? (
            <div className="p-10 text-center text-xs text-stone-500">
              Nenhum lançamento financeiro demonstrativo para este cliente.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 text-stone-500 uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Descrição</th>
                    <th className="py-3 px-3">Vencimento / Data</th>
                    <th className="py-3 px-3">Forma</th>
                    <th className="py-3 px-3">Valor</th>
                    <th className="py-3 px-4">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {customer.demoFinancials.map((fin) => (
                    <tr key={fin.id}>
                      <td className="py-3 px-4 font-bold">{fin.description}</td>
                      <td className="py-3 px-3">{formatDateTimeBR(fin.dueDate)}</td>
                      <td className="py-3 px-3">{fin.method}</td>
                      <td className="py-3 px-3 font-bold">{formatCurrencyBRL(fin.amount)}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            fin.status === 'Pago'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {fin.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 6. Atendimentos */}
      {activeTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleSupportSubmit}
            className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-3 h-fit"
          >
            <h2 className="text-sm font-extrabold text-stone-900">
              Registrar Novo Atendimento
            </h2>
            <select
              value={supportChannel}
              onChange={(e) =>
                setSupportChannel(e.target.value as ContactPreference | 'Presencial')
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white"
            >
              <option value="WhatsApp">WhatsApp</option>
              <option value="Telefone">Telefone</option>
              <option value="E-mail">E-mail</option>
              <option value="Presencial">Presencial</option>
            </select>
            <input
              type="text"
              required
              value={supportSubject}
              onChange={(e) => setSupportSubject(e.target.value)}
              placeholder="Assunto do atendimento"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
            />
            <textarea
              rows={3}
              required
              value={supportNotes}
              onChange={(e) => setSupportNotes(e.target.value)}
              placeholder="Resumo do contato e encaminhamento..."
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-900 text-white text-xs font-bold cursor-pointer"
            >
              Salvar Atendimento
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-extrabold text-stone-900">
              Histórico de Atendimentos
            </h2>
            {customer.supportLogs.length === 0 ? (
              <p className="text-xs text-stone-400 text-center py-6">
                Nenhum atendimento registrado ainda.
              </p>
            ) : (
              <div className="space-y-2.5">
                {customer.supportLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-brand-900">
                        {log.channel} — {log.subject}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {formatDateTimeBR(log.createdAt)}
                      </span>
                    </div>
                    <p className="text-stone-700">{log.notes}</p>
                    <p className="text-[11px] text-stone-400">Por: {log.agentName}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. Atividades */}
      {activeTab === 'activities' && (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-extrabold text-stone-900">
            Histórico de Alterações e Movimentações
          </h2>
          {customer.activities.length === 0 ? (
            <p className="text-xs text-stone-400 text-center py-6">
              Nenhuma atividade registrada ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {customer.activities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-stone-50 text-xs"
                >
                  <div>
                    <p className="font-semibold text-stone-800">{act.action}</p>
                    <p className="text-[11px] text-stone-400">Responsável: {act.actor}</p>
                  </div>
                  <span className="text-[11px] text-stone-500 shrink-0">
                    {formatDateTimeBR(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
