import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Info,
  Lock,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Wrench,
} from 'lucide-react';
import { BoletoPayment } from '../../components/payments/BoletoPayment';
import { CreditCardPayment } from '../../components/payments/CreditCardPayment';
import { PixPayment } from '../../components/payments/PixPayment';
import { CouponInput } from '../../components/promotions/CouponInput';
import { ProgressiveDiscountBanner } from '../../components/promotions/ProgressiveDiscountBanner';
import { useCart } from '../../contexts/CartContext';
import { useCustomerSession } from '../../contexts/CustomerSessionContext';
import { useToast } from '../../contexts/ToastContext';
import { BackendCustomersApi, BackendOrdersApi } from '../../services/backendApiClient';
import {
  usePaymentMethodsQuery,
  usePaymentMutations,
  usePaymentSettingsQuery,
  usePaymentTransactionsQuery,
} from '../../hooks/usePayments';
import {
  useAssemblyServicesQuery,
  useDeliveryRegionsQuery,
  useFreeShippingCampaignsQuery,
  useFreightRulesQuery,
  useShippingMethodsQuery,
  useShippingSettingsQuery,
} from '../../hooks/useShipping';
import { CouponService } from '../../services/couponService';
import { customerRepository } from '../../services/customerRepository';
import { DiscountService } from '../../services/discountService';
import { FreightCalculator } from '../../services/freightCalculator';
import {
  InstallmentCalculator,
  formatCentsBRL,
  fromCents,
} from '../../services/installmentCalculator';
import { orderRepository } from '../../services/orderRepository';
import { PaymentService } from '../../services/paymentService';
import { ShippingService } from '../../services/shippingService';
import { WhatsAppService } from '../../services/whatsappService';
import type { Order } from '../../types/order';
import type {
  PaymentTransaction,
  StorePaymentMethodCode,
} from '../../types/payment';

