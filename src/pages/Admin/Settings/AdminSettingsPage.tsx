import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Banknote,
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  Coins,
  CreditCard,
  Globe,
  HardDrive,
  LayoutDashboard,
  Layers,
  Mail,
  Package,
  PlugZap,
  Rocket,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import { BackupMaintenanceWizard } from '../../../components/admin/settings/BackupMaintenanceWizard';
import { CatalogOperationsSettings } from '../../../components/admin/settings/CatalogOperationsSettings';
import { CommerceChannelsSettings } from '../../../components/admin/settings/CommerceChannelsSettings';
import { CompanyBusinessSettings } from '../../../components/admin/settings/CompanyBusinessSettings';
import { IntegrationSettings } from '../../../components/admin/settings/IntegrationSettings';
import { LocalizationCurrencyTaxSettings } from '../../../components/admin/settings/LocalizationCurrencyTaxSettings';
import { NotificationsEmailSecuritySettings } from '../../../components/admin/settings/NotificationsEmailSecuritySettings';
import { SettingsDashboard } from '../../../components/admin/settings/SettingsDashboard';
import { StoreSalesOrderSettings } from '../../../components/admin/settings/StoreSalesOrderSettings';
import type { SettingsTabKey } from '../../../types/settings';

type SettingsPageView = SettingsTabKey | 'setup-wizard';

const SETTINGS_MENU_ITEMS: Array<{
  id: SettingsTabKey;
  label: string;
  group: 'Institucional' | 'Operação & Comércio' | 'Comunicação & Segurança' | 'Sistema';
  icon: typeof Settings;
}> = [
  { id: 'overview', label: 'Visão geral', group: 'Institucional', icon: LayoutDashboard },
  { id: 'company', label: 'Dados da empresa', group: 'Institucional', icon: Building2 },
  { id: 'business', label: 'Dados comerciais', group: 'Institucional', icon: Store },
  { id: 'store-operation', label: 'Informações da loja', group: 'Institucional', icon: Store },
  { id: 'sales', label: 'Configurações de vendas', group: 'Operação & Comércio', icon: ShoppingBag },
  { id: 'orders', label: 'Configurações de pedidos', group: 'Operação & Comércio', icon: ClipboardList },
  { id: 'products', label: 'Configurações de produtos', group: 'Operação & Comércio', icon: Package },
  { id: 'inventory', label: 'Configurações de estoque', group: 'Operação & Comércio', icon: Boxes },
  { id: 'payments', label: 'Configurações de pagamentos', group: 'Operação & Comércio', icon: CreditCard },
  { id: 'delivery', label: 'Configurações de entregas', group: 'Operação & Comércio', icon: Truck },
  { id: 'financial', label: 'Configurações financeiras', group: 'Operação & Comércio', icon: Banknote },
  { id: 'customers', label: 'Configurações de clientes', group: 'Operação & Comércio', icon: Users },
  { id: 'notifications', label: 'Configurações de notificações', group: 'Comunicação & Segurança', icon: Bell },
  { id: 'email', label: 'Configurações de e-mail', group: 'Comunicação & Segurança', icon: Mail },
  { id: 'security', label: 'Configurações de segurança', group: 'Comunicação & Segurança', icon: ShieldCheck },
  { id: 'seo', label: 'Configurações de SEO', group: 'Comunicação & Segurança', icon: Search },
  { id: 'localization', label: 'Idioma e localização', group: 'Sistema', icon: Globe },
  { id: 'currency-taxes', label: 'Moedas e impostos', group: 'Sistema', icon: Coins },
  { id: 'integrations', label: 'Integrações', group: 'Sistema', icon: PlugZap },
  { id: 'backup', label: 'Backup e restauração', group: 'Sistema', icon: HardDrive },
  { id: 'maintenance', label: 'Manutenção', group: 'Sistema', icon: Wrench },
  { id: 'system-preferences', label: 'Preferências do sistema', group: 'Sistema', icon: Layers },
];

