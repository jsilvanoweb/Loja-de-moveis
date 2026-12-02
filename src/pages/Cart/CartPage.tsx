import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Gift,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  Wrench,
} from 'lucide-react';
import { CouponInput } from '../../components/promotions/CouponInput';
import { ProgressiveDiscountBanner } from '../../components/promotions/ProgressiveDiscountBanner';
import { useCart } from '../../contexts/CartContext';
import { useCustomerSession } from '../../contexts/CustomerSessionContext';
import {
  usePaymentMethodsQuery,
  usePaymentSettingsQuery,
} from '../../hooks/usePayments';
import {
  useAssemblyServicesQuery,
  useDeliveryRegionsQuery,
  useFreeShippingCampaignsQuery,
  useFreightRulesQuery,
  useShippingMethodsQuery,
  useShippingSettingsQuery,
} from '../../hooks/useShipping';
import { DiscountService } from '../../services/discountService';
import { FreightCalculator } from '../../services/freightCalculator';
import {
  InstallmentCalculator,
  formatCentsBRL,
  fromCents,
} from '../../services/installmentCalculator';

export function CartPage() {
  const {
    items,
    totalItems,
    shippingSelection,
    appliedCouponCode,
    applyCouponCode,
    clearCouponCode,
    updateShippingSelection,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { currentCustomer } = useCustomerSession();

  const { data: paymentMethods = [] } = usePaymentMethodsQuery();
  const { data: paymentSettings } = usePaymentSettingsQuery();
  const { data: shippingMethods = [] } = useShippingMethodsQuery();
  const { data: regions = [] } = useDeliveryRegionsQuery();
  const { data: freightRules = [] } = useFreightRulesQuery();
  const { data: campaigns = [] } = useFreeShippingCampaignsQuery();
  const { data: assemblyServices = [] } = useAssemblyServicesQuery();
  const { data: shippingSettings } = useShippingSettingsQuery();

  // Avalia descontos promocionais por item + progressivos antes do frete
  const baseEval = useMemo(
    () =>
      DiscountService.evaluateCheckoutOrCart({
        items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
        couponCode: appliedCouponCode,
        customer: currentCustomer,
      }),
    [items, appliedCouponCode, currentCustomer]
  );

  const freightQuote = useMemo(() => {
    if (items.length === 0) return null;
    return FreightCalculator.calculateQuote({
      cep: shippingSelection.cep,
      items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
      subtotalCents: baseEval.effectiveSubtotalCents,
      methods: shippingMethods,
      regions,
      rules: freightRules,
      campaigns,
      assemblyServices,
      settings: shippingSettings,
    });
  }, [
    items,
    shippingSelection.cep,
    baseEval.effectiveSubtotalCents,
    shippingMethods,
    regions,
    freightRules,
    campaigns,
    assemblyServices,
    shippingSettings,
  ]);

  const selectedShippingOption =
    freightQuote?.options.find(
      (o) => o.methodId === shippingSelection.methodId
    ) ?? freightQuote?.options[0];

  const baseShippingCents = selectedShippingOption?.priceCents ?? 0;

  const fullEval = useMemo(
    () =>
      DiscountService.evaluateCheckoutOrCart({
        items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
        couponCode: appliedCouponCode,
        customer: currentCustomer,
        freightCents: baseShippingCents,
        regionId: freightQuote?.matchedRegion?.id,
      }),
    [
      items,
      appliedCouponCode,
      currentCustomer,
      baseShippingCents,
      freightQuote?.matchedRegion?.id,
    ]
  );

  const assemblyTotalCents = useMemo(() => {
    if (!freightQuote) return 0;
    return freightQuote.eligibleAssemblyServices
      .filter((s) => shippingSelection.selectedAssemblyIds.includes(s.id))
      .reduce((acc, s) => acc + s.priceCents, 0);
  }, [freightQuote, shippingSelection.selectedAssemblyIds]);

  const effectiveShippingCents = Math.max(
    0,
    baseShippingCents - fullEval.freightDiscountCents
  );

  const finalTotalCents =
    fullEval.finalPayableBeforeFreightCents +
    effectiveShippingCents +
    assemblyTotalCents;

  const paymentSummary = paymentSettings
    ? InstallmentCalculator.getCatalogSummary(
        fromCents(finalTotalCents),
        paymentMethods,
        paymentSettings
      )
    : null;

  const toggleAssembly = (id: string) => {
    const exists = shippingSelection.selectedAssemblyIds.includes(id);
    updateShippingSelection({
      selectedAssemblyIds: exists
        ? shippingSelection.selectedAssemblyIds.filter((x) => x !== id)
        : [...shippingSelection.selectedAssemblyIds, id],
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12">
      <div className="flex items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-900">
            Meu Carrinho ({totalItems})
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Revise os móveis, aplique cupons, acompanhe descontos progressivos e
            simule o frete.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
          >
            Limpar carrinho
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center max-w-lg mx-auto my-10">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-900 flex items-center justify-center mx-auto mb-4">
            <ShoppingBag size={28} />
          </div>
          <h2 className="text-xl font-bold text-stone-900">
            Seu carrinho está vazio
          </h2>
          <p className="text-sm text-stone-500 mt-2">
            Explore nossas coleções de sofás, mesas, quartos e poltronas com
            descontos especiais.
          </p>
          <Link
            to="/produtos"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand-900 hover:bg-brand-800 text-white text-sm font-semibold"
          >
            <span>Explorar Produtos</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
          <div className="lg:col-span-8 space-y-4">
            {/* Barra de Progresso de Desconto Progressivo */}
            {fullEval.progressiveNextTierHint && (
              <ProgressiveDiscountBanner
                hint={fullEval.progressiveNextTierHint}
                currentSavedCents={fullEval.progressiveDiscountCents}
              />
            )}

            {/* Barra de Progresso de Frete Grátis */}
            {freightQuote?.freeShippingCampaignInfo && (
              <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-xs space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-brand-950 inline-flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-emerald-700" />
                    {freightQuote.freeShippingCampaignInfo.qualified
                      ? `Parabéns! Você atingiu a campanha: ${freightQuote.freeShippingCampaignInfo.campaignName}`
                      : freightQuote.freeShippingCampaignInfo.reasonIfNotQualified
                      ? freightQuote.freeShippingCampaignInfo.reasonIfNotQualified
                      : `Faltam ${formatCentsBRL(
                          freightQuote.freeShippingCampaignInfo.missingCents
                        )} para garantir ${
                          freightQuote.freeShippingCampaignInfo.campaignName
                        }!`}
                  </span>
                  <span className="font-bold text-emerald-700">
                    {freightQuote.freeShippingCampaignInfo.progressPercent}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{
                      width: `${freightQuote.freeShippingCampaignInfo.progressPercent}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {fullEval.evaluatedItems.map(
              ({ product, quantity, originalUnitCents, effectiveUnitCents }) => (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-stone-200/80 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4 shadow-xs"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full sm:w-28 h-24 rounded-xl object-cover bg-cream-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/produto/${product.slug}`}
                      className="font-bold text-stone-900 hover:text-brand-900 line-clamp-1"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {product.categoryName}
                    </p>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span className="text-base font-extrabold text-brand-900">
                        {formatCentsBRL(effectiveUnitCents)}
                      </span>
                      {originalUnitCents > effectiveUnitCents && (
                        <span className="text-xs text-stone-400 line-through">
                          {formatCentsBRL(originalUnitCents)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="inline-flex items-center border border-stone-200 rounded-lg bg-stone-50">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        aria-label="Diminuir"
                        className="p-2 text-stone-700 hover:text-brand-900 cursor-pointer"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="px-3 text-xs font-bold">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        aria-label="Aumentar"
                        className="p-2 text-stone-700 hover:text-brand-900 cursor-pointer"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(product.id)}
                      aria-label={`Remover ${product.name}`}
                      className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              )
            )}
          </div>

          <aside className="lg:col-span-4 bg-white rounded-2xl border border-stone-200/80 p-6 h-fit shadow-xs space-y-4">
            <h2 className="text-lg font-extrabold text-stone-900">
              Resumo do Pedido
            </h2>

            {/* Cupom de desconto */}
            <CouponInput
              appliedCode={appliedCouponCode}
              appliedCoupon={fullEval.appliedCoupon}
              discountCents={fullEval.couponDiscountCents}
              freeShippingGranted={fullEval.couponFreeShippingGranted}
              rejectionReason={fullEval.couponRejectionReason}
              onApplyCode={applyCouponCode}
              onRemoveCode={clearCouponCode}
            />

            {/* CEP e Seleção de Frete */}
            <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200 space-y-2.5 text-xs">
              <label className="block font-bold text-brand-950">
                CEP para cálculo demonstrativo
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={shippingSelection.cep}
                  onChange={(e) =>
                    updateShippingSelection({ cep: e.target.value })
                  }
                  placeholder="01310-100"
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-stone-200 bg-white font-semibold"
                />
              </div>

              {freightQuote && freightQuote.options.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {freightQuote.options.map((opt) => {
                    const selected =
                      selectedShippingOption?.methodId === opt.methodId;
                    return (
                      <label
                        key={opt.methodId}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border cursor-pointer ${
                          selected
                            ? 'bg-white border-brand-900 ring-1 ring-brand-900/20'
                            : 'bg-white/70 border-stone-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="radio"
                            name="cart_shipping"
                            checked={selected}
                            onChange={() =>
                              updateShippingSelection({
                                methodId: opt.methodId,
                              })
                            }
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-brand-950 truncate">
                              {opt.methodName}
                            </p>
                            <p className="text-[10px] text-stone-500">
                              {opt.minDays} a {opt.maxDays} dias úteis
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-extrabold shrink-0 ${
                            opt.isFreeShipping
                              ? 'text-emerald-700'
                              : 'text-brand-950'
                          }`}
                        >
                          {opt.isFreeShipping
                            ? 'Grátis'
                            : formatCentsBRL(opt.priceCents)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {freightQuote &&
                freightQuote.eligibleAssemblyServices.length > 0 && (
                  <div className="pt-2 border-t border-stone-200 space-y-1.5">
                    <p className="font-bold text-brand-950 flex items-center gap-1">
                      <Wrench className="w-3.5 h-3.5 text-brand-900" />
                      Serviços opcionais de montagem
                    </p>
                    {freightQuote.eligibleAssemblyServices.map((svc) => (
                      <label
                        key={svc.id}
                        className="flex items-center justify-between gap-2 text-[11px] cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={shippingSelection.selectedAssemblyIds.includes(
                              svc.id
                            )}
                            onChange={() => toggleAssembly(svc.id)}
                          />
                          {svc.name}
                        </span>
                        <strong className="text-brand-900">
                          +{formatCentsBRL(svc.priceCents)}
                        </strong>
                      </label>
                    ))}
                  </div>
                )}
            </div>

            <div className="space-y-2 text-xs border-b border-stone-100 pb-3">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal produtos ({totalItems} itens)</span>
                <span>{formatCentsBRL(fullEval.effectiveSubtotalCents)}</span>
              </div>
              {fullEval.progressiveDiscountCents > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Desconto progressivo</span>
                  <span>
                    -{formatCentsBRL(fullEval.progressiveDiscountCents)}
                  </span>
                </div>
              )}
              {fullEval.couponDiscountCents > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Cupom ({fullEval.appliedCoupon?.code})</span>
                  <span>-{formatCentsBRL(fullEval.couponDiscountCents)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                  Frete selecionado
                </span>
                <span className="text-emerald-700 font-semibold">
                  {effectiveShippingCents === 0
                    ? 'Grátis'
                    : formatCentsBRL(effectiveShippingCents)}
                </span>
              </div>
              {assemblyTotalCents > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Montagem / Instalação</span>
                  <span>{formatCentsBRL(assemblyTotalCents)}</span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-baseline">
              <span className="font-bold text-stone-900">Total</span>
              <span className="text-2xl font-extrabold text-brand-900">
                {formatCentsBRL(finalTotalCents)}
              </span>
            </div>

            {paymentSummary && (
              <div className="p-3 rounded-xl bg-cream-50 border border-stone-200/80 space-y-1 text-xs">
                {paymentSummary.showPixDiscount && (
                  <p className="font-bold text-emerald-700">
                    No Pix: {formatCentsBRL(paymentSummary.cashPriceCents)} (-
                    {paymentSummary.cashDiscountPercent}% OFF)
                  </p>
                )}
                {paymentSummary.showInstallments && (
                  <p className="text-stone-600">
                    Cartão: até {paymentSummary.bestInstallmentsCount}x de{' '}
                    {formatCentsBRL(paymentSummary.bestInstallmentValueCents)}{' '}
                    {paymentSummary.bestInstallmentHasInterest
                      ? 'c/ juros'
                      : 'sem juros'}
                  </p>
                )}
              </div>
            )}

            <Link
              to="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-brand-900 hover:bg-brand-800 text-white font-bold text-sm transition-colors"
            >
              <span>Finalizar Compra</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/produtos"
              className="block text-center text-xs font-semibold text-stone-500 hover:text-brand-900"
            >
              Continuar comprando
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