export function CheckoutPage() {
  const {
    items,
    shippingSelection,
    appliedCouponCode,
    applyCouponCode,
    clearCouponCode,
    updateShippingSelection,
    clearCart,
  } = useCart();
  const { currentCustomer } = useCustomerSession();
  const { showToast } = useToast();

  const { data: methods = [] } = usePaymentMethodsQuery();
  const { data: settings } = usePaymentSettingsQuery();
  const { data: allTransactions = [] } = usePaymentTransactionsQuery();
  const { simulateOutcome } = usePaymentMutations();

  const { data: shippingMethods = [] } = useShippingMethodsQuery();
  const { data: regions = [] } = useDeliveryRegionsQuery();
  const { data: freightRules = [] } = useFreightRulesQuery();
  const { data: campaigns = [] } = useFreeShippingCampaignsQuery();
  const { data: assemblyServices = [] } = useAssemblyServicesQuery();
  const { data: shippingSettings } = useShippingSettingsQuery();

  // Dados de entrega
  const primaryAddress =
    currentCustomer?.addresses.find((a) => a.isDelivery) ??
    currentCustomer?.addresses[0];
  const [customerName, setCustomerName] = useState(
    () => currentCustomer?.name ?? ''
  );
  const [customerEmail, setCustomerEmail] = useState(
    () => currentCustomer?.email ?? ''
  );
  const [customerDocument, setCustomerDocument] = useState(
    () => currentCustomer?.document ?? '000.000.000-00'
  );
  const [customerPhone, setCustomerPhone] = useState(
    () =>
      currentCustomer?.whatsapp || currentCustomer?.phone || '(11) 9 9999-0000'
  );
  const [zipCode, setZipCode] = useState(
    () => primaryAddress?.zipCode ?? shippingSelection.cep ?? '01310-100'
  );
  const [cityUf, setCityUf] = useState(() =>
    primaryAddress
      ? `${primaryAddress.city}/${primaryAddress.state}`
      : 'São Paulo/SP'
  );
  const [streetAddress, setStreetAddress] = useState(() =>
    primaryAddress
      ? `${primaryAddress.street}, ${primaryAddress.number}`
      : ''
  );

  // Avaliação base de ofertas dos itens
  const baseEval = useMemo(
    () =>
      DiscountService.evaluateCheckoutOrCart({
        items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
        couponCode: appliedCouponCode,
        customer: currentCustomer,
      }),
    [items, appliedCouponCode, currentCustomer]
  );

  // Cotação dinâmica sincronizada com CEP e itens
  const [cityHint, stateHint] = cityUf.split('/').map((s) => s.trim());
  const freightQuote = useMemo(() => {
    if (items.length === 0) return null;
    return FreightCalculator.calculateQuote({
      cep: zipCode,
      items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
      subtotalCents: baseEval.effectiveSubtotalCents,
      cityHint,
      stateHint,
      methods: shippingMethods,
      regions,
      rules: freightRules,
      campaigns,
      assemblyServices,
      settings: shippingSettings,
    });
  }, [
    items,
    zipCode,
    baseEval.effectiveSubtotalCents,
    cityHint,
    stateHint,
    shippingMethods,
    regions,
    freightRules,
    campaigns,
    assemblyServices,
    shippingSettings,
  ]);

  const activeShippingOption =
    freightQuote?.options.find(
      (o) => o.methodId === shippingSelection.methodId
    ) ?? freightQuote?.options[0];

  const selectedAssemblies = useMemo(() => {
    if (!freightQuote) return [];
    return freightQuote.eligibleAssemblyServices.filter((s) =>
      shippingSelection.selectedAssemblyIds.includes(s.id)
    );
  }, [freightQuote, shippingSelection.selectedAssemblyIds]);

  const baseFreightCents = activeShippingOption?.priceCents ?? 0;
  const assemblyCents = selectedAssemblies.reduce(
    (acc, s) => acc + s.priceCents,
    0
  );

  // Pagamento selecionado
  const [selectedMethodCode, setSelectedMethodCode] =
    useState<StorePaymentMethodCode>('pix');
  const [selectedInstallments, setSelectedInstallments] = useState(1);

  const enabledMethods = useMemo(
    () =>
      methods
        .filter((m) => {
          if (!m.enabled) return false;
          if (
            baseEval.effectiveSubtotalCents > 0 &&
            baseEval.effectiveSubtotalCents < m.minAmountCents
          ) {
            return false;
          }
          if (
            baseEval.effectiveSubtotalCents > 0 &&
            m.maxAmountCents !== null &&
            baseEval.effectiveSubtotalCents > m.maxAmountCents
          ) {
            return false;
          }
          return true;
        })
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [methods, baseEval.effectiveSubtotalCents]
  );

  const activeMethod =
    enabledMethods.find((m) => m.code === selectedMethodCode) ??
    enabledMethods[0];

  // Avaliação completa combinando Ofertas + Progressivo + Cupom + Pagamento + Região
  const fullEval = useMemo(
    () =>
      DiscountService.evaluateCheckoutOrCart({
        items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
        couponCode: appliedCouponCode,
        customer: currentCustomer,
        paymentMethod: activeMethod?.orderPaymentMethod,
        paymentMethodConfig: activeMethod,
        freightCents: baseFreightCents,
        regionId: freightQuote?.matchedRegion?.id,
      }),
    [
      items,
      appliedCouponCode,
      currentCustomer,
      activeMethod,
      baseFreightCents,
      freightQuote?.matchedRegion?.id,
    ]
  );

  const effectiveFreightCents = Math.max(
    0,
    baseFreightCents - fullEval.freightDiscountCents
  );

  const preInstallmentTotalCents =
    fullEval.finalPayableBeforeFreightCents +
    effectiveFreightCents +
    assemblyCents;

  const cardFinalOption = useMemo(() => {
    if (!settings || activeMethod?.code !== 'credit_card') return null;
    return InstallmentCalculator.calculateOption(
      preInstallmentTotalCents,
      selectedInstallments,
      settings.installmentConfig
    );
  }, [settings, activeMethod, preInstallmentTotalCents, selectedInstallments]);

  const displayedTotalCents =
    cardFinalOption?.totalCents ?? preInstallmentTotalCents;

  // Estado pós-pedido
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [createdTxId, setCreatedTxId] = useState<string | null>(null);
  const [createdTrackingCode, setCreatedTrackingCode] = useState<string | null>(
    null
  );

  const liveTx: PaymentTransaction | undefined = useMemo(
    () => allTransactions.find((t) => t.id === createdTxId),
    [allTransactions, createdTxId]
  );

  const toggleAssembly = (id: string) => {
    const exists = shippingSelection.selectedAssemblyIds.includes(id);
    updateShippingSelection({
      selectedAssemblyIds: exists
        ? shippingSelection.selectedAssemblyIds.filter((x) => x !== id)
        : [...shippingSelection.selectedAssemblyIds, id],
    });
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activeMethod || !activeShippingOption || items.length === 0) return;

    try {
      let customerId = currentCustomer?.id;
      const [cityPart, ufPart] = cityUf.split('/').map((s) => s.trim());

      const deliveryAddressObj = !activeShippingOption.requiresAddress
        ? null
        : {
            id: `addr-chk-${Date.now()}`,
            label: 'Entrega Checkout',
            zipCode: zipCode || '01310-100',
            street: streetAddress || 'Endereço demonstrativo',
            number: 'S/N',
            neighborhood: 'Centro',
            city: cityPart || 'São Paulo',
            state: (ufPart || 'SP').slice(0, 2).toUpperCase(),
            isPrimary: true,
            isBilling: true,
            isDelivery: true,
          };

      if (!customerId) {
        const allCustomers = customerRepository.getAll();
        const existingByEmail = allCustomers.find(
          (c) => c.email.toLowerCase() === customerEmail.trim().toLowerCase()
        );
        if (existingByEmail) {
          customerId = existingByEmail.id;
        } else {
          const createdCust = customerRepository.create(
            {
              personType: 'PF',
              name: customerName.trim(),
              document: customerDocument.trim() || '123.456.789-00',
              status: 'active',
              phone: customerPhone,
              whatsapp: customerPhone,
              email: customerEmail.trim(),
              contactPreference: 'WhatsApp',
              addresses: deliveryAddressObj ? [deliveryAddressObj] : [],
              origin: 'Checkout Loja Virtual',
              internalNotes: 'Cliente gerado pelo checkout demonstrativo.',
              purchasePreferences: '',
              marketingOptIn: true,
              tagIds: [],
            },
            'Checkout Loja'
          );
          customerId = createdCust.id;
        }
      }

      const orderLevelDiscountCents =
        fullEval.progressiveDiscountCents +
        fullEval.couponDiscountCents +
        fullEval.methodDiscountCents;

      const order = orderRepository.create(
        {
          customerId,
          deliveryType: activeShippingOption.orderDeliveryType,
          deliveryAddress: deliveryAddressObj,
          estimatedDeliveryDate: activeShippingOption.estimatedDateIso,
          deliveryNotes:
            selectedAssemblies.length > 0
              ? `Serviços adicionais: ${selectedAssemblies
                  .map((s) => s.name)
                  .join(', ')}`
              : undefined,
          items: fullEval.evaluatedItems.map((ei) => ({
            productId: ei.product.id,
            variationId:
              ei.product.variations.find((v) => v.stock >= ei.quantity)?.id ??
              ei.product.variations[0]?.id,
            quantity: ei.quantity,
            unitPriceOverride: fromCents(ei.effectiveUnitCents),
            originalUnitPrice: fromCents(ei.originalUnitCents),
          })),
          discountAmount: fromCents(orderLevelDiscountCents),
          discountPercent: 0,
          shippingFee: fromCents(effectiveFreightCents),
          surcharges: fromCents(assemblyCents),
          paymentMethod: activeMethod.orderPaymentMethod,
          paymentStatus: 'Pendente',
          orderStatus: 'Aguardando pagamento',
          salesOrigin: 'Loja virtual',
          appliedCouponCode: fullEval.appliedCoupon?.code,
          appliedCampaignName: fullEval.appliedCampaignNames[0],
          originalSubtotal: fromCents(fullEval.originalSubtotalCents),
          freightDiscountAmount: fromCents(
            fullEval.freightDiscountCents + activeShippingOption.discountCents
          ),
          totalSaved: fromCents(fullEval.totalSavedCents),
          internalNotes: `Pagamento: ${activeMethod.displayName} • Entrega: ${activeShippingOption.methodName}${
            fullEval.appliedCoupon
              ? ` • Cupom: ${fullEval.appliedCoupon.code}`
              : ''
          } (Demo).`,
        },
        'Checkout Loja'
      );

      if (
        fullEval.appliedCoupon ||
        fullEval.appliedCampaignNames.length > 0 ||
        orderLevelDiscountCents > 0
      ) {
        CouponService.recordOrderUsage({
          coupon: fullEval.appliedCoupon ?? undefined,
          campaignName: fullEval.appliedCampaignNames[0],
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerId: order.customerId,
          customerNameSnapshot: order.customerNameSnapshot,
          originalAmountCents: fullEval.originalSubtotalCents,
          discountAmountCents:
            fullEval.itemPromosDiscountCents + orderLevelDiscountCents,
          freightDiscountCents: fullEval.freightDiscountCents,
          finalAmountCents: displayedTotalCents,
          orderStatus: order.orderStatus,
          isPendingOrder: true,
        });
      }

      const tx = PaymentService.createTransactionForOrder({
        order,
        methodCode: activeMethod.code,
        installmentsCount:
          activeMethod.code === 'credit_card' ? selectedInstallments : 1,
        initialStatus: 'Aguardando pagamento',
        discountCents: orderLevelDiscountCents,
        surchargeCents: assemblyCents,
        chargedAmountCents: displayedTotalCents,
        actor: 'Checkout Loja Virtual',
      });

      const shipment = ShippingService.createShipmentFromOrder({
        order,
        methodId: activeShippingOption.methodId,
        estimatedDate: activeShippingOption.estimatedDateIso,
        freightChargedCents: effectiveFreightCents,
        freightDiscountCents:
          activeShippingOption.discountCents + fullEval.freightDiscountCents,
        assemblyCostCents: assemblyCents,
        selectedAssemblyServiceNames: selectedAssemblies.map((s) => s.name),
        actor: 'Checkout Loja Virtual',
      });

      const allNumericBackendIds = fullEval.evaluatedItems.every((ei) =>
        /^\d+$/.test(ei.product.id)
      );
      if (allNumericBackendIds) {
        try {
          const backendCust = await BackendCustomersApi.create({
            name: customerName.trim(),
            email: customerEmail.trim(),
            phone: customerPhone,
            whatsapp: customerPhone,
            document: customerDocument.trim() || undefined,
            person_type: 'PF',
          });
          await BackendOrdersApi.create(
            {
              customer_id: Number(backendCust.id),
              delivery_type: activeShippingOption.orderDeliveryType,
              payment_method_code: activeMethod.code,
              coupon_code: fullEval.appliedCoupon?.code,
              sales_origin: 'Loja virtual',
              delivery_address: deliveryAddressObj
                ? {
                    zip_code: deliveryAddressObj.zipCode,
                    street: deliveryAddressObj.street,
                    city: deliveryAddressObj.city,
                    state: deliveryAddressObj.state,
                  }
                : undefined,
              items: fullEval.evaluatedItems.map((ei) => ({
                product_id: Number(ei.product.id),
                quantity: ei.quantity,
              })),
            },
            `chk-${order.orderNumber}`
          );
        } catch {
          // Modo offline/demo local preservado quando API estiver indisponível ou cliente já existir sem token admin
        }
      }

      setCreatedOrder(order);
      setCreatedTxId(tx.id);
      setCreatedTrackingCode(shipment.trackingCode);
      clearCart();
      showToast(
        `Pedido ${order.orderNumber}, pagamento e entrega ${shipment.deliveryCode} registrados!`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Não foi possível finalizar o pedido demonstrativo.',
        'error'
      );
    }
  }

  if (createdOrder && liveTx) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div className="bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm text-center space-y-2">
          <CheckCircle2 size={46} className="text-brand-800 mx-auto" />
          <h1 className="text-2xl font-extrabold text-brand-950">
            Pedido {createdOrder.orderNumber} Registrado!
          </h1>
          <p className="text-xs sm:text-sm text-stone-600">
            Transação <strong>{liveTx.transactionCode}</strong> • Entrega:{' '}
            <strong>{createdOrder.deliveryType}</strong>
            {createdTrackingCode ? ` (${createdTrackingCode})` : ''}
          </p>
          {createdOrder.totalSaved && createdOrder.totalSaved > 0 && (
            <p className="text-xs font-bold text-emerald-700">
              Economia total aplicada: {formatCentsBRL(Math.round(createdOrder.totalSaved * 100))}
            </p>
          )}
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 inline-block">
            Ambiente demonstrativo: nenhuma cobrança ou envio real efetuado.
          </p>
        </div>

        {liveTx.methodCode === 'pix' && liveTx.pixDemo && (
          <PixPayment
            grossAmountCents={liveTx.grossAmountCents}
            discountCents={liveTx.discountCents}
            finalAmountCents={liveTx.chargedAmountCents}
            copyPasteCode={liveTx.pixDemo.copyPasteCode}
            expiresAt={liveTx.pixDemo.expiresAt}
            instructions={
              activeMethod?.instructions ??
              'Código Pix demonstrativo sem validade bancária.'
            }
            status={liveTx.status}
            showSimulatorControls={Boolean(settings?.simulatorEnabled)}
            onSimulateStatus={(outcome) =>
              simulateOutcome.mutate(
                { txId: liveTx.id, outcome },
                {
                  onSuccess: (updated) => {
                    showToast(
                      `Simulação aplicada: ${updated.status}`,
                      'info'
                    );
                  },
                  onError: (err) => {
                    showToast(
                      err instanceof Error ? err.message : 'Erro ao simular',
                      'error'
                    );
                  },
                }
              )
            }
          />
        )}

        {liveTx.methodCode === 'boleto' && liveTx.boletoDemo && (
          <BoletoPayment
            amountCents={liveTx.chargedAmountCents}
            dueDate={liveTx.boletoDemo.dueDate}
            digitableLine={liveTx.boletoDemo.digitableLine}
            instructions={liveTx.boletoDemo.instructions}
            status={liveTx.status}
            orderNumber={liveTx.orderNumber}
            customerName={liveTx.customerNameSnapshot}
          />
        )}

        {liveTx.methodCode !== 'pix' && liveTx.methodCode !== 'boleto' && (
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-2 text-sm text-stone-700">
            <p className="font-bold text-brand-950">
              Forma selecionada: {liveTx.methodLabel} (
              {liveTx.installmentsCount}x de{' '}
              {formatCentsBRL(liveTx.installmentValueCents)})
            </p>
            <p className="text-xs text-stone-500">
              {activeMethod?.instructions}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to={`/rastreio/${encodeURIComponent(createdOrder.orderNumber)}`}
            className="px-6 py-3 rounded-full bg-brand-900 text-white text-xs font-bold"
          >
            Rastrear Entrega Demonstrativa
          </Link>
          <Link
            to="/minha-conta/pedidos"
            className="px-6 py-3 rounded-full bg-cream-100 text-brand-950 text-xs font-bold"
          >
            Ver Meus Pedidos
          </Link>
          <Link
            to="/"
            className="px-6 py-3 rounded-full border border-stone-200 text-stone-700 text-xs font-bold"
          >
            Voltar para a Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-900">
            Finalizar Compra
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Promoções, cupom, entrega, montagem e pagamento sincronizados em
            tempo real.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
          {settings?.demoModeLabel ?? 'Checkout Demonstrativo'}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        <div className="lg:col-span-7 space-y-6">
          {fullEval.progressiveNextTierHint && (
            <ProgressiveDiscountBanner
              hint={fullEval.progressiveNextTierHint}
              currentSavedCents={fullEval.progressiveDiscountCents}
            />
          )}

          {/* Dados e Endereço */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-brand-900 font-bold text-base">
              <Lock size={18} />
              <span>Dados para Entrega</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <input
                required
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nome completo *"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
              <input
                required
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="E-mail *"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
              <input
                required
                type="text"
                value={customerDocument}
                onChange={(e) => setCustomerDocument(e.target.value)}
                placeholder="CPF / CNPJ (demonstrativo)"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
              <input
                required
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="WhatsApp *"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                type="text"
                value={zipCode}
                onChange={(e) => {
                  setZipCode(e.target.value);
                  updateShippingSelection({ cep: e.target.value });
                }}
                placeholder="CEP *"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
              <input
                required
                type="text"
                value={cityUf}
                onChange={(e) => setCityUf(e.target.value)}
                placeholder="Cidade / UF *"
                className="w-full sm:col-span-2 px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
              {activeShippingOption?.requiresAddress && (
                <input
                  required
                  type="text"
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="Endereço completo e número *"
                  className="w-full sm:col-span-3 px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
                />
              )}
            </div>
          </div>

          {/* Modalidade de Entrega + Montagem */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-brand-900 font-bold text-base">
                <Truck size={18} />
                <span>Modalidade de Entrega</span>
              </div>
              {freightQuote?.matchedRegion && (
                <span className="text-[11px] font-semibold text-stone-500">
                  Região: {freightQuote.matchedRegion.name} (
                  {freightQuote.totalWeightKg} kg)
                </span>
              )}
            </div>

            {freightQuote && freightQuote.options.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {freightQuote.options.map((opt) => {
                  const isSel = activeShippingOption?.methodId === opt.methodId;
                  return (
                    <button
                      key={opt.methodId}
                      type="button"
                      onClick={() =>
                        updateShippingSelection({ methodId: opt.methodId })
                      }
                      className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isSel
                          ? 'border-brand-800 bg-brand-50/70 ring-2 ring-brand-900/10'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-brand-950">
                          {opt.methodName}
                        </span>
                        <span
                          className={`text-xs font-extrabold ${
                            opt.isFreeShipping
                              ? 'text-emerald-700'
                              : 'text-brand-900'
                          }`}
                        >
                          {opt.isFreeShipping
                            ? 'Grátis'
                            : formatCentsBRL(opt.priceCents)}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-1">
                        Prazo estimado: {opt.minDays} a {opt.maxDays} dias úteis
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-stone-500">
                Adicione itens ao carrinho para visualizar as modalidades
                compatíveis.
              </p>
            )}

            {freightQuote &&
              freightQuote.eligibleAssemblyServices.length > 0 && (
                <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200 space-y-2 text-xs">
                  <p className="font-bold text-brand-950 flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-brand-900" />
                    Serviços opcionais de montagem e instalação
                  </p>
                  {freightQuote.eligibleAssemblyServices.map((svc) => (
                    <label
                      key={svc.id}
                      className="flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={shippingSelection.selectedAssemblyIds.includes(
                            svc.id
                          )}
                          onChange={() => toggleAssembly(svc.id)}
                        />
                        <span>
                          <strong>{svc.name}</strong> — {svc.description}
                        </span>
                      </span>
                      <strong className="text-brand-900 shrink-0">
                        +{formatCentsBRL(svc.priceCents)}
                      </strong>
                    </label>
                  ))}
                </div>
              )}
          </div>

          {/* Formas de Pagamento Dinâmicas */}
          <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-brand-900 font-bold text-base">
                <CreditCard size={18} />
                <span>Forma de Pagamento</span>
              </div>
              <span className="text-[11px] text-stone-400">
                {enabledMethods.length} opções ativas
              </span>
            </div>

            {enabledMethods.length === 0 ? (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Nenhuma forma de pagamento ativa para este valor no momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {enabledMethods.map((method) => {
                  const isSelected = activeMethod?.code === method.code;
                  const evalForMethod = DiscountService.evaluateCheckoutOrCart({
                    items: items.map((i) => ({
                      product: i.product,
                      quantity: i.quantity,
                    })),
                    couponCode: appliedCouponCode,
                    customer: currentCustomer,
                    paymentMethod: method.orderPaymentMethod,
                    paymentMethodConfig: method,
                    freightCents: baseFreightCents,
                    regionId: freightQuote?.matchedRegion?.id,
                  });
                  const previewFreight = Math.max(
                    0,
                    baseFreightCents - evalForMethod.freightDiscountCents
                  );
                  return (
                    <button
                      key={method.code}
                      type="button"
                      onClick={() => {
                        setSelectedMethodCode(method.code);
                        if (method.code !== 'credit_card') {
                          setSelectedInstallments(1);
                        }
                      }}
                      className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-brand-800 bg-brand-50/70 ring-2 ring-brand-900/10'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-brand-950">
                          {method.displayName}
                        </span>
                        {method.discountPercent > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            -{method.discountPercent}% OFF
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500 mt-1 line-clamp-2">
                        {method.description}
                      </p>
                      {items.length > 0 && (
                        <p className="text-xs font-extrabold text-brand-900 mt-2">
                          {formatCentsBRL(
                            evalForMethod.finalPayableBeforeFreightCents +
                              previewFreight +
                              assemblyCents
                          )}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {activeMethod?.code === 'credit_card' && settings && (
              <CreditCardPayment
                amountCents={preInstallmentTotalCents}
                installmentConfig={settings.installmentConfig}
                selectedInstallments={selectedInstallments}
                onSelectInstallments={setSelectedInstallments}
                instructions={activeMethod.instructions}
              />
            )}

            {activeMethod && activeMethod.code !== 'credit_card' && (
              <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200/80 text-xs text-stone-600 flex items-start gap-2">
                <Info className="w-4 h-4 text-brand-900 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-brand-950 block">
                    Instruções — {activeMethod.displayName}
                  </strong>
                  <p className="mt-0.5">{activeMethod.instructions}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Resumo Lateral */}
        <aside className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 h-fit space-y-4 sticky top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-brand-900" />
              Resumo da Compra
            </h2>
            <span className="text-xs text-stone-500">
              {items.reduce((a, i) => a + i.quantity, 0)} item(ns)
            </span>
          </div>

          <CouponInput
            appliedCode={appliedCouponCode}
            appliedCoupon={fullEval.appliedCoupon}
            discountCents={fullEval.couponDiscountCents}
            freeShippingGranted={fullEval.couponFreeShippingGranted}
            rejectionReason={fullEval.couponRejectionReason}
            onApplyCode={applyCouponCode}
            onRemoveCode={clearCouponCode}
          />

          <div className="space-y-2.5 text-sm max-h-52 overflow-y-auto border-b border-stone-100 pb-4">
            {fullEval.evaluatedItems.length === 0 ? (
              <p className="text-stone-500 text-xs">Nenhum item no carrinho.</p>
            ) : (
              fullEval.evaluatedItems.map(
                ({ product, quantity, subtotalCents }) => (
                  <div key={product.id} className="flex justify-between gap-2">
                    <span className="text-stone-700 truncate">
                      {quantity}x {product.name}
                    </span>
                    <span className="font-semibold text-stone-900 shrink-0">
                      {formatCentsBRL(subtotalCents)}
                    </span>
                  </div>
                )
              )
            )}
          </div>

          <div className="space-y-2 text-xs text-stone-600">
            <div className="flex justify-between">
              <span>Subtotal dos produtos</span>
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
            {fullEval.methodDiscountCents > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Desconto ({activeMethod?.displayName})</span>
                <span>-{formatCentsBRL(fullEval.methodDiscountCents)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>
                Frete ({activeShippingOption?.methodName || 'Entrega'})
              </span>
              <span
                className={
                  effectiveFreightCents === 0
                    ? 'text-emerald-700 font-semibold'
                    : ''
                }
              >
                {effectiveFreightCents === 0
                  ? 'Grátis'
                  : formatCentsBRL(effectiveFreightCents)}
              </span>
            </div>
            {assemblyCents > 0 && (
              <div className="flex justify-between">
                <span>Montagem / Instalação</span>
                <span>+{formatCentsBRL(assemblyCents)}</span>
              </div>
            )}
            {cardFinalOption && cardFinalOption.interestCents > 0 && (
              <div className="flex justify-between">
                <span>Juros do parcelamento ({cardFinalOption.installments}x)</span>
                <span>+{formatCentsBRL(cardFinalOption.interestCents)}</span>
              </div>
            )}
          </div>

          <div className="border-t border-stone-200 pt-4 flex justify-between items-baseline">
            <span className="font-bold text-stone-900">Total Final</span>
            <div className="text-right">
              <span className="text-2xl font-extrabold text-brand-900 block">
                {formatCentsBRL(displayedTotalCents)}
              </span>
              {cardFinalOption && (
                <span className="text-[11px] text-stone-500">
                  {cardFinalOption.installments}x de{' '}
                  {formatCentsBRL(cardFinalOption.installmentCents)}
                </span>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={
              items.length === 0 || !activeMethod || !activeShippingOption
            }
            className="w-full py-3.5 px-6 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:bg-stone-300 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            Confirmar Pedido (Ambiente Demo)
          </button>

          <p className="text-[11px] text-stone-400 flex items-center justify-center gap-1.5 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            Cupons, pagamento e frete definitivos serão validados pelo backend
            Laravel.
          </p>

          {/* Consulta via WhatsApp sem criar pedido e preservando o carrinho */}
          <div className="pt-3 border-t border-stone-100 space-y-2">
            <p className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-[#25d366]" />
              Dúvidas antes de finalizar? Fale no WhatsApp
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {[
                'condições de pagamento',
                'prazos e entrega',
                'dúvidas sobre produtos',
                'atendimento pessoal',
              ].map((topic) => (
                <a
                  key={topic}
                  href={WhatsAppService.buildCheckoutWhatsAppUrl({
                    topicLabel: topic,
                    itemsCount: items.reduce((acc, i) => acc + i.quantity, 0),
                    cartTotalText: formatCentsBRL(displayedTotalCents),
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-900 font-semibold hover:bg-emerald-100 transition-colors text-center"
                >
                  {topic.charAt(0).toUpperCase() + topic.slice(1)}
                </a>
              ))}
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
