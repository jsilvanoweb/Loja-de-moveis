import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Flame,
  FolderTree,
  Gift,
  LayoutDashboard,
  Megaphone,
  Settings,
  Tag,
  TicketPercent,
} from 'lucide-react';
import { CampaignCalendar } from '../../../components/admin/promotions/CampaignCalendar';
import { CampaignManagement } from '../../../components/admin/promotions/CampaignManagement';
import { CategoryPromotions } from '../../../components/admin/promotions/CategoryPromotions';
import { CouponDetails } from '../../../components/admin/promotions/CouponDetails';
import { CouponForm } from '../../../components/admin/promotions/CouponForm';
import { CouponsTable } from '../../../components/admin/promotions/CouponsTable';
import { FlashSaleManagement } from '../../../components/admin/promotions/FlashSaleManagement';
import { ProductPromotions } from '../../../components/admin/promotions/ProductPromotions';
import { PromotionReports } from '../../../components/admin/promotions/PromotionReports';
import { PromotionRules } from '../../../components/admin/promotions/PromotionRules';
import { PromotionSimulator } from '../../../components/admin/promotions/PromotionSimulator';
import { PromotionsDashboard } from '../../../components/admin/promotions/PromotionsDashboard';
import { FreightRules } from '../../../components/admin/shipping/FreightRules';
import { useToast } from '../../../contexts/ToastContext';
import {
  useAccumulationSettingsQuery,
  useCampaignsQuery,
  useCategoryPromotionsQuery,
  useCouponUsagesQuery,
  useCouponsQuery,
  useFlashSalesQuery,
  useProductPromotionsQuery,
  useProgressiveRulesQuery,
  usePromotionMetricsQuery,
  usePromotionMutations,
} from '../../../hooks/usePromotions';
import {
  useFreeShippingCampaignsQuery,
  useFreightRulesQuery,
  useShippingMutations,
} from '../../../hooks/useShipping';
import { CouponService } from '../../../services/couponService';
import type { Coupon } from '../../../types/promotion';

type PromoTab =
  | 'overview'
  | 'cupons'
  | 'produtos'
  | 'categorias'
  | 'campanhas'
  | 'relampago'
  | 'frete-gratis'
  | 'historico'
  | 'configuracoes';

const TABS: { id: PromoTab; label: string; icon: typeof TicketPercent }[] = [
  { id: 'overview', label: 'Visão geral', icon: LayoutDashboard },
  { id: 'cupons', label: 'Cupons de desconto', icon: TicketPercent },
  { id: 'produtos', label: 'Promoções de produtos', icon: Tag },
  { id: 'categorias', label: 'Promoções de categorias', icon: FolderTree },
  { id: 'campanhas', label: 'Campanhas promocionais', icon: Megaphone },
  { id: 'relampago', label: 'Ofertas relâmpago', icon: Flame },
  { id: 'frete-gratis', label: 'Frete grátis', icon: Gift },
  { id: 'historico', label: 'Histórico de utilização', icon: BarChart3 },
  { id: 'configuracoes', label: 'Configurações & Simulador', icon: Settings },
];

