import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquarePlus,
  Paperclip,
  Phone,
  Search,
  Send,
  ShoppingBag,
  Star,
  StickyNote,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  useAdminAuthentication,
  useAdminAuthorization,
} from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import { useAdminUsersQuery } from '../../../hooks/useSecurity';
import {
  useConversationsQuery,
  useQuickMessagesQuery,
  useWhatsAppMutationHelper,
  useWhatsAppTeamsQuery,
} from '../../../hooks/useWhatsApp';
import { ConversationService } from '../../../services/conversationService';
import { customerRepository } from '../../../services/customerRepository';
import { MessageTemplateService } from '../../../services/messageTemplateService';
import { orderRepository } from '../../../services/orderRepository';
import { normalizeWhatsAppPhone } from '../../../services/whatsappStorage';
import type {
  ConversationPriority,
  ConversationStatus,
} from '../../../types/whatsapp';

interface ConversationCenterProps {
  mode: 'conversations' | 'attendance' | 'customers';
}

const CONVERSATION_STATUSES: ConversationStatus[] = [
  'Nova',
  'Aguardando atendimento',
  'Em atendimento',
  'Aguardando cliente',
  'Resolvida',
  'Encerrada',
];

export function ConversationCenter({ mode }: ConversationCenterProps) {
  const { currentUser } = useAdminAuthentication();
  const { hasPermission } = useAdminAuthorization();
  const { showToast } = useToast();
  const mut = useWhatsAppMutationHelper();

  const { data: conversations = [] } = useConversationsQuery();
  const { data: teams = [] } = useWhatsAppTeamsQuery();
  const { data: quickMessages = [] } = useQuickMessagesQuery();
  const { data: staffUsers = [] } = useAdminUsersQuery();

  const [selectedId, setSelectedId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [mobilePane, setMobilePane] = useState<'list' | 'chat' | 'details'>('list');

  const [composerText, setComposerText] = useState('');
  const [showQuickPicker, setShowQuickPicker] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [tagInput, setTagInput] = useState('');

  // Modal Nova Conversa
  const [showNewModal, setShowNewModal] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [newName, setNewName] = useState('');
  const [newMsg, setNewMsg] = useState('');
  const [newTeamId, setNewTeamId] = useState('team-general');

  const canReply = hasPermission('whatsapp.reply');
  const canAssign = hasPermission('whatsapp.assign');
  const canClose = hasPermission('whatsapp.close');
  const actorName = currentUser?.fullName ?? 'Atendente Demo';

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (teamFilter !== 'all' && c.teamId !== teamFilter) return false;
      if (
        q &&
        !c.customerName.toLowerCase().includes(q) &&
        !c.lastMessagePreview.toLowerCase().includes(q) &&
        !c.maskedPhone.toLowerCase().includes(q) &&
        !c.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [conversations, search, statusFilter, teamFilter]);

  const activeConversation =
    conversations.find((c) => c.id === selectedId) ?? filteredConversations[0] ?? null;

  const allCustomers = useMemo(() => customerRepository.getAll(), []);
  const allOrders = useMemo(() => orderRepository.getAll(), []);

  const linkedCustomer = useMemo(() => {
    if (!activeConversation) return undefined;
    if (activeConversation.customerId) {
      return allCustomers.find((c) => c.id === activeConversation.customerId);
    }
    return allCustomers.find(
      (c) =>
        normalizeWhatsAppPhone(c.whatsapp || c.phone || '') ===
        activeConversation.normalizedPhone
    );
  }, [activeConversation, allCustomers]);

  const relatedOrders = useMemo(() => {
    if (!activeConversation) return [];
    return allOrders.filter(
      (o) =>
        activeConversation.relatedOrderIds.includes(o.id) ||
        (linkedCustomer && o.customerId === linkedCustomer.id)
    );
  }, [activeConversation, allOrders, linkedCustomer]);

  const handleSendReply = (e: FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !canReply) return;
    mut.mutate(
      () => ConversationService.sendDemoReply(activeConversation.id, composerText, currentUser),
      {
        onSuccess: () => {
          setComposerText('');
          showToast('Resposta registrada no atendimento demonstrativo.', 'success');
        },
        onError: (err) => {
          showToast(err instanceof Error ? err.message : 'Erro ao responder.', 'error');
        },
      }
    );
  };

  const handleCreateConversation = (e: FormEvent) => {
    e.preventDefault();
    mut.mutate(
      () =>
        ConversationService.startConversation(
          {
            phone: newPhone,
            customerName: newName,
            initialMessage: newMsg,
            teamId: newTeamId,
          },
          currentUser
        ),
      {
        onSuccess: (created) => {
          const conv = created as ReturnType<typeof ConversationService.startConversation>;
          setSelectedId(conv.id);
          setMobilePane('chat');
          setShowNewModal(false);
          setNewPhone('');
          setNewName('');
          setNewMsg('');
          showToast(`Conversa iniciada com ${conv.customerName}.`, 'success');
        },
        onError: (err) => {
          showToast(err instanceof Error ? err.message : 'Dados inválidos.', 'error');
        },
      }
    );
  };

  // Aba Clientes atendidos (Seção 6 integrada sem duplicação)
  if (mode === 'customers') {
    const customersWithChat = allCustomers.map((cust) => {
      const norm = normalizeWhatsAppPhone(cust.whatsapp || cust.phone || '');
      const chats = conversations.filter(
        (c) => c.customerId === cust.id || (norm && c.normalizedPhone === norm)
      );
      return { cust, chats };
    });

    return (
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Clientes Integrados ao Atendimento WhatsApp
            </h3>
            <p className="text-xs text-stone-500">
              Identificação automática por telefone normalizado sem duplicação de cadastro.
            </p>
          </div>
          <Link
            to="/admin/clientes"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            Abrir Cadastro Completo <ExternalLink size={13} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-600 text-[11px] uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Contato</th>
                <th className="px-4 py-3 font-semibold">Pedidos / Total Compras</th>
                <th className="px-4 py-3 font-semibold">Conversas WhatsApp</th>
                <th className="px-4 py-3 font-semibold text-right">Cadastro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {customersWithChat.map(({ cust, chats }) => (
                <tr key={cust.id} className="hover:bg-stone-50/70">
                  <td className="px-4 py-3">
                    <p className="font-bold text-stone-900">{cust.name}</p>
                    <p className="text-[11px] text-stone-500">{cust.code}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{cust.whatsapp || cust.phone}</p>
                    <p className="text-[11px] text-stone-500">{cust.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{cust.ordersCount} pedido(s)</p>
                    <p className="text-[11px] text-stone-500">
                      Total: R$ {cust.totalSpent.toFixed(2)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {chats.length > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        {chats.length} conversa(s) vinculada(s)
                      </span>
                    ) : (
                      <span className="text-stone-400">Sem conversa iniciada</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to="/admin/clientes"
                      className="text-brand-900 font-semibold hover:underline"
                    >
                      Ver Ficha
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Aba Distribuição / Fila de Atendimento (Seção 7)
  if (mode === 'attendance') {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Distribuição, Fila de Espera e Priorização de Atendimentos
              </h3>
              <p className="text-xs text-stone-500">
                Atribua responsáveis, transfira equipes/departamentos e priorize chamados respeitando RBAC.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 text-stone-600 text-[11px] uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Cliente / Assunto</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Prioridade</th>
                  <th className="px-4 py-3 font-semibold">Equipe / Depto</th>
                  <th className="px-4 py-3 font-semibold">Atendente Responsável</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {conversations.map((conv) => (
                  <tr key={conv.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-stone-900">{conv.customerName}</p>
                      <p className="text-[11px] text-stone-500 truncate max-w-xs">
                        {conv.lastMessagePreview}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-800 font-semibold">
                        {conv.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={!canAssign}
                        value={conv.priority}
                        onChange={(e) =>
                          mut.mutate(() =>
                            ConversationService.assignAndTransfer(
                              conv.id,
                              {
                                teamId: conv.teamId,
                                userId: conv.assignedUserId,
                                priority: e.target.value as ConversationPriority,
                              },
                              actorName
                            )
                          )
                        }
                        className="px-2 py-1 rounded-lg border border-stone-200 bg-white disabled:opacity-50"
                      >
                        <option value="Normal">Normal</option>
                        <option value="Alta">Alta</option>
                        <option value="Urgente">Urgente</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={!canAssign}
                        value={conv.teamId}
                        onChange={(e) =>
                          mut.mutate(
                            () =>
                              ConversationService.assignAndTransfer(
                                conv.id,
                                {
                                  teamId: e.target.value,
                                  userId: conv.assignedUserId,
                                  priority: conv.priority,
                                },
                                actorName
                              ),
                            {
                              onSuccess: () =>
                                showToast('Conversa transferida para nova equipe.', 'success'),
                            }
                          )
                        }
                        className="px-2 py-1 rounded-lg border border-stone-200 bg-white disabled:opacity-50"
                      >
                        {teams.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={!canAssign}
                        value={conv.assignedUserId ?? ''}
                        onChange={(e) =>
                          mut.mutate(
                            () =>
                              ConversationService.assignAndTransfer(
                                conv.id,
                                {
                                  teamId: conv.teamId,
                                  userId: e.target.value || undefined,
                                  priority: conv.priority,
                                },
                                actorName
                              ),
                            {
                              onSuccess: () =>
                                showToast('Responsável atualizado.', 'success'),
                            }
                          )
                        }
                        className="px-2 py-1 rounded-lg border border-stone-200 bg-white disabled:opacity-50"
                      >
                        <option value="">Sem atendente (Fila)</option>
                        {staffUsers
                          .filter((u) => u.status === 'active')
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.displayName} ({u.roleName})
                            </option>
                          ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'conversations' — Central de Conversas em 3 Colunas Responsivas
  return (
    <div className="space-y-4">
      {/* Seletor de painel no Mobile */}
      <div className="flex lg:hidden items-center justify-between gap-2 bg-white p-2 rounded-2xl border border-stone-200 text-xs font-bold">
        <button
          type="button"
          onClick={() => setMobilePane('list')}
          className={`flex-1 py-2 rounded-xl cursor-pointer ${
            mobilePane === 'list' ? 'bg-brand-900 text-white' : 'text-stone-600'
          }`}
        >
          Conversas ({filteredConversations.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('chat')}
          className={`flex-1 py-2 rounded-xl cursor-pointer ${
            mobilePane === 'chat' ? 'bg-brand-900 text-white' : 'text-stone-600'
          }`}
        >
          Atendimento
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('details')}
          className={`flex-1 py-2 rounded-xl cursor-pointer ${
            mobilePane === 'details' ? 'bg-brand-900 text-white' : 'text-stone-600'
          }`}
        >
          Cliente
        </button>
      </div>

      {/* Modal Iniciar Nova Conversa */}
      {showNewModal && (
        <form
          onSubmit={handleCreateConversation}
          className="bg-white rounded-2xl border border-brand-800/30 p-4 shadow-sm space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-stone-900">Iniciar Nova Conversa (Demo)</h4>
            <button
              type="button"
              onClick={() => setShowNewModal(false)}
              className="p-1 rounded-lg hover:bg-stone-100 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Telefone / WhatsApp com DDD *"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200"
            />
            <input
              type="text"
              placeholder="Nome do contato"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200"
            />
            <select
              value={newTeamId}
              onChange={(e) => setNewTeamId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Mensagem inicial *"
              value={newMsg}
              onChange={(e) => setNewMsg(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-brand-900 text-white font-semibold hover:bg-brand-800 cursor-pointer"
          >
            Criar Conversa
          </button>
        </form>
      )}

      {/* Layout 3 Colunas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[620px]">
        {/* COLUNA ESQUERDA: Lista de Conversas */}
        <div
          className={`lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-stone-200 shadow-xs flex flex-col overflow-hidden ${
            mobilePane !== 'list' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-3.5 border-b border-stone-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-900">
                Caixa de Entrada ({filteredConversations.length})
              </span>
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-brand-900 text-white text-[11px] font-semibold hover:bg-brand-800 cursor-pointer"
              >
                <MessageSquarePlus size={13} /> Nova
              </button>
            </div>

            <div className="relative">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cliente, tag ou mensagem..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-stone-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-stone-200 bg-white"
              >
                <option value="all">Todos status</option>
                {CONVERSATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-stone-200 bg-white"
              >
                <option value="all">Todas equipes</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
            {filteredConversations.map((conv) => {
              const selected = activeConversation?.id === conv.id;
              const initials = conv.customerName
                .split(/\s+/)
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(conv.id);
                    setMobilePane('chat');
                  }}
                  className={`w-full text-left p-3.5 transition-colors cursor-pointer flex items-start gap-2.5 ${
                    selected ? 'bg-brand-900/5 border-l-4 border-brand-900' : 'hover:bg-stone-50'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-brand-900 text-gold-400 text-xs font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-stone-900 truncate flex items-center gap-1">
                        {conv.isImportant && (
                          <Star size={11} className="fill-amber-400 text-amber-500 shrink-0" />
                        )}
                        {conv.customerName}
                      </span>
                      <span className="text-[10px] text-stone-400 shrink-0">
                        {conv.lastMessageAt.slice(11, 16)}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 truncate mt-0.5">
                      {conv.lastMessagePreview}
                    </p>
                    <div className="flex items-center justify-between gap-1 mt-1.5">
                      <span className="px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[10px] font-semibold">
                        {conv.status}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#25d366] text-white text-[10px] font-bold">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
            {filteredConversations.length === 0 && (
              <div className="p-6 text-center text-xs text-stone-400">
                Nenhuma conversa acessível encontrada.
              </div>
            )}
          </div>
        </div>

        {/* ÁREA CENTRAL: Histórico e Resposta */}
        <div
          className={`lg:col-span-5 xl:col-span-6 bg-white rounded-2xl border border-stone-200 shadow-xs flex flex-col overflow-hidden ${
            mobilePane !== 'chat' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {activeConversation ? (
            <>
              {/* Cabeçalho da Conversa */}
              <div className="px-4 py-3 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2 bg-stone-50/70">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-stone-900">
                    {activeConversation.customerName}{' '}
                    <span className="font-mono text-[11px] font-normal text-stone-500">
                      ({activeConversation.maskedPhone})
                    </span>
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Equipe: <strong>{activeConversation.teamName}</strong> • Responsável:{' '}
                    <strong>{activeConversation.assignedUserName || 'Na fila'}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      mut.mutate(() =>
                        ConversationService.updateConversation(
                          activeConversation.id,
                          { isImportant: !activeConversation.isImportant },
                          actorName,
                          'Marcação de conversa importante'
                        )
                      )
                    }
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      activeConversation.isImportant
                        ? 'border-amber-300 bg-amber-50 text-amber-700'
                        : 'border-stone-200 bg-white text-stone-500'
                    }`}
                    title="Marcar como importante"
                  >
                    <Star size={13} />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      mut.mutate(() =>
                        ConversationService.updateConversation(
                          activeConversation.id,
                          { unreadCount: activeConversation.unreadCount > 0 ? 0 : 1 },
                          actorName,
                          'Marcar como não lida'
                        )
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 font-medium cursor-pointer"
                  >
                    {activeConversation.unreadCount > 0 ? 'Marcar lida' : 'Não lida'}
                  </button>

                  {canClose && activeConversation.status !== 'Encerrada' ? (
                    <button
                      type="button"
                      onClick={() =>
                        mut.mutate(
                          () =>
                            ConversationService.changeStatus(
                              activeConversation.id,
                              'Encerrada',
                              actorName
                            ),
                          {
                            onSuccess: () => showToast('Conversa encerrada.', 'info'),
                          }
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-800 text-white font-semibold cursor-pointer"
                    >
                      <CheckCircle2 size={12} /> Encerrar
                    </button>
                  ) : (
                    canClose && (
                      <button
                        type="button"
                        onClick={() =>
                          mut.mutate(
                            () =>
                              ConversationService.changeStatus(
                                activeConversation.id,
                                'Em atendimento',
                                actorName
                              ),
                            {
                              onSuccess: () => showToast('Conversa reaberta.', 'info'),
                            }
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold cursor-pointer"
                      >
                        Reabrir
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Balões de Mensagens */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#f3efe7]">
                {activeConversation.messages.map((msg) => {
                  const isAgent = msg.senderType === 'agent';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                          isAgent
                            ? 'bg-emerald-900 text-white rounded-br-none'
                            : 'bg-white text-stone-800 rounded-bl-none border border-stone-200'
                        }`}
                      >
                        <p className="text-[10px] font-bold opacity-75 mb-0.5">
                          {msg.senderName}
                        </p>
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                        {msg.attachmentLabel && (
                          <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/10 text-[10px]">
                            <Paperclip size={11} /> {msg.attachmentLabel}
                          </div>
                        )}
                        <div className="mt-1 flex items-center justify-end gap-2 text-[10px] opacity-70">
                          <span>{msg.timestamp.replace('T', ' ').slice(0, 16)}</span>
                          <span>• {msg.deliveryStatus}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Barra de Mensagens Rápidas */}
              {showQuickPicker && (
                <div className="p-3 border-t border-stone-200 bg-stone-50 max-h-44 overflow-y-auto space-y-1.5 text-xs">
                  <p className="font-bold text-stone-700">
                    Inserir Mensagem Rápida (clique para preencher)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {quickMessages
                      .filter((q) => q.active)
                      .map((qm) => (
                        <button
                          key={qm.id}
                          type="button"
                          onClick={() => {
                            const filled = MessageTemplateService.interpolatePreview(
                              qm.content,
                              { nome_cliente: activeConversation.customerName }
                            );
                            setComposerText(filled);
                            setShowQuickPicker(false);
                          }}
                          className="text-left p-2 rounded-lg border border-stone-200 bg-white hover:bg-brand-50 cursor-pointer"
                        >
                          <p className="font-bold text-brand-900">
                            {qm.title} ({qm.shortcut})
                          </p>
                          <p className="text-[11px] text-stone-500 truncate">{qm.content}</p>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Compositor */}
              <form
                onSubmit={handleSendReply}
                className="p-3 border-t border-stone-200 bg-white flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => setShowQuickPicker((v) => !v)}
                  className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer shrink-0"
                >
                  Rápidas
                </button>
                <input
                  type="text"
                  disabled={!canReply}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  placeholder={
                    canReply
                      ? 'Digite uma resposta demonstrativa...'
                      : 'Sem permissão para responder mensagens'
                  }
                  className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-xs disabled:bg-stone-100"
                />
                <button
                  type="submit"
                  disabled={!canReply || !composerText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:bg-stone-300 text-white text-xs font-semibold cursor-pointer"
                >
                  <Send size={13} /> Enviar (Demo)
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-stone-400 p-8">
              Selecione uma conversa na lista à esquerda para visualizar o atendimento.
            </div>
          )}
        </div>

        {/* PAINEL DIREITO: Informações do Cliente, Pedidos, Etiquetas & Transferência */}
        <div
          className={`lg:col-span-3 bg-white rounded-2xl border border-stone-200 shadow-xs p-4 space-y-4 overflow-y-auto ${
            mobilePane !== 'details' ? 'hidden lg:block' : 'block'
          }`}
        >
          {activeConversation ? (
            <>
              <div className="space-y-2 border-b border-stone-100 pb-3 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-stone-900">Ficha do Cliente</h4>
                  {linkedCustomer && (
                    <Link
                      to="/admin/clientes"
                      className="text-[11px] font-bold text-brand-900 hover:underline inline-flex items-center gap-1"
                    >
                      Cadastro <ExternalLink size={11} />
                    </Link>
                  )}
                </div>
                <p className="font-bold text-stone-900">{activeConversation.customerName}</p>
                <p className="text-stone-600 flex items-center gap-1.5">
                  <Phone size={12} /> {activeConversation.maskedPhone}
                </p>
                {activeConversation.customerEmail && (
                  <p className="text-stone-600 flex items-center gap-1.5 truncate">
                    <Mail size={12} /> {activeConversation.customerEmail}
                  </p>
                )}
                {linkedCustomer && (
                  <p className="text-[11px] text-stone-500">
                    Status: <strong>{linkedCustomer.status}</strong> •{' '}
                    {linkedCustomer.ordersCount} compra(s) (R${' '}
                    {linkedCustomer.totalSpent.toFixed(2)})
                  </p>
                )}
              </div>

              {/* Status & Transferência Rápida */}
              <div className="space-y-2 border-b border-stone-100 pb-3 text-xs">
                <p className="font-bold text-stone-800 flex items-center gap-1.5">
                  <UserCheck size={13} className="text-brand-800" />
                  Gestão e Transferência
                </p>
                <select
                  value={activeConversation.status}
                  onChange={(e) =>
                    mut.mutate(() =>
                      ConversationService.changeStatus(
                        activeConversation.id,
                        e.target.value as ConversationStatus,
                        actorName
                      )
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white"
                >
                  {CONVERSATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      Estado: {s}
                    </option>
                  ))}
                </select>

                <select
                  disabled={!canAssign}
                  value={activeConversation.teamId}
                  onChange={(e) =>
                    mut.mutate(() =>
                      ConversationService.assignAndTransfer(
                        activeConversation.id,
                        {
                          teamId: e.target.value,
                          userId: activeConversation.assignedUserId,
                        },
                        actorName
                      )
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white disabled:opacity-50"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      Equipe: {t.name}
                    </option>
                  ))}
                </select>

                <select
                  disabled={!canAssign}
                  value={activeConversation.assignedUserId ?? ''}
                  onChange={(e) =>
                    mut.mutate(() =>
                      ConversationService.assignAndTransfer(
                        activeConversation.id,
                        {
                          teamId: activeConversation.teamId,
                          userId: e.target.value || undefined,
                        },
                        actorName
                      )
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white disabled:opacity-50"
                >
                  <option value="">Sem responsável (Fila)</option>
                  {staffUsers
                    .filter((u) => u.status === 'active')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        Resp.: {u.displayName}
                      </option>
                    ))}
                </select>
              </div>

              {/* Pedidos Relacionados */}
              <div className="space-y-2 border-b border-stone-100 pb-3 text-xs">
                <p className="font-bold text-stone-800 flex items-center gap-1.5">
                  <ShoppingBag size={13} className="text-brand-800" />
                  Pedidos Relacionados ({relatedOrders.length})
                </p>
                {relatedOrders.length === 0 ? (
                  <p className="text-[11px] text-stone-400">Nenhum pedido vinculado.</p>
                ) : (
                  <div className="space-y-1.5">
                    {relatedOrders.slice(0, 3).map((ord) => (
                      <Link
                        key={ord.id}
                        to="/admin/pedidos"
                        className="block p-2 rounded-lg bg-stone-50 border border-stone-200 hover:bg-stone-100"
                      >
                        <p className="font-bold text-brand-900">#{ord.orderNumber}</p>
                        <p className="text-[11px] text-stone-600">
                          {ord.orderStatus} • R$ {ord.total.toFixed(2)}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Etiquetas */}
              <div className="space-y-2 border-b border-stone-100 pb-3 text-xs">
                <p className="font-bold text-stone-800 flex items-center gap-1.5">
                  <Tag size={13} className="text-brand-800" />
                  Etiquetas
                </p>
                <div className="flex flex-wrap gap-1">
                  {activeConversation.tags.map((tg) => (
                    <span
                      key={tg}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-900/10 text-brand-900 text-[10px] font-bold"
                    >
                      {tg}
                      <button
                        type="button"
                        onClick={() =>
                          mut.mutate(() =>
                            ConversationService.updateConversation(
                              activeConversation.id,
                              { tags: activeConversation.tags.filter((x) => x !== tg) },
                              actorName,
                              'Remoção de etiqueta'
                            )
                          )
                        }
                        className="hover:text-rose-600 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Nova tag..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    className="flex-1 px-2 py-1 rounded-lg border border-stone-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = tagInput.trim();
                      if (!clean) return;
                      mut.mutate(() =>
                        ConversationService.updateConversation(
                          activeConversation.id,
                          { tags: Array.from(new Set([...activeConversation.tags, clean])) },
                          actorName,
                          'Adição de etiqueta'
                        )
                      );
                      setTagInput('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-stone-900 text-white font-semibold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Observações Internas */}
              <div className="space-y-2 text-xs">
                <p className="font-bold text-stone-800 flex items-center gap-1.5">
                  <StickyNote size={13} className="text-brand-800" />
                  Observações Internas
                </p>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Anotar observação interna..."
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="flex-1 px-2 py-1 rounded-lg border border-stone-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!noteInput.trim()) return;
                      mut.mutate(() =>
                        ConversationService.addInternalNote(
                          activeConversation.id,
                          noteInput,
                          actorName
                        )
                      );
                      setNoteInput('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-brand-900 text-white font-semibold cursor-pointer"
                  >
                    Salvar
                  </button>
                </div>
                <div className="space-y-1.5">
                  {activeConversation.internalNotes.map((n, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950"
                    >
                      {n}
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-stone-400">Nenhuma conversa selecionada.</p>
          )}
        </div>
      </div>
    </div>
  );
}
