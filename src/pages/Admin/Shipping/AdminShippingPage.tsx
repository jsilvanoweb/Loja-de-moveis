import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  Calculator,
  Calendar,
  LayoutDashboard,
  MapPin,
  PlugZap,
  Sliders,
  Truck,
  Wrench,
} from 'lucide-react';
import { AssemblyServices } from '../../../components/admin/shipping/AssemblyServices';
import { CarrierManagement } from '../../../components/admin/shipping/CarrierManagement';
import { DeliveryCalendar } from '../../../components/admin/shipping/DeliveryCalendar';
import { DeliveryConfirmation } from '../../../components/admin/shipping/DeliveryConfirmation';
import { DeliveryRegions } from '../../../components/admin/shipping/DeliveryRegions';
import { DriverManagement } from '../../../components/admin/shipping/DriverManagement';
import { FreightRules } from '../../../components/admin/shipping/FreightRules';
import { FreightSimulator } from '../../../components/admin/shipping/FreightSimulator';
import { ShippingDashboard } from '../../../components/admin/shipping/ShippingDashboard';
import { ShippingDetails } from '../../../components/admin/shipping/ShippingDetails';
import { ShippingDocumentsModal } from '../../../components/admin/shipping/ShippingDocumentsModal';
import { ShippingMethods } from '../../../components/admin/shipping/ShippingMethods';
import { ShippingSettings } from '../../../components/admin/shipping/ShippingSettings';
import { ShippingTable } from '../../../components/admin/shipping/ShippingTable';
import { ShippingWhatsAppModal } from '../../../components/admin/shipping/ShippingWhatsAppModal';
import { VehicleManagement } from '../../../components/admin/shipping/VehicleManagement';
import { useToast } from '../../../contexts/ToastContext';
import { useAdminOrdersQuery } from '../../../hooks/useAdminOrders';
import {
  useAssemblyServicesQuery,
  useCarriersQuery,
  useDeliveryRegionsQuery,
  useDriversQuery,
  useFreeShippingCampaignsQuery,
  useFreightRulesQuery,
  useLogisticsIntegrationsQuery,
  useShipmentsQuery,
  useShippingMethodsQuery,
  useShippingMetricsQuery,
  useShippingMutations,
  useShippingSettingsQuery,
  useVehiclesQuery,
} from '../../../hooks/useShipping';
import type { Shipment } from '../../../types/shipping';

type ShippingTab =
  | 'overview'
  | 'methods'
  | 'carriers_fleet'
  | 'regions'
  | 'rules'
  | 'simulator'
  | 'calendar'
  | 'assembly'
  | 'integrations';

const TABS: { id: ShippingTab; label: string; icon: typeof Truck }[] = [
  { id: 'overview', label: 'Visão Geral & Entregas', icon: LayoutDashboard },
  { id: 'calendar', label: 'Agenda de Entregas', icon: Calendar },
  { id: 'methods', label: 'Modalidades', icon: Truck },
  { id: 'carriers_fleet', label: 'Transportadoras & Frota', icon: Building2 },
  { id: 'regions', label: 'Regiões Atendidas', icon: MapPin },
  { id: 'rules', label: 'Regras & Frete Grátis', icon: Sliders },
  { id: 'simulator', label: 'Simulador de Frete', icon: Calculator },
  { id: 'assembly', label: 'Montagem & Serviços', icon: Wrench },
  { id: 'integrations', label: 'Integrações & Config.', icon: PlugZap },
];