export function AdminPromotionsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: coupons = [] } = useCouponsQuery();
  const { data: usages = [] } = useCouponUsagesQuery();
  const { data: productPromos = [] } = useProductPromotionsQuery();
  const { data: categoryPromos = [] } = useCategoryPromotionsQuery();
  const { data: campaigns = [] } = useCampaignsQuery();
  const { data: flashSales = [] } = useFlashSalesQuery();
  const { data: progressiveRules = [] } = useProgressiveRulesQuery();
  const { data: accumulation } = useAccumulationSettingsQuery();
  const { data: metrics } = usePromotionMetricsQuery();

  const { data: freightRules = [] } = useFreightRulesQuery();
  const { data: freeCampaigns = [] } = useFreeShippingCampaignsQuery();
  const shippingMutations = useShippingMutations();

  const {
    upsertCoupon,
    duplicateCoupon,
    setCouponStatus,
    deleteOrArchiveCoupon,
    upsertProductPromo,
    upsertCategoryPromo,
    deleteCategoryPromo,
    upsertCampaign,
    upsertFlashSale,
    upsertProgressiveRule,
    updateAccumulationSettings,
  } = usePromotionMutations();

  const [activeTab, setActiveTab] = useState<PromoTab>('overview');
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [creatingCoupon, setCreatingCoupon] = useState(false);
  const [viewingCoupon, setViewingCoupon] = useState<Coupon | null>(null);

  useEffect(() => {
    const aba = searchParams.get('aba') as PromoTab | null;
    if (aba && TABS.some((t) => t.id === aba)) {
      setActiveTab(aba);
      setCreatingCoupon(false);
      setEditingCoupon(null);
      setViewingCoupon(null);
    } else if (!aba) {
      setActiveTab('overview');
    }
  }, [searchParams]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-brand-900 text-white flex items-center justify-center shadow-xs">
          <TicketPercent className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950 tracking-tight">
            Marketing e Promoções
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            Cupons de desconto, campanhas programadas, ofertas relâmpago,
            progressivos e relatórios integrados.
          </p>
        </div>
      </div>

      {/* Navegação por Abas */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-1.5 flex flex-wrap gap-1 shadow-xs">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setCreatingCoupon(false);
                setEditingCoupon(null);
                setViewingCoupon(null);
                setSearchParams(t.id === 'overview' ? {} : { aba: t.id });
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                active
                  ? 'bg-brand-900 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-cream-50 hover:text-brand-950'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && metrics && (
        <PromotionsDashboard metrics={metrics} />
      )}

      {activeTab === 'cupons' && (
        <>
          {creatingCoupon || editingCoupon ? (
            <CouponForm
              initial={editingCoupon}
              onSave={(payload) =>
                upsertCoupon.mutate(payload, {
                  onSuccess: (c) => {
                    showToast(`Cupom ${c.code} salvo!`, 'success');
                    setCreatingCoupon(false);
                    setEditingCoupon(null);
                  },
                  onError: (err) =>
                    showToast(
                      err instanceof Error
                        ? err.message
                        : 'Erro ao salvar cupom',
                      'error'
                    ),
                })
              }
              onCancel={() => {
                setCreatingCoupon(false);
                setEditingCoupon(null);
              }}
            />
          ) : viewingCoupon ? (
            <CouponDetails
              coupon={viewingCoupon}
              usages={CouponService.getUsagesByCoupon(viewingCoupon.id)}
              onBack={() => setViewingCoupon(null)}
            />
          ) : (
            <CouponsTable
              coupons={coupons}
              onCreateNew={() => setCreatingCoupon(true)}
              onEdit={setEditingCoupon}
              onViewDetails={setViewingCoupon}
              onDuplicate={(id) =>
                duplicateCoupon.mutate(id, {
                  onSuccess: (c) =>
                    showToast(`Cupom duplicado: ${c.code}`, 'success'),
                })
              }
              onSetStatus={(id, status) =>
                setCouponStatus.mutate(
                  { id, status },
                  {
                    onSuccess: () =>
                      showToast('Status do cupom atualizado.', 'info'),
                  }
                )
              }
              onDeleteOrArchive={(id) =>
                deleteOrArchiveCoupon.mutate(id, {
                  onSuccess: (res) =>
                    showToast(
                      res.deleted
                        ? 'Cupom excluído.'
                        : 'Cupom já utilizado foi encerrado preservando o histórico.',
                      'info'
                    ),
                })
              }
            />
          )}
        </>
      )}

      {activeTab === 'produtos' && (
        <ProductPromotions
          promotions={productPromos}
          onSave={(input) =>
            upsertProductPromo.mutate(input, {
              onSuccess: () =>
                showToast('Promoção de produto salva!', 'success'),
              onError: (err) =>
                showToast(
                  err instanceof Error ? err.message : 'Erro ao salvar',
                  'error'
                ),
            })
          }
        />
      )}

      {activeTab === 'categorias' && (
        <CategoryPromotions
          promotions={categoryPromos}
          onSave={(input) =>
            upsertCategoryPromo.mutate(input, {
              onSuccess: () =>
                showToast('Promoção de categoria salva!', 'success'),
            })
          }
          onDelete={(id) =>
            deleteCategoryPromo.mutate(id, {
              onSuccess: () =>
                showToast('Promoção de categoria removida.', 'info'),
            })
          }
        />
      )}

      {activeTab === 'campanhas' && (
        <div className="space-y-6">
          <CampaignManagement
            campaigns={campaigns}
            onSave={(input) =>
              upsertCampaign.mutate(input, {
                onSuccess: () => showToast('Campanha salva!', 'success'),
              })
            }
          />
          <CampaignCalendar campaigns={campaigns} />
        </div>
      )}

      {activeTab === 'relampago' && (
        <FlashSaleManagement
          flashSales={flashSales}
          onSave={(input) =>
            upsertFlashSale.mutate(input, {
              onSuccess: () =>
                showToast('Oferta relâmpago atualizada!', 'success'),
              onError: (err) =>
                showToast(
                  err instanceof Error ? err.message : 'Erro de estoque',
                  'error'
                ),
            })
          }
        />
      )}

      {activeTab === 'frete-gratis' && (
        <FreightRules
          rules={freightRules}
          campaigns={freeCampaigns}
          onSaveRule={(r) =>
            shippingMutations.upsertFreightRule.mutate(r, {
              onSuccess: () => showToast('Regra salva!', 'success'),
            })
          }
          onDeleteRule={(id) =>
            shippingMutations.deleteFreightRule.mutate(id, {
              onSuccess: () => showToast('Regra removida.', 'info'),
            })
          }
          onSaveCampaign={(c) =>
            shippingMutations.upsertCampaign.mutate(c, {
              onSuccess: () =>
                showToast(
                  'Campanha de frete grátis sincronizada com a Logística!',
                  'success'
                ),
            })
          }
        />
      )}

      {activeTab === 'historico' && metrics && (
        <PromotionReports usages={usages} metrics={metrics} />
      )}

      {activeTab === 'configuracoes' && accumulation && (
        <div className="space-y-6">
          <PromotionRules
            settings={accumulation}
            progressiveRules={progressiveRules}
            onSaveSettings={(patch) =>
              updateAccumulationSettings.mutate(patch, {
                onSuccess: () =>
                  showToast('Regras de acumulação salvas!', 'success'),
              })
            }
            onSaveProgressiveRule={(rule) =>
              upsertProgressiveRule.mutate(rule, {
                onSuccess: () =>
                  showToast('Desconto progressivo salvo!', 'success'),
              })
            }
          />
          <PromotionSimulator coupons={coupons} />
        </div>
      )}
    </div>
  );
}
