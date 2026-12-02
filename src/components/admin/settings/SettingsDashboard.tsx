import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  PlugZap,
  Rocket,
  ShieldCheck,
  Store,
  Wrench,
} from 'lucide-react';
import {
  useMaintenanceQuery,
  usePlatformSettingsQuery,
  useSettingsOverviewQuery,
} from '../../../hooks/useSettings';
import type { SettingsTabKey } from '../../../types/settings';

interface SettingsDashboardProps {
  onNavigateTab: (tab: SettingsTabKey) => void;
  onOpenWizard: () => void;
}

export function SettingsDashboard({
  onNavigateTab,
  onOpenWizard,
}: SettingsDashboardProps) {
  const { data: settings } = usePlatformSettingsQuery();
  const { data: overview } = useSettingsOverviewQuery();
  const { data: maintenance } = useMaintenanceQuery();

  if (!settings || !overview || !maintenance) return null;

  const storeStatusBadge =
    settings.storeOperation.operationalStatus === 'open'
      ? {
          label: 'Loja Aberta',
          cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        }
      : settings.storeOperation.operationalStatus === 'temp_closed'
        ? {
            label: 'Temporariamente Fechada',
            cls: 'bg-amber-100 text-amber-800 border-amber-200',
          }
        : {
            label: 'Em Manutenção (Vitrine)',
            cls: 'bg-rose-100 text-rose-800 border-rose-200',
          };

  const quickCards: Array<{
    title: string;
    subtitle: string;
    tab: SettingsTabKey;
    status: string;
  }> = [
    {
      title: 'Dados da Empresa',
      subtitle: settings.company.legalName,
      tab: 'company',
      status:
        settings.company.cnpj === '00.000.000/0001-00'
          ? 'CNPJ demonstrativo'
          : settings.company.cnpj,
    },
    {
      title: 'Dados Comerciais',
      subtitle: `${settings.business.storeName} • ${settings.business.businessSegment}`,
      tab: 'business',
      status: settings.business.servicePhone,
    },
    {
      title: 'Funcionamento da Loja',
      subtitle: storeStatusBadge.label,
      tab: 'store-operation',
      status: settings.storeOperation.allowPurchases ? 'Compras ativas' : 'Compras pausadas',
    },
    {
      title: 'Vendas e Pedidos',
      subtitle: `Prefixo #${settings.orders.numberPrefix} • Próximo ${settings.orders.nextSequentialNumber}`,
      tab: 'orders',
      status: `Prazo pgto: ${settings.orders.paymentDeadlineHours}h`,
    },
    {
      title: 'Pagamentos & Entregas',
      subtitle: 'Reutiliza módulos das Etapas 10 e 11',
      tab: 'payments',
      status: 'Sem credenciais privadas locais',
    },
    {
      title: 'Idioma, Moeda & Tributos',
      subtitle: `${settings.localization.defaultLanguage} • ${settings.localization.timezone}`,
      tab: 'localization',
      status: `${settings.currencyAndTax.currencySymbol} (${settings.currencyAndTax.currencyCode})`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Indicadores Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">
              Conclusão da Configuração Inicial
            </span>
            <Rocket size={16} className="text-brand-800" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900">
            {overview.completionPercent}%
          </p>
          <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
            <div
              className="h-full bg-brand-800 rounded-full transition-all"
              style={{ width: `${overview.completionPercent}%` }}
            />
          </div>
          <button
            type="button"
            onClick={onOpenWizard}
            className="inline-flex items-center gap-1 text-xs font-bold text-brand-900 hover:text-brand-700 cursor-pointer pt-1"
          >
            Abrir Assistente Inicial <ArrowRight size={13} />
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">
              Status da Loja e Ambiente
            </span>
            <Store size={16} className="text-brand-800" />
          </div>
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${storeStatusBadge.cls}`}
          >
            {storeStatusBadge.label}
          </span>
          <p className="text-[11px] text-stone-500">
            {maintenance.environmentStatusLabel}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">
              Integrações Externas
            </span>
            <PlugZap size={16} className="text-brand-800" />
          </div>
          <div className="flex items-baseline gap-3">
            <p className="text-2xl font-extrabold text-stone-900">
              {overview.configuredIntegrationsCount}
            </p>
            <span className="text-xs text-stone-500">
              preparadas / {overview.unconfiguredIntegrationsCount} não conectadas
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('integrations')}
            className="inline-flex items-center gap-1 text-xs font-bold text-brand-900 hover:text-brand-700 cursor-pointer"
          >
            Gerenciar Integrações <ArrowRight size={13} />
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">
              Última Atualização & Publicação
            </span>
            <Clock size={16} className="text-brand-800" />
          </div>
          <p className="text-xs font-bold text-stone-900">
            Atualizado: {settings.systemPreferences.lastUpdatedAt.replace('T', ' ').slice(0, 16)}
          </p>
          <p className="text-[11px] text-stone-500">
            Por: {settings.systemPreferences.lastUpdatedBy}
          </p>
          <p className="text-[11px] text-stone-500">
            Publicado: {settings.systemPreferences.lastPublishedAt.replace('T', ' ').slice(0, 16)}
          </p>
        </div>
      </div>

      {/* Resumo Empresa + Pendências */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Building2 size={16} className="text-brand-800" />
              Identificação Cadastrada
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('company')}
              className="text-xs font-semibold text-brand-900 hover:underline cursor-pointer"
            >
              Editar
            </button>
          </div>
          <dl className="space-y-2 text-xs">
            <div>
              <dt className="text-stone-400">Nome Comercial / Loja</dt>
              <dd className="font-bold text-stone-900">{settings.business.storeName}</dd>
            </div>
            <div>
              <dt className="text-stone-400">Razão Social</dt>
              <dd className="font-medium text-stone-800">{settings.company.legalName}</dd>
            </div>
            <div>
              <dt className="text-stone-400">Segmento</dt>
              <dd className="font-medium text-stone-800">{settings.business.businessSegment}</dd>
            </div>
            <div>
              <dt className="text-stone-400">Localização</dt>
              <dd className="font-medium text-stone-800">
                {settings.company.city} / {settings.company.state} — {settings.company.country}
              </dd>
            </div>
            <div>
              <dt className="text-stone-400">Versão da Plataforma</dt>
              <dd className="font-mono text-[11px] text-stone-700">{maintenance.appVersion}</dd>
            </div>
          </dl>
        </div>

        <div className="xl:col-span-2 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-600" />
              Pendências e Avisos Importantes ({overview.pendingItems.length})
            </h3>
          </div>

          {overview.pendingItems.length === 0 ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 size={16} />
              Todas as etapas essenciais do painel demonstrativo estão configuradas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {overview.pendingItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateTab(item.targetTab)}
                  className="text-left p-3.5 rounded-xl border border-stone-200 hover:border-brand-800/40 hover:bg-stone-50 transition-all cursor-pointer flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-stone-900">{item.title}</p>
                    <p className="text-[11px] text-stone-500">{item.reason}</p>
                  </div>
                  <ArrowRight size={14} className="text-brand-800 shrink-0 mt-0.5" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Acesso Rápido por Categoria */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900">
            Atalhos Diretos por Área de Configuração
          </h3>
          <div className="flex items-center gap-3 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1">
              <Globe size={13} /> Multi-segmento
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={13} /> RBAC + Auditoria
            </span>
            <span className="inline-flex items-center gap-1">
              <Wrench size={13} /> Pronto para Laravel API
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickCards.map((card) => (
            <button
              key={card.tab}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="text-left p-4 rounded-xl border border-stone-200 hover:border-brand-900/40 hover:bg-brand-50/20 transition-all cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-900">{card.title}</span>
                <ArrowRight size={14} className="text-brand-800" />
              </div>
              <p className="text-xs text-stone-600 truncate">{card.subtitle}</p>
              <span className="inline-block text-[11px] font-semibold text-brand-900 bg-brand-900/10 px-2 py-0.5 rounded-md">
                {card.status}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