export function AdminShippingPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: shipments = [] } = useShipmentsQuery();
  const { data: metrics } = useShippingMetricsQuery();
  const { data: methods = [] } = useShippingMethodsQuery();
  const { data: carriers = [] } = useCarriersQuery();
  const { data: drivers = [] } = useDriversQuery();
  const { data: vehicles = [] } = useVehiclesQuery();
  const { data: regions = [] } = useDeliveryRegionsQuery();
  const { data: rules = [] } = useFreightRulesQuery();
  const { data: campaigns = [] } = useFreeShippingCampaignsQuery();
  const { data: assemblyServices = [] } = useAssemblyServicesQuery();
  const { data: settings } = useShippingSettingsQuery();
  const { data: integrations = [] } = useLogisticsIntegrationsQuery();
  const { data: orders = [] } = useAdminOrdersQuery();

  const {
    upsertMethod,
    upsertCarrier,
    deleteCarrier,
    upsertDriver,
    upsertVehicle,
    upsertRegion,
    deleteRegion,
    upsertFreightRule,
    deleteFreightRule,
    upsertCampaign,
    upsertAssemblyService,
    updateSettings,
    updateIntegration,
    createShipment,
    updateShipmentStatus,
    assignAndReschedule,
    registerProof,
  } = useShippingMutations();

  const [activeTab, setActiveTab] = useState<ShippingTab>('overview');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [proofTarget, setProofTarget] = useState<Shipment | null>(null);
  const [whatsappTarget, setWhatsappTarget] = useState<Shipment | null>(null);
  const [docsTarget, setDocsTarget] = useState<Shipment | null>(null);

  useEffect(() => {
    const aba = searchParams.get('aba') as ShippingTab | null;
    const entregaParam = searchParams.get('entrega');

    if (aba && TABS.some((t) => t.id === aba)) {
      setActiveTab(aba);
      setSelectedId(null);
    }

    if (entregaParam && shipments.length > 0) {
      const found = shipments.find(
        (s) => s.id === entregaParam || s.deliveryCode === entregaParam
      );
      if (found) setSelectedId(found.id);
    }
  }, [searchParams, shipments]);

  const selectedShipment =
    shipments.find((s) => s.id === selectedId) ?? null;

  const isMutating =
    updateShipmentStatus.isPending ||
    assignAndReschedule.isPending ||
    registerProof.isPending ||
    createShipment.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-900 text-white flex items-center justify-center shadow-xs">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950 tracking-tight">
              Entregas, Fretes e Logística
            </h1>
            <p className="text-xs sm:text-sm text-stone-500">
              Painel logístico completo integrado à loja, carrinho, checkout,
              pedidos e estoque.
            </p>
          </div>
        </div>
      </div>

      {/* Navegação por Abas */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-1.5 flex flex-wrap gap-1 shadow-xs">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id && !selectedShipment;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setSelectedId(null);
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

      {selectedShipment && settings ? (
        <ShippingDetails
          key={selectedShipment.id}
          shipment={selectedShipment}
          carriers={carriers}
          drivers={drivers}
          vehicles={vehicles}
          timeSlots={settings.scheduling.timeSlots}
          isUpdating={isMutating}
          onBack={() => {
            setSelectedId(null);
            setSearchParams({});
          }}
          onUpdateStatus={(shipmentId, status) =>
            updateShipmentStatus.mutate(
              { shipmentId, status },
              {
                onSuccess: (u) =>
                  showToast(
                    `Entrega ${u.deliveryCode} movida para "${u.status}".`,
                    'success'
                  ),
                onError: (err) =>
                  showToast(
                    err instanceof Error ? err.message : 'Erro ao atualizar',
                    'error'
                  ),
              }
            )
          }
          onAssignLogistics={(params) =>
            assignAndReschedule.mutate(params, {
              onSuccess: () =>
                showToast('Agenda e logística atualizadas.', 'success'),
              onError: (err) =>
                showToast(
                  err instanceof Error ? err.message : 'Conflito ou erro',
                  'error'
                ),
            })
          }
          onOpenProof={setProofTarget}
          onOpenWhatsApp={setWhatsappTarget}
          onOpenDocs={setDocsTarget}
        />
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {metrics && <ShippingDashboard metrics={metrics} />}
              <ShippingTable
                shipments={shipments}
                carriers={carriers}
                onViewShipment={(s) => {
                  setSelectedId(s.id);
                  setSearchParams({ entrega: s.id });
                }}
                onWhatsAppShipment={setWhatsappTarget}
                onPrintShipment={setDocsTarget}
              />
            </div>
          )}

          {activeTab === 'calendar' && settings && (
            <DeliveryCalendar
              shipments={shipments}
              orders={orders}
              carriers={carriers}
              drivers={drivers}
              vehicles={vehicles}
              settings={settings}
              onSelectShipment={(s) => {
                setSelectedId(s.id);
                setSearchParams({ entrega: s.id });
              }}
              onCreateShipmentFromOrder={(params) =>
                createShipment.mutate(params, {
                  onSuccess: (s) =>
                    showToast(
                      `Entrega ${s.deliveryCode} agendada!`,
                      'success'
                    ),
                  onError: (err) =>
                    showToast(
                      err instanceof Error ? err.message : 'Erro ao agendar',
                      'error'
                    ),
                })
              }
              onUpdateSettings={(patch) =>
                updateSettings.mutate(patch, {
                  onSuccess: () =>
                    showToast('Regras da agenda salvas.', 'success'),
                })
              }
            />
          )}

          {activeTab === 'methods' && (
            <ShippingMethods
              methods={methods}
              onSaveMethod={(m) =>
                upsertMethod.mutate(m, {
                  onSuccess: () =>
                    showToast(
                      'Modalidade salva e sincronizada com o checkout!',
                      'success'
                    ),
                })
              }
            />
          )}

          {activeTab === 'carriers_fleet' && (
            <div className="space-y-6">
              <CarrierManagement
                carriers={carriers}
                shipments={shipments}
                onSaveCarrier={(c) =>
                  upsertCarrier.mutate(c, {
                    onSuccess: () =>
                      showToast('Transportadora salva.', 'success'),
                  })
                }
                onDeleteCarrier={(id) =>
                  deleteCarrier.mutate(id, {
                    onSuccess: () =>
                      showToast('Transportadora removida.', 'info'),
                  })
                }
              />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <DriverManagement
                  drivers={drivers}
                  onSaveDriver={(d) =>
                    upsertDriver.mutate(d, {
                      onSuccess: () => showToast('Motorista salvo.', 'success'),
                    })
                  }
                />
                <VehicleManagement
                  vehicles={vehicles}
                  onSaveVehicle={(v) =>
                    upsertVehicle.mutate(v, {
                      onSuccess: () => showToast('Veículo salvo.', 'success'),
                    })
                  }
                />
              </div>
            </div>
          )}

          {activeTab === 'regions' && (
            <DeliveryRegions
              regions={regions}
              methods={methods}
              onSaveRegion={(r) =>
                upsertRegion.mutate(r, {
                  onSuccess: () => showToast('Região salva.', 'success'),
                })
              }
              onDeleteRegion={(id) =>
                deleteRegion.mutate(id, {
                  onSuccess: () => showToast('Região removida.', 'info'),
                })
              }
            />
          )}

          {activeTab === 'rules' && (
            <FreightRules
              rules={rules}
              campaigns={campaigns}
              onSaveRule={(r) =>
                upsertFreightRule.mutate(r, {
                  onSuccess: () => showToast('Regra de frete salva.', 'success'),
                })
              }
              onDeleteRule={(id) =>
                deleteFreightRule.mutate(id, {
                  onSuccess: () => showToast('Regra removida.', 'info'),
                })
              }
              onSaveCampaign={(c) =>
                upsertCampaign.mutate(c, {
                  onSuccess: () =>
                    showToast(
                      'Campanha de frete grátis atualizada!',
                      'success'
                    ),
                })
              }
            />
          )}

          {activeTab === 'simulator' && settings && (
            <FreightSimulator
              methods={methods}
              regions={regions}
              rules={rules}
              campaigns={campaigns}
              assemblyServices={assemblyServices}
              settings={settings}
            />
          )}

          {activeTab === 'assembly' && settings && (
            <AssemblyServices
              moduleEnabled={settings.assemblyServicesModuleEnabled}
              services={assemblyServices}
              onToggleModule={(enabled) =>
                updateSettings.mutate(
                  { assemblyServicesModuleEnabled: enabled },
                  {
                    onSuccess: () =>
                      showToast(
                        enabled
                          ? 'Serviços adicionais ativados na loja.'
                          : 'Serviços adicionais desativados.',
                        'info'
                      ),
                  }
                )
              }
              onSaveService={(svc) =>
                upsertAssemblyService.mutate(svc, {
                  onSuccess: () =>
                    showToast('Serviço adicional salvo.', 'success'),
                })
              }
            />
          )}

          {activeTab === 'integrations' && settings && (
            <ShippingSettings
              integrations={integrations}
              settings={settings}
              onUpdateIntegration={(id, updates) =>
                updateIntegration.mutate(
                  { id, updates },
                  {
                    onSuccess: () =>
                      showToast(
                        'Configuração logística atualizada (Demo).',
                        'success'
                      ),
                  }
                )
              }
              onUpdateSettings={(patch) =>
                updateSettings.mutate(patch, {
                  onSuccess: () =>
                    showToast('Configurações salvas.', 'success'),
                })
              }
            />
          )}
        </>
      )}

      {/* Modais */}
      <DeliveryConfirmation
        key={proofTarget?.id ?? 'proof-closed'}
        shipment={proofTarget}
        isSubmitting={registerProof.isPending}
        onConfirm={(params) =>
          registerProof.mutate(params, {
            onSuccess: () => {
              showToast('Comprovante registrado com sucesso!', 'success');
              setProofTarget(null);
            },
            onError: (err) =>
              showToast(
                err instanceof Error ? err.message : 'Erro ao registrar',
                'error'
              ),
          })
        }
        onClose={() => setProofTarget(null)}
      />

      <ShippingWhatsAppModal
        key={whatsappTarget?.id ?? 'wa-ship-closed'}
        shipment={whatsappTarget}
        onClose={() => setWhatsappTarget(null)}
      />

      <ShippingDocumentsModal
        shipment={docsTarget}
        allShipments={shipments}
        onClose={() => setDocsTarget(null)}
      />
    </div>
  );
}