export function AdminSettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('aba') as SettingsPageView | null;

  const isValidParam = (v: string | null): v is SettingsPageView =>
    v === 'setup-wizard' || SETTINGS_MENU_ITEMS.some((i) => i.id === v);

  const [activeView, setActiveView] = useState<SettingsPageView>(
    isValidParam(initialParam) ? initialParam : 'overview'
  );

  useEffect(() => {
    const param = searchParams.get('aba');
    if (isValidParam(param)) {
      setActiveView(param);
    } else if (!param) {
      setActiveView('overview');
    }
  }, [searchParams]);

  const navigateView = (view: SettingsPageView) => {
    setActiveView(view);
    setSearchParams({ aba: view });
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Central de Configurações */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-900/10 text-brand-900 text-[11px] font-bold uppercase tracking-wider">
              <Settings size={13} /> Central de Configurações Gerais e Administrativas
            </div>
            <h1 className="text-2xl font-serif font-bold text-stone-900">
              Configurações da Plataforma
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 max-w-3xl">
              Administre empresa, comércio, funcionamento da loja, vendas, pedidos, catálogo,
              pagamentos, logística, financeiro, notificações, LGPD, localização, integrações e
              manutenção — preparado para múltiplos segmentos e{' '}
              <strong>Laravel API + MySQL 8.4</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateView('setup-wizard')}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeView === 'setup-wizard'
                  ? 'bg-gold-500 text-brand-950'
                  : 'bg-brand-900 text-white hover:bg-brand-800'
              }`}
            >
              <Rocket size={15} /> Assistente de Configuração Inicial
            </button>
          </div>
        </div>
      </div>

      {/* Layout responsivo com menu lateral de categorias + painel de conteúdo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-stone-200 p-3 shadow-xs lg:sticky lg:top-20 max-h-[75vh] overflow-y-auto">
          <div className="space-y-4">
            {(
              [
                'Institucional',
                'Operação & Comércio',
                'Comunicação & Segurança',
                'Sistema',
              ] as const
            ).map((group) => (
              <div key={group} className="space-y-1">
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                  {group}
                </p>
                {SETTINGS_MENU_ITEMS.filter((i) => i.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateView(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-brand-900 text-white shadow-xs'
                          : 'text-stone-700 hover:bg-stone-100'
                      }`}
                    >
                      <Icon
                        size={14}
                        className={active ? 'text-gold-400 shrink-0' : 'text-stone-400 shrink-0'}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        <section className="lg:col-span-9 min-w-0">
          {activeView === 'overview' && (
            <SettingsDashboard
              onNavigateTab={(tab) => navigateView(tab)}
              onOpenWizard={() => navigateView('setup-wizard')}
            />
          )}

          {(activeView === 'company' || activeView === 'business') && (
            <CompanyBusinessSettings mode={activeView} />
          )}

          {(activeView === 'store-operation' ||
            activeView === 'sales' ||
            activeView === 'orders') && <StoreSalesOrderSettings mode={activeView} />}

          {(activeView === 'products' ||
            activeView === 'inventory' ||
            activeView === 'customers') && <CatalogOperationsSettings mode={activeView} />}

          {(activeView === 'payments' ||
            activeView === 'delivery' ||
            activeView === 'financial') && <CommerceChannelsSettings mode={activeView} />}

          {(activeView === 'notifications' ||
            activeView === 'email' ||
            activeView === 'security') && (
            <NotificationsEmailSecuritySettings mode={activeView} />
          )}

          {(activeView === 'seo' ||
            activeView === 'localization' ||
            activeView === 'currency-taxes') && (
            <LocalizationCurrencyTaxSettings mode={activeView} />
          )}

          {activeView === 'integrations' && <IntegrationSettings />}

          {(activeView === 'backup' ||
            activeView === 'maintenance' ||
            activeView === 'system-preferences') && (
            <BackupMaintenanceWizard
              mode={activeView}
              onNavigateTab={(tab) => navigateView(tab)}
            />
          )}

          {activeView === 'setup-wizard' && (
            <BackupMaintenanceWizard
              mode="wizard"
              onNavigateTab={(tab) => navigateView(tab)}
            />
          )}
        </section>
      </div>
    </div>
  );
}
