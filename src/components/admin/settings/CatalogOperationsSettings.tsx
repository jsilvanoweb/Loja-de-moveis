import { useEffect, useState } from 'react';
import {
  Boxes,
  Package,
  Save,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAdminAuthentication } from '../../../contexts/AuthSecurityContext';
import { useToast } from '../../../contexts/ToastContext';
import {
  usePlatformSettingsQuery,
  useSettingsMutationHelper,
} from '../../../hooks/useSettings';
import { ConfigurationService } from '../../../services/configurationService';
import type {
  CustomerLgpdSettings,
  InventoryPolicySettings,
  ProductDisplaySettings,
} from '../../../types/settings';

interface CatalogOperationsSettingsProps {
  mode: 'products' | 'inventory' | 'customers';
}

export function CatalogOperationsSettings({ mode }: CatalogOperationsSettingsProps) {
  const { currentUser } = useAdminAuthentication();
  const { showToast } = useToast();
  const mut = useSettingsMutationHelper();
  const { data: settings } = usePlatformSettingsQuery();

  const [productForm, setProductForm] = useState<ProductDisplaySettings | null>(null);
  const [inventoryForm, setInventoryForm] = useState<InventoryPolicySettings | null>(null);
  const [customerForm, setCustomerForm] = useState<CustomerLgpdSettings | null>(null);

  useEffect(() => {
    if (settings) {
      setProductForm(settings.products);
      setInventoryForm(settings.inventory);
      setCustomerForm(settings.customers);
    }
  }, [settings]);

  const actorName = currentUser?.fullName ?? 'Ana Paula Silva (Demo)';

  const handleSaveProducts = () => {
    if (!productForm) return;
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'products',
          productForm,
          actorName,
          'Configurações de exibição de produtos atualizadas.'
        ),
      {
        onSuccess: () => {
          showToast(
            'Preferências de produtos salvas e integradas às vitrines existentes.',
            'success'
          );
        },
      }
    );
  };

  const handleSaveInventory = () => {
    if (!inventoryForm) return;
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'inventory',
          inventoryForm,
          actorName,
          `Parâmetros de estoque (${inventoryForm.valuationMethod}) atualizados.`,
          true
        ),
      {
        onSuccess: () => {
          showToast(
            'Políticas de estoque salvas sem alterar movimentações históricas.',
            'success'
          );
        },
      }
    );
  };

  const handleSaveCustomers = () => {
    if (!customerForm) return;
    mut.mutate(
      () =>
        ConfigurationService.updateSection(
          'customers',
          customerForm,
          actorName,
          'Configurações de clientes e LGPD atualizadas.'
        ),
      {
        onSuccess: () => {
          showToast('Configurações de clientes e privacidade LGPD salvas.', 'success');
        },
      }
    );
  };

  if (mode === 'products') {
    if (!productForm) return null;

    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Package size={17} className="text-brand-800" />
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Configurações de Exibição de Produtos e Catálogo
              </h3>
              <p className="text-[11px] text-stone-500">
                Integrado ao catálogo e às vitrines de Aparência da Loja (sem segunda configuração paralela).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/admin/aparencia?aba=showcases"
              className="px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Vitrines em Aparência
            </Link>
            <button
              type="button"
              onClick={handleSaveProducts}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Config. de Produtos
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {(
            [
              ['showPrices', 'Exibir preços nos produtos'],
              ['showStockCount', 'Exibir indicador de disponibilidade/estoque'],
              ['showBrands', 'Exibir marca / fabricante'],
              ['showReviews', 'Exibir avaliações com estrelas'],
              ['showSpecifications', 'Exibir dimensões e especificações técnicas'],
              ['showRelatedProducts', 'Exibir produtos relacionados'],
              ['showRecommendedProducts', 'Exibir produtos recomendados'],
            ] as const
          ).map(([field, label]) => (
            <label
              key={field}
              className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={productForm[field]}
                onChange={(e) =>
                  setProductForm({ ...productForm, [field]: e.target.checked })
                }
                className="rounded border-stone-300 text-brand-900"
              />
              <span className="font-semibold text-stone-800">{label}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-2">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Produtos por página</span>
            <select
              value={productForm.productsPerPage}
              onChange={(e) =>
                setProductForm({
                  ...productForm,
                  productsPerPage: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {[8, 12, 16, 24, 36].map((n) => (
                <option key={n} value={n}>
                  {n} produtos por página
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Ordenação padrão</span>
            <select
              value={productForm.defaultSort}
              onChange={(e) =>
                setProductForm({
                  ...productForm,
                  defaultSort: e.target.value as ProductDisplaySettings['defaultSort'],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              <option value="featured">Destaques</option>
              <option value="price_asc">Menor preço</option>
              <option value="price_desc">Maior preço</option>
              <option value="newest">Mais recentes</option>
              <option value="best_rated">Melhor avaliados</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Regra de destaques na Home</span>
            <input
              type="text"
              value={productForm.featuredShowcaseRule}
              onChange={(e) =>
                setProductForm({ ...productForm, featuredShowcaseRule: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>

        <div className="pt-2 space-y-2">
          <p className="text-xs font-bold text-stone-700">Filtros disponíveis na vitrine</p>
          <div className="flex flex-wrap gap-2 text-xs">
            {(
              [
                ['category', 'Categoria'],
                ['priceRange', 'Faixa de preço'],
                ['material', 'Material / Atributos'],
                ['availability', 'Disponibilidade'],
                ['rating', 'Avaliação'],
              ] as const
            ).map(([k, label]) => (
              <label
                key={k}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={productForm.enabledFilters[k]}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      enabledFilters: {
                        ...productForm.enabledFilters,
                        [k]: e.target.checked,
                      },
                    })
                  }
                  className="rounded border-stone-300 text-brand-900"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'inventory') {
    if (!inventoryForm) return null;

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
          <strong>Integridade do Histórico:</strong> Alterações em estoque mínimo, reservas ou
          critério de valorização aplicam-se somente às próximas movimentações — históricos
          anteriores de entrada, saída e ajuste nunca são recalculados retroativamente pela UI.
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <Boxes size={17} className="text-brand-800" />
              <h3 className="text-sm font-bold text-stone-900">
                Configurações e Critérios de Controle de Estoque
              </h3>
            </div>
            <button
              type="button"
              onClick={handleSaveInventory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              <Save size={14} /> Salvar Config. de Estoque
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Estoque mínimo padrão (un.)</span>
              <input
                type="number"
                min={0}
                value={inventoryForm.defaultMinStock}
                onChange={(e) =>
                  setInventoryForm({
                    ...inventoryForm,
                    defaultMinStock: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">Prazo de reserva (minutos)</span>
              <input
                type="number"
                min={5}
                value={inventoryForm.reservationDurationMinutes}
                onChange={(e) =>
                  setInventoryForm({
                    ...inventoryForm,
                    reservationDurationMinutes: Math.max(5, Number(e.target.value) || 15),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-stone-700">
                Critério de valorização do estoque
              </span>
              <select
                value={inventoryForm.valuationMethod}
                onChange={(e) =>
                  setInventoryForm({
                    ...inventoryForm,
                    valuationMethod: e.target.value as InventoryPolicySettings['valuationMethod'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="weighted_average">Custo Médio Ponderado</option>
                <option value="fifo">PEPS / FIFO</option>
                <option value="last_purchase_cost">Custo da Última Compra</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {(
              [
                ['lowStockAlertsEnabled', 'Alertas automáticos de estoque baixo'],
                ['outOfStockWarningsEnabled', 'Avisos de produto esgotado'],
                ['controlByVariation', 'Controle granular por variação/SKU'],
                ['enableStockReservation', 'Reservar estoque durante pedido pendente'],
                ['allowMadeToOrderProducts', 'Permitir itens sob encomenda'],
                ['allowNegativeStock', 'Permitir estoque negativo (uso excepcional)'],
              ] as const
            ).map(([k, label]) => (
              <label
                key={k}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={inventoryForm[k]}
                  onChange={(e) =>
                    setInventoryForm({ ...inventoryForm, [k]: e.target.checked })
                  }
                  className="rounded border-stone-300 text-brand-900"
                />
                <span className="font-semibold text-stone-800">{label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // mode === 'customers'
  if (!customerForm) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950 flex items-start gap-2.5">
        <ShieldCheck size={17} className="shrink-0 mt-0.5 text-brand-800" />
        <div>
          <strong>Conformidade LGPD e Minimização de Dados:</strong> Configure apenas os campos
          necessários para faturamento, entrega e garantia, mantendo política clara de consentimento
          e canal para solicitações dos titulares.
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Users size={17} className="text-brand-800" />
            <h3 className="text-sm font-bold text-stone-900">
              Cadastro de Clientes, Privacidade e LGPD
            </h3>
          </div>
          <button
            type="button"
            onClick={handleSaveCustomers}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <Save size={14} /> Salvar Config. de Clientes
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Exigência de cadastro</span>
            <select
              value={customerForm.registrationRequirement}
              onChange={(e) =>
                setCustomerForm({
                  ...customerForm,
                  registrationRequirement: e.target.value as CustomerLgpdSettings['registrationRequirement'],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              <option value="required_at_checkout">Cadastro obrigatório no checkout</option>
              <option value="optional_guest_allowed">Cadastro opcional (visitante permitido)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-stone-700">E-mail do Encarregado (DPO / LGPD)</span>
            <input
              type="email"
              value={customerForm.lgpdDpoEmail}
              onChange={(e) =>
                setCustomerForm({ ...customerForm, lgpdDpoEmail: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2">
            <p className="font-bold text-stone-800">Campos Obrigatórios no Cadastro</p>
            {(
              [
                ['fullName', 'Nome completo / Razão social'],
                ['email', 'E-mail'],
                ['phone', 'Telefone / WhatsApp'],
                ['documentCpfCnpj', 'CPF / CNPJ'],
                ['birthDate', 'Data de nascimento (apenas se necessário)'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customerForm.requiredFields[k]}
                  onChange={(e) =>
                    setCustomerForm({
                      ...customerForm,
                      requiredFields: {
                        ...customerForm.requiredFields,
                        [k]: e.target.checked,
                      },
                    })
                  }
                  className="rounded border-stone-300 text-brand-900"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2">
            <p className="font-bold text-stone-800">Permissões de Conta e Privacidade</p>
            {(
              [
                ['allowIndividualCpf', 'Permitir Pessoa Física (CPF)'],
                ['allowCorporateCnpj', 'Permitir Pessoa Jurídica (CNPJ)'],
                ['allowMultipleAddresses', 'Permitir múltiplos endereços de entrega'],
                ['allowSelfProfileEdit', 'Permitir cliente editar próprio cadastro'],
                ['requireCommunicationConsent', 'Exigir opt-in expresso para comunicações'],
                ['enableDataRequestWorkflow', 'Habilitar fluxo de atendimento a titulares (LGPD)'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={customerForm[k]}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, [k]: e.target.checked })
                  }
                  className="rounded border-stone-300 text-brand-900"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Política de Exclusão de Dados</span>
            <textarea
              rows={3}
              value={customerForm.dataDeletionPolicy}
              onChange={(e) =>
                setCustomerForm({ ...customerForm, dataDeletionPolicy: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-stone-700">Resumo de Privacidade ao Titular</span>
            <textarea
              rows={3}
              value={customerForm.privacyNoticeSummary}
              onChange={(e) =>
                setCustomerForm({ ...customerForm, privacyNoticeSummary: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
