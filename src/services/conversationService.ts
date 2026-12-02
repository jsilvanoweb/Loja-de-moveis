import type { AdminUserRecord } from '../types/security';
import type {
  ConversationPriority,
  ConversationStatus,
  MessageHistoryRecord,
  SupportTeam,
  WhatsAppConversation,
} from '../types/whatsapp';
import { AuditService } from './auditService';
import { AuthorizationService } from './authorizationService';
import { customerRepository } from './customerRepository';
import { UserService } from './userService';
import {
  maskPhonePartial,
  normalizeWhatsAppPhone,
  readWhatsAppBundle,
  writeWhatsAppBundle,
} from './whatsappStorage';

export const ConversationService = {
  getTeams(): SupportTeam[] {
    return readWhatsAppBundle().teams;
  },

  upsertTeam(team: SupportTeam, actorName = 'Ana Paula Silva (Demo)'): SupportTeam[] {
    const bundle = readWhatsAppBundle();
    const exists = bundle.teams.some((t) => t.id === team.id);
    const nextTeams = exists
      ? bundle.teams.map((t) => (t.id === team.id ? team : t))
      : [...bundle.teams, team];

    writeWhatsAppBundle({ ...bundle, teams: nextTeams });
    AuditService.logActivity({
      userId: 'usr-whatsapp-actor',
      userName: actorName,
      activityType: exists ? 'Edição de Equipe WhatsApp' : 'Criação de Equipe WhatsApp',
      module: 'whatsapp',
      description: `Equipe "${team.name}" (${team.departmentName}) salva.`,
      targetRecordId: team.id,
      outcome: 'Sucesso',
    });
    return nextTeams;
  },

  canUserAccessConversation(
    conv: WhatsAppConversation,
    user: AdminUserRecord | null,
    teams: SupportTeam[]
  ): boolean {
    if (!user || user.status !== 'active') return false;
    if (!AuthorizationService.hasPermission(user, 'whatsapp.view_conversations')) {
      return false;
    }
    if (
      user.roleId === 'role-owner' ||
      AuthorizationService.hasPermission(user, 'whatsapp.assign')
    ) {
      return true;
    }
    if (!conv.isRestrictedTeamOnly) return true;
    const team = teams.find((t) => t.id === conv.teamId);
    return Boolean(
      conv.assignedUserId === user.id ||
        team?.memberUserIds.includes(user.id) ||
        team?.leaderUserId === user.id
    );
  },

  getConversationsForUser(user: AdminUserRecord | null): WhatsAppConversation[] {
    const bundle = readWhatsAppBundle();
    return bundle.conversations
      .filter((c) => this.canUserAccessConversation(c, user, bundle.teams))
      .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  },

  startConversation(
    input: {
      phone: string;
      customerName?: string;
      initialMessage: string;
      teamId?: string;
      priority?: ConversationPriority;
    },
    actorUser: AdminUserRecord | null
  ): WhatsAppConversation {
    const normalized = normalizeWhatsAppPhone(input.phone);
    if (normalized.length < 10) {
      throw new Error('Informe um número de telefone válido com DDD.');
    }
    const bundle = readWhatsAppBundle();
    // Evita criar cliente duplicado buscando por telefone normalizado no cadastro existente
    const existingCustomer = customerRepository.getAll().find((c) => {
      const cw = normalizeWhatsAppPhone(c.whatsapp || c.phone || '');
      return cw === normalized;
    });

    const team =
      bundle.teams.find((t) => t.id === (input.teamId || 'team-general')) ??
      bundle.teams[0];
    const now = new Date().toISOString().slice(0, 19);
    const body = input.initialMessage.trim() || 'Início de atendimento demonstrativo.';

    const existingConv = bundle.conversations.find(
      (c) => c.normalizedPhone === normalized && c.status !== 'Encerrada'
    );
    if (existingConv) {
      return this.sendDemoReply(existingConv.id, body, actorUser);
    }

    const newConv: WhatsAppConversation = {
      id: `conv-${Date.now()}`,
      customerId: existingCustomer?.id,
      customerName:
        existingCustomer?.name || input.customerName?.trim() || 'Contato WhatsApp (Demo)',
      normalizedPhone: normalized,
      maskedPhone: maskPhonePartial(normalized),
      customerEmail: existingCustomer?.email,
      status: 'Em atendimento',
      priority: input.priority ?? 'Normal',
      teamId: team?.id ?? 'team-general',
      teamName: team?.name ?? 'Atendimento Geral',
      departmentName: team?.departmentName ?? 'Atendimento',
      assignedUserId: actorUser?.id,
      assignedUserName: actorUser?.fullName,
      unreadCount: 0,
      isImportant: false,
      isRestrictedTeamOnly: Boolean(team?.restrictedAccess),
      tags: ['Iniciada no Painel'],
      internalNotes: [],
      relatedOrderIds: [],
      lastMessagePreview: body,
      lastMessageAt: now,
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderType: 'agent',
          senderName: actorUser?.fullName ?? 'Operador Demo',
          body,
          timestamp: now,
          deliveryStatus: 'Rascunho',
          isDemoRecord: true,
        },
      ],
      createdAt: now,
      isDemoRecord: true,
    };

    writeWhatsAppBundle({
      ...bundle,
      conversations: [newConv, ...bundle.conversations],
    });
    return newConv;
  },

  sendDemoReply(
    conversationId: string,
    body: string,
    actorUser: AdminUserRecord | null,
    templateName?: string
  ): WhatsAppConversation {
    const clean = body.trim();
    if (!clean) throw new Error('Digite uma mensagem antes de registrar.');
    const bundle = readWhatsAppBundle();
    const now = new Date().toISOString().slice(0, 19);
    const actorName = actorUser?.fullName ?? 'Atendente Demo';

    let updatedConv: WhatsAppConversation | null = null;
    const nextConversations = bundle.conversations.map((conv) => {
      if (conv.id !== conversationId) return conv;
      const msg = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        senderType: 'agent' as const,
        senderName: actorName,
        body: clean,
        timestamp: now,
        deliveryStatus: 'Enviado (Demo)' as const,
        isDemoRecord: true as const,
      };
      updatedConv = {
        ...conv,
        status: conv.status === 'Encerrada' ? 'Em atendimento' : conv.status,
        unreadCount: 0,
        assignedUserId: conv.assignedUserId ?? actorUser?.id,
        assignedUserName: conv.assignedUserName ?? actorName,
        lastMessagePreview: clean,
        lastMessageAt: now,
        messages: [...conv.messages, msg],
      };
      return updatedConv;
    });

    if (!updatedConv) throw new Error('Conversa não encontrada.');
    const target = updatedConv as WhatsAppConversation;

    const historyEntry: MessageHistoryRecord = {
      id: `hist-${Date.now()}`,
      customerName: target.customerName,
      maskedPhone: target.maskedPhone,
      messagePreview: clean.slice(0, 120),
      messageType: 'Atendimento',
      templateName,
      timestamp: now,
      status: 'Enviado (Demo)',
      responsibleName: actorName,
      isDemoRecord: true,
    };

    writeWhatsAppBundle({
      ...bundle,
      conversations: nextConversations,
      messageHistory: [historyEntry, ...bundle.messageHistory].slice(0, 200),
    });

    AuditService.logActivity({
      userId: actorUser?.id ?? 'usr-whatsapp-actor',
      userName: actorName,
      activityType: 'Resposta de Atendimento (Demo)',
      module: 'whatsapp',
      description: `Mensagem demonstrativa registrada na conversa com ${target.customerName}.`,
      targetRecordId: target.id,
      outcome: 'Sucesso',
    });

    return target;
  },

  updateConversation(
    conversationId: string,
    patch: Partial<
      Pick<
        WhatsAppConversation,
        | 'status'
        | 'priority'
        | 'teamId'
        | 'teamName'
        | 'departmentName'
        | 'assignedUserId'
        | 'assignedUserName'
        | 'unreadCount'
        | 'isImportant'
        | 'isRestrictedTeamOnly'
        | 'tags'
        | 'internalNotes'
      >
    >,
    actorName = 'Operador Demo',
    actionLabel = 'Atualização de conversa'
  ): WhatsAppConversation {
    const bundle = readWhatsAppBundle();
    let updated: WhatsAppConversation | null = null;
    const nextConversations = bundle.conversations.map((c) => {
      if (c.id !== conversationId) return c;
      updated = { ...c, ...patch };
      return updated;
    });
    if (!updated) throw new Error('Conversa não encontrada.');
    writeWhatsAppBundle({ ...bundle, conversations: nextConversations });
    AuditService.logActivity({
      userId: 'usr-whatsapp-actor',
      userName: actorName,
      activityType: actionLabel,
      module: 'whatsapp',
      description: `${actionLabel} — ${(updated as WhatsAppConversation).customerName}.`,
      targetRecordId: conversationId,
      outcome: 'Sucesso',
    });
    return updated;
  },

  assignAndTransfer(
    conversationId: string,
    params: { teamId: string; userId?: string; priority?: ConversationPriority },
    actorName = 'Operador Demo'
  ): WhatsAppConversation {
    const bundle = readWhatsAppBundle();
    const team = bundle.teams.find((t) => t.id === params.teamId);
    const agent = params.userId
      ? UserService.getUsers().find((u) => u.id === params.userId)
      : undefined;

    return this.updateConversation(
      conversationId,
      {
        teamId: team?.id ?? params.teamId,
        teamName: team?.name ?? 'Atendimento Geral',
        departmentName: team?.departmentName ?? 'Atendimento',
        isRestrictedTeamOnly: Boolean(team?.restrictedAccess),
        assignedUserId: agent?.id,
        assignedUserName: agent?.fullName,
        priority: params.priority,
        status: agent ? 'Em atendimento' : 'Aguardando atendimento',
      },
      actorName,
      'Atribuição / Transferência de Atendimento'
    );
  },

  changeStatus(
    conversationId: string,
    status: ConversationStatus,
    actorName = 'Operador Demo'
  ): WhatsAppConversation {
    return this.updateConversation(
      conversationId,
      { status },
      actorName,
      `Conversa marcada como "${status}"`
    );
  },

  addInternalNote(
    conversationId: string,
    note: string,
    actorName = 'Operador Demo'
  ): WhatsAppConversation {
    const clean = note.trim();
    if (!clean) throw new Error('Digite uma observação interna.');
    const bundle = readWhatsAppBundle();
    const target = bundle.conversations.find((c) => c.id === conversationId);
    if (!target) throw new Error('Conversa não encontrada.');
    return this.updateConversation(
      conversationId,
      {
        internalNotes: [`[${actorName}] ${clean}`, ...target.internalNotes],
      },
      actorName,
      'Adição de Observação Interna'
    );
  },
};
