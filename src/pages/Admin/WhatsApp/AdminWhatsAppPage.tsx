import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bot,
  FileText,
  History,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  Settings,
  ShoppingCart,
  Users,
  UsersRound,
} from 'lucide-react';
import { BusinessHoursPostSaleConfig } from '../../../components/admin/whatsapp/BusinessHoursPostSaleConfig';
import { ConversationCenter } from '../../../components/admin/whatsapp/ConversationCenter';
import { MessageHistoryAndReports } from '../../../components/admin/whatsapp/MessageHistoryAndReports';
import { NotificationsSuite } from '../../../components/admin/whatsapp/NotificationsSuite';
import { QuickMessagesAndTemplates } from '../../../components/admin/whatsapp/QuickMessagesAndTemplates';
import { RecoveryCampaignsAutomations } from '../../../components/admin/whatsapp/RecoveryCampaignsAutomations';
import { TeamManagement } from '../../../components/admin/whatsapp/TeamManagement';
import { WhatsAppDashboard } from '../../../components/admin/whatsapp/WhatsAppDashboard';
import type { WhatsAppSectionTab } from '../../../types/whatsapp';

const WHATSAPP_TABS: Array<{
  id: WhatsAppSectionTab;
  label: string;
  icon: typeof MessageCircle;
}> = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'conversations', label: 'Central de conversas', icon: MessagesSquare },
  { id: 'attendance', label: 'Atendimento', icon: ListChecks },
  { id: 'customers', label: 'Clientes', icon: Users },
  { id: 'quick-messages', label: 'Mensagens rápidas', icon: MessageSquare },
  { id: 'templates', label: 'Modelos de mensagens', icon: FileText },
  { id: 'order-notifications', label: 'Notificações de pedidos', icon: Bell },
  { id: 'cart-recovery', label: 'Recuperação de carrinhos', icon: ShoppingCart },
  { id: 'campaigns', label: 'Campanhas', icon: Megaphone },
  { id: 'automations', label: 'Automações', icon: Bot },
  { id: 'queues', label: 'Filas de atendimento', icon: ListChecks },
  { id: 'teams', label: 'Equipe', icon: UsersRound },
  { id: 'settings', label: 'Configurações', icon: Settings },
  { id: 'history', label: 'Histórico de mensagens', icon: History },
  { id: 'reports', label: 'Relatórios', icon: BarChart3 },
];

export function AdminWhatsAppPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('aba') as WhatsAppSectionTab | null;

  const [activeTab, setActiveTab] = useState<WhatsAppSectionTab>(
    WHATSAPP_TABS.some((t) => t.id === initialParam) && initialParam
      ? initialParam
      : 'overview'
  );

  useEffect(() => {
    const param = searchParams.get('aba') as WhatsAppSectionTab | null;
    if (param && WHATSAPP_TABS.some((t) => t.id === param)) {
      setActiveTab(param);
    } else if (!param) {
      setActiveTab('overview');
    }
  }, [searchParams]);

  const handleSelectTab = (tab: WhatsAppSectionTab) => {
    setActiveTab(tab);
    setSearchParams({ aba: tab });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#25d366]/15 text-emerald-900 text-[11px] font-bold uppercase tracking-wider">
            <MessageCircle size={13} /> WhatsApp Business Platform & Atendimento
          </div>
          <h1 className="text-2xl font-serif font-bold text-stone-900">
            WhatsApp, Atendimento ao Cliente e Automações
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 max-w-3xl">
            Organize conversas, equipes, filas, mensagens rápidas, notificações de pedidos/pagamentos/entregas,
            recuperação de carrinhos, campanhas LGPD e automações visuais — preparado para a{' '}
            <strong>API Oficial Meta + Laravel Queue + MySQL 8.4</strong>.
          </p>
        </div>

        {/* Submenus horizontais (15 abas) */}
        <div className="mt-5 pt-4 border-t border-stone-100 flex items-center gap-1.5 overflow-x-auto pb-1">
          {WHATSAPP_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-brand-900 text-white shadow-xs'
                    : 'bg-stone-100/80 text-stone-700 hover:bg-stone-200/80'
                }`}
              >
                <Icon size={14} className={active ? 'text-gold-400' : 'text-stone-500'} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'overview' && <WhatsAppDashboard onNavigateTab={handleSelectTab} />}
      {activeTab === 'conversations' && <ConversationCenter mode="conversations" />}
      {(activeTab === 'attendance' || activeTab === 'queues') && (
        <ConversationCenter mode="attendance" />
      )}
      {activeTab === 'customers' && <ConversationCenter mode="customers" />}
      {(activeTab === 'quick-messages' || activeTab === 'templates') && (
        <QuickMessagesAndTemplates mode={activeTab} />
      )}
      {activeTab === 'order-notifications' && <NotificationsSuite />}
      {(activeTab === 'cart-recovery' ||
        activeTab === 'campaigns' ||
        activeTab === 'automations') && <RecoveryCampaignsAutomations mode={activeTab} />}
      {activeTab === 'teams' && <TeamManagement />}
      {activeTab === 'settings' && <BusinessHoursPostSaleConfig />}
      {(activeTab === 'history' || activeTab === 'reports') && (
        <MessageHistoryAndReports mode={activeTab} />
      )}
    </div>
  );
}
