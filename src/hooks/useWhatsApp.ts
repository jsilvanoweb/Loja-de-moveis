import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAdminAuthentication } from '../contexts/AuthSecurityContext';
import { AutomationService } from '../services/automationService';
import { ConversationService } from '../services/conversationService';
import { MessageTemplateService } from '../services/messageTemplateService';
import { NotificationService } from '../services/notificationService';
import { WhatsAppService } from '../services/whatsappService';
import { WHATSAPP_UPDATED_EVENT } from '../services/whatsappStorage';

export const WHATSAPP_QUERY_KEYS = {
  root: ['whatsapp'] as const,
  conversations: (userId?: string) => ['whatsapp', 'conversations', userId] as const,
  teams: ['whatsapp', 'teams'] as const,
  quickMessages: ['whatsapp', 'quick-messages'] as const,
  templates: ['whatsapp', 'templates'] as const,
  notifications: ['whatsapp', 'notifications'] as const,
  cartRecovery: ['whatsapp', 'cart-recovery'] as const,
  campaigns: ['whatsapp', 'campaigns'] as const,
  automations: ['whatsapp', 'automations'] as const,
  businessHours: ['whatsapp', 'business-hours'] as const,
  floatingWidget: ['whatsapp', 'floating-widget'] as const,
  postSale: ['whatsapp', 'post-sale'] as const,
  consents: ['whatsapp', 'consents'] as const,
  history: ['whatsapp', 'history'] as const,
  metaApi: ['whatsapp', 'meta-api'] as const,
  metrics: ['whatsapp', 'metrics'] as const,
};

export function useWhatsAppSyncListener() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: WHATSAPP_QUERY_KEYS.root });
    };
    window.addEventListener(WHATSAPP_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(WHATSAPP_UPDATED_EVENT, refresh);
  }, [queryClient]);
}

export function useConversationsQuery() {
  useWhatsAppSyncListener();
  const { currentUser } = useAdminAuthentication();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.conversations(currentUser?.id),
    queryFn: async () => ConversationService.getConversationsForUser(currentUser),
  });
}

export function useWhatsAppTeamsQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.teams,
    queryFn: async () => ConversationService.getTeams(),
  });
}

export function useQuickMessagesQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.quickMessages,
    queryFn: async () => MessageTemplateService.getQuickMessages(),
  });
}

export function useWhatsAppTemplatesQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.templates,
    queryFn: async () => MessageTemplateService.getTemplates(),
  });
}

export function useWhatsAppNotificationsQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.notifications,
    queryFn: async () => NotificationService.getRulesBundle(),
  });
}

export function useCartRecoveryQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.cartRecovery,
    queryFn: async () => AutomationService.getCartRecovery(),
  });
}

export function useWhatsAppCampaignsQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.campaigns,
    queryFn: async () => AutomationService.getCampaigns(),
  });
}

export function useWhatsAppAutomationsQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.automations,
    queryFn: async () => AutomationService.getAutomations(),
  });
}

export function useWhatsAppBusinessHoursQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.businessHours,
    queryFn: async () => AutomationService.getBusinessHours(),
  });
}

export function useFloatingWhatsAppQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.floatingWidget,
    queryFn: async () => WhatsAppService.getFloatingConfig(),
  });
}

export function usePostSaleSurveysQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.postSale,
    queryFn: async () => AutomationService.getPostSaleAndSurveys(),
  });
}

export function useWhatsAppConsentsQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.consents,
    queryFn: async () => WhatsAppService.getConsents(),
  });
}

export function useMessageHistoryQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.history,
    queryFn: async () => NotificationService.getMessageHistory(),
  });
}

export function useMetaOfficialApiQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.metaApi,
    queryFn: async () => WhatsAppService.getMetaApiConfig(),
  });
}

export function useWhatsAppMetricsQuery() {
  useWhatsAppSyncListener();
  return useQuery({
    queryKey: WHATSAPP_QUERY_KEYS.metrics,
    queryFn: async () => WhatsAppService.computeMetrics(),
  });
}

export function useWhatsAppMutationHelper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (fn: () => unknown | Promise<unknown>) => await fn(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WHATSAPP_QUERY_KEYS.root });
    },
  });
}

export function useWhatsAppRuntimeWidget() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener(WHATSAPP_UPDATED_EVENT, bump);
    return () => window.removeEventListener(WHATSAPP_UPDATED_EVENT, bump);
  }, []);
  void tick;
  return {
    floatingWidget: WhatsAppService.getFloatingConfig(),
    isWithinHours: AutomationService.isWithinBusinessHours(),
  };
}
