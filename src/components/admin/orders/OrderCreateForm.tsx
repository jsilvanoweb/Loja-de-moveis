import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  PackagePlus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ORDER_MODULE_CONFIG,
  ORDER_STATUS_LIST,
  PAYMENT_STATUS_LIST,
} from '../../../data/orderConfig';
import { useToast } from '../../../contexts/ToastContext';
import { customerRepository } from '../../../services/customerRepository';
import { productRepository } from '../../../services/productRepository';
import type { Product } from '../../../types';
import type { CustomerAddress, PersonType } from '../../../types/customer';
import type {
  CreateOrderPayload,
  DeliveryType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  SalesOrigin,
} from '../../../types/order';
import { formatCurrencyBRL } from '../../../utils/formatters';

interface OrderCreateFormProps {
  isSubmitting: boolean;
  onSubmit: (payload: CreateOrderPayload) => void;
  onCancel: () => void;
}

interface DraftOrderItem {
  key: string;
  productId: string;
  variationId?: string;
  productName: string;
  productSku: string;
  productImage: string;
  variationLabel?: string;
  unitPrice: number;
  maxStock: number;
  quantity: number;
}

export function OrderCreateForm({
  isSubmitting,
  onSubmit,
  onCancel,
}: OrderCreateFormProps) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: customers = [] } = useQuery({
    queryKey: ['admin', 'customers'],
    queryFn: () => customerRepository.getAll(),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productRepository.getAll(),
  });

  // Seção Cliente
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    () => customers[0]?.id ?? ''
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showQuickCustomer, setShowQuickCustomer] = useState(false);

  // Cadastro rápido inline de cliente (sem perder rascunho)
  const [qcPersonType, setQcPersonType] = useState<PersonType>('PF');
  const [qcName, setQcName] = useState('');
  const [qcDocument, setQcDocument] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcEmail, setQcEmail] = useState('');
  const [qcZip, setQcZip] = useState('');
  const [qcStreet, setQcStreet] = useState('');
  const [qcNumber, setQcNumber] = useState('');
  const [qcNeighborhood, setQcNeighborhood] = useState('');
  const [qcCity, setQcCity] = useState('');
  const [qcState, setQcState] = useState('SP');

  // Seção Produtos
  const [productSearch, setProductSearch] = useState('');
  const [pickedProductId, setPickedProductId] = useState('');
  const [pickedVariationId, setPickedVariationId] = useState('');
  const [pickedQty, setPickedQty] = useState(1);
  const [items, setItems] = useState<DraftOrderItem[]>([]);

  // Valores
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [shippingFee, setShippingFee] = useState(0);
  const [surcharges, setSurcharges] = useState(0);

  // Pagamento, Entrega e Origem
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');
  const [paymentStatus, setPaymentStatus] =
    useState<PaymentStatus>('Pendente');
  const [orderStatus, setOrderStatus] = useState<OrderStatus>(
    'Aguardando pagamento'
  );
  const [deliveryType, setDeliveryType] =
    useState<DeliveryType>('Entrega própria');
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [salesOrigin, setSalesOrigin] = useState<SalesOrigin>(
    'Venda manual pelo painel'
  );
  const [internalNotes, setInternalNotes] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.document.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId),
    [customers, selectedCustomerId]
  );

  const resolvedAddress: CustomerAddress | null = useMemo(() => {
    if (deliveryType === 'Retirada na loja') return null;
    if (!selectedCustomer || selectedCustomer.addresses.length === 0) {
      return null;
    }
    return (
      selectedCustomer.addresses.find((a) => a.id === selectedAddressId) ??
      selectedCustomer.addresses.find((a) => a.isDelivery) ??
      selectedCustomer.addresses[0]
    );
  }, [deliveryType, selectedCustomer, selectedAddressId]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (p.status === 'inactive') return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    });
  }, [products, productSearch]);

  const pickedProduct: Product | undefined = useMemo(
    () => products.find((p) => p.id === pickedProductId),
    [products, pickedProductId]
  );

  const pickedVariation = useMemo(() => {
    if (!pickedProduct || pickedProduct.variations.length === 0) return undefined;
    return (
      pickedProduct.variations.find((v) => v.id === pickedVariationId) ??
      pickedProduct.variations[0]
    );
  }, [pickedProduct, pickedVariationId]);

  const availableStockForPick = useMemo(() => {
    if (!pickedProduct) return 0;
    if (pickedProduct.variations.length > 0) {
      return pickedVariation?.stock ?? 0;
    }
    return pickedProduct.stockQuantity;
  }, [pickedProduct, pickedVariation]);

  const unitPriceForPick = useMemo(() => {
    if (!pickedProduct) return 0;
    return (
      pickedVariation?.price ?? pickedProduct.promoPrice ?? pickedProduct.price
    );
  }, [pickedProduct, pickedVariation]);

  const handleAddProduct = () => {
    if (!pickedProduct) {
      showToast('Selecione um produto primeiro.', 'warning');
      return;
    }
    if (pickedProduct.variations.length > 0 && !pickedVariation) {
      showToast('Selecione uma variação válida do produto.', 'warning');
      return;
    }
    if (!Number.isInteger(pickedQty) || pickedQty <= 0) {
      showToast('Informe uma quantidade válida (mínimo 1).', 'warning');
      return;
    }

    const key = `${pickedProduct.id}:${pickedVariation?.id ?? 'base'}`;
    const existingItem = items.find((i) => i.key === key);
    const totalRequested = (existingItem?.quantity ?? 0) + pickedQty;

    if (totalRequested > availableStockForPick) {
      showToast(
        `Estoque insuficiente para "${pickedProduct.name}". Disponível: ${availableStockForPick} un.`,
        'error'
      );
      return;
    }

    if (existingItem) {
      setItems((prev) =>
        prev.map((i) => (i.key === key ? { ...i, quantity: totalRequested } : i))
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          key,
          productId: pickedProduct.id,
          variationId: pickedVariation?.id,
          productName: pickedProduct.name,
          productSku: pickedVariation?.sku || pickedProduct.sku,
          productImage: pickedVariation?.image || pickedProduct.image,
          variationLabel: pickedVariation
            ? `${pickedVariation.type}: ${pickedVariation.name}`
            : undefined,
          unitPrice: unitPriceForPick,
          maxStock: availableStockForPick,
          quantity: pickedQty,
        },
      ]);
    }
    setPickedQty(1);
    showToast('Produto adicionado ao pedido.', 'success');
  };

  const handleCreateQuickCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = customerRepository.create(
        {
          personType: qcPersonType,
          name: qcName,
          document: qcDocument,
          status: 'active',
          phone: qcPhone,
          whatsapp: qcPhone,
          email: qcEmail,
          contactPreference: 'WhatsApp',
          origin: 'Pedido manual',
          internalNotes: 'Cadastrado rapidamente durante lançamento de pedido.',
          purchasePreferences: '',
          marketingOptIn: true,
          tagIds: [],
          addresses:
            qcStreet.trim() && qcCity.trim()
              ? [
                  {
                    id: `addr-qc-${Date.now()}`,
                    label: 'Principal',
                    zipCode: qcZip || '01001-000',
                    street: qcStreet,
                    number: qcNumber || 'S/N',
                    neighborhood: qcNeighborhood || 'Centro',
                    city: qcCity,
                    state: qcState || 'SP',
                    isPrimary: true,
                    isBilling: true,
                    isDelivery: true,
                  },
                ]
              : [],
        },
        'Administrador'
      );
      queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
      setSelectedCustomerId(created.id);
      if (created.addresses[0]) {
        setSelectedAddressId(created.addresses[0].id);
      }
      setShowQuickCustomer(false);
      setQcName('');
      setQcDocument('');
      setQcPhone('');
      setQcEmail('');
      setQcZip('');
      setQcStreet('');
      setQcNumber('');
      setQcNeighborhood('');
      setQcCity('');
      showToast(`Cliente "${created.name}" cadastrado e selecionado!`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao cadastrar cliente.',
        'error'
      );
    }
  };

  // Totais calculados
  const subtotal = Number(
    items.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0).toFixed(2)
  );
  const safeDiscountAmount = Math.max(0, Number(discountAmount) || 0);
  const safeDiscountPercent = Math.min(
    100,
    Math.max(0, Number(discountPercent) || 0)
  );
  const percentDiscountValue = Number(
    ((subtotal * safeDiscountPercent) / 100).toFixed(2)
  );
  const totalDiscount = Number(
    (safeDiscountAmount + percentDiscountValue).toFixed(2)
  );
  const safeShipping = Math.max(0, Number(shippingFee) || 0);
  const safeSurcharges = Math.max(0, Number(surcharges) || 0);
  const total = Number(
    (subtotal - totalDiscount + safeShipping + safeSurcharges).toFixed(2)
  );
  const isDiscountInvalid =
    totalDiscount > subtotal + safeShipping + safeSurcharges || total < 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) {
      showToast('Selecione ou cadastre um cliente.', 'error');
      return;
    }
    if (items.length === 0) {
      showToast('Adicione pelo menos 1 produto ao pedido.', 'error');
      return;
    }
    if (deliveryType !== 'Retirada na loja' && !resolvedAddress) {
      showToast(
        'Este cliente não possui endereço de entrega cadastrado. Selecione Retirada na loja ou cadastre o cliente com endereço.',
        'error'
      );
      return;
    }
    if (isDiscountInvalid) {
      showToast(
        'O desconto excede o valor permitido e gera total negativo.',
        'error'
      );
      return;
    }

    onSubmit({
      customerId: selectedCustomerId,
      deliveryType,
      deliveryAddress: resolvedAddress,
      estimatedDeliveryDate: estimatedDeliveryDate || undefined,
      deliveryNotes: deliveryNotes || undefined,
      items: items.map((i) => ({
        productId: i.productId,
        variationId: i.variationId,
        quantity: i.quantity,
      })),
      discountAmount: safeDiscountAmount,
      discountPercent: safeDiscountPercent,
      shippingFee: safeShipping,
      surcharges: safeSurcharges,
      paymentMethod,
      paymentStatus,
      orderStatus,
      salesOrigin,
      internalNotes,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 px-3.5 rounded-xl border border-stone-200 bg-white text-xs font-bold text-stone-700 hover:bg-stone-50 inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para pedidos
          </button>
          <div>
            <h2 className="text-lg font-extrabold text-brand-950">
              Novo Pedido Manual
            </h2>
            <p className="text-xs text-stone-500">
              Registre vendas por WhatsApp, loja física ou atendimento direto com
              baixa automática de estoque.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Coluna Principal (2/3) */}
        <div className="xl:col-span-2 space-y-6">
          {/* 1. Cliente */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-brand-900 text-white text-xs flex items-center justify-center">
                  1
                </span>
                Dados do Cliente
              </h3>
              <button
                type="button"
                onClick={() => setShowQuickCustomer(true)}
                className="h-8 px-3 rounded-lg bg-cream-100 hover:bg-cream-200 text-brand-950 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Cadastro rápido de cliente
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Filtrar clientes
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Nome, documento ou e-mail..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-stone-200 text-xs bg-cream-50/50"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Selecionar cliente *
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => {
                    setSelectedCustomerId(e.target.value);
                    setSelectedAddressId('');
                  }}
                  required
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold text-brand-950 bg-white"
                >
                  <option value="">-- Selecione um cliente --</option>
                  {filteredCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.document})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedCustomer && (
              <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200/80 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-stone-400 block text-[11px]">Nome</span>
                  <strong className="text-brand-950">
                    {selectedCustomer.name}
                  </strong>
                </div>
                <div>
                  <span className="text-stone-400 block text-[11px]">
                    WhatsApp / Telefone
                  </span>
                  <strong className="text-brand-950">
                    {selectedCustomer.whatsapp || selectedCustomer.phone}
                  </strong>
                </div>
                <div>
                  <span className="text-stone-400 block text-[11px]">E-mail</span>
                  <strong className="text-brand-950 truncate block">
                    {selectedCustomer.email}
                  </strong>
                </div>
              </div>
            )}
          </section>

          {/* 2. Produtos */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-brand-900 text-white text-xs flex items-center justify-center">
                2
              </span>
              Produtos do Pedido
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-cream-50 p-3.5 rounded-xl border border-stone-200/70">
              <div className="md:col-span-4">
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  Pesquisar produto/SKU
                </label>
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Sofá, Mesa, SKU..."
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs bg-white"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  Produto ({filteredProducts.length})
                </label>
                <select
                  value={pickedProductId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setPickedProductId(nextId);
                    const found = products.find((p) => p.id === nextId);
                    setPickedVariationId(found?.variations[0]?.id ?? '');
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold text-brand-950 bg-white"
                >
                  <option value="">-- Escolha um móvel --</option>
                  {filteredProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatCurrencyBRL(p.promoPrice ?? p.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  Qtd. {pickedProduct ? `(Est: ${availableStockForPick})` : ''}
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, availableStockForPick)}
                  value={pickedQty}
                  onChange={(e) =>
                    setPickedQty(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-bold text-center bg-white"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={handleAddProduct}
                  disabled={!pickedProduct || availableStockForPick <= 0}
                  className="w-full h-10 rounded-xl bg-brand-900 hover:bg-brand-950 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar
                </button>
              </div>

              {pickedProduct && pickedProduct.variations.length > 0 && (
                <div className="md:col-span-12">
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">
                    Variação disponível
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {pickedProduct.variations.map((v) => {
                      const active = pickedVariation?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setPickedVariationId(v.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-brand-900 text-white border-brand-900'
                              : 'bg-white text-stone-700 border-stone-200'
                          }`}
                        >
                          {v.type}: {v.name} — {formatCurrencyBRL(v.price)} (Est:{' '}
                          {v.stock})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {items.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-stone-200 rounded-xl text-xs text-stone-500">
                <PackagePlus className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                Nenhum item adicionado ainda. Escolha os produtos acima.
              </div>
            ) : (
              <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 bg-white"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.productImage}
                        alt={item.productName}
                        className="w-12 h-12 rounded-lg object-cover border border-stone-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-brand-950 truncate">
                          {item.productName}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          SKU: {item.productSku}
                          {item.variationLabel
                            ? ` • ${item.variationLabel}`
                            : ''}
                        </p>
                        <p className="text-[11px] text-emerald-700 font-semibold">
                          Unitário: {formatCurrencyBRL(item.unitPrice)} • Estoque:{' '}
                          {item.maxStock}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-auto">
                      <input
                        type="number"
                        min={1}
                        max={item.maxStock}
                        value={item.quantity}
                        onChange={(e) => {
                          const nextQty = Math.max(
                            1,
                            Math.min(
                              item.maxStock,
                              Number(e.target.value) || 1
                            )
                          );
                          setItems((prev) =>
                            prev.map((row) =>
                              row.key === item.key
                                ? { ...row, quantity: nextQty }
                                : row
                            )
                          );
                        }}
                        className="w-16 h-9 px-2 rounded-lg border border-stone-200 text-xs font-bold text-center"
                      />
                      <span className="text-xs font-extrabold text-brand-950 w-24 text-right">
                        {formatCurrencyBRL(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) =>
                            prev.filter((row) => row.key !== item.key)
                          )
                        }
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Remover item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Entrega e Origem */}
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-brand-900 text-white text-xs flex items-center justify-center">
                3
              </span>
              Entrega e Canal de Venda
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Modalidade de entrega
                </label>
                <select
                  value={deliveryType}
                  onChange={(e) =>
                    setDeliveryType(e.target.value as DeliveryType)
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold text-brand-950 bg-white"
                >
                  {ORDER_MODULE_CONFIG.deliveryTypes.map((dt) => (
                    <option key={dt} value={dt}>
                      {dt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Previsão de entrega
                </label>
                <input
                  type="date"
                  value={estimatedDeliveryDate}
                  onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Origem da venda
                </label>
                <select
                  value={salesOrigin}
                  onChange={(e) =>
                    setSalesOrigin(e.target.value as SalesOrigin)
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold text-brand-950 bg-white"
                >
                  {ORDER_MODULE_CONFIG.salesOrigins.map((orig) => (
                    <option key={orig} value={orig}>
                      {orig}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {deliveryType !== 'Retirada na loja' && selectedCustomer && (
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Endereço de entrega do cliente
                </label>
                {selectedCustomer.addresses.length > 0 ? (
                  <select
                    value={resolvedAddress?.id ?? ''}
                    onChange={(e) => setSelectedAddressId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs bg-white"
                  >
                    {selectedCustomer.addresses.map((addr) => (
                      <option key={addr.id} value={addr.id}>
                        {addr.label}: {addr.street}, {addr.number} —{' '}
                        {addr.neighborhood}, {addr.city}/{addr.state}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-rose-600 flex items-center gap-1.5 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                    <MapPin className="w-4 h-4 shrink-0" />
                    Cliente sem endereço cadastrado. Selecione Retirada na loja
                    ou cadastre um novo cliente com endereço.
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Observações de entrega
                </label>
                <input
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Ex.: Prédio sem elevador, entregar após 14h..."
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  Observações internas (equipe)
                </label>
                <input
                  type="text"
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Visível somente no painel administrativo..."
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Coluna Lateral Resumo Financeiro e Pagamento (1/3) */}
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-brand-950">
              Valores e Pagamento
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  Desconto (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={discountAmount}
                  onChange={(e) =>
                    setDiscountAmount(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  Desconto (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={discountPercent}
                  onChange={(e) =>
                    setDiscountPercent(
                      Math.min(100, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  Frete (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={shippingFee}
                  onChange={(e) =>
                    setShippingFee(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 mb-1">
                  Acréscimos (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={surcharges}
                  onChange={(e) =>
                    setSurcharges(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">
                Forma de pagamento
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold bg-white"
              >
                {ORDER_MODULE_CONFIG.paymentMethods.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">
                Status do pagamento (simulado)
              </label>
              <select
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as PaymentStatus)
                }
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold bg-white"
              >
                {PAYMENT_STATUS_LIST.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-stone-400 mt-1">
                Registro demonstrativo — gateway real será conectado na etapa de
                backend.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-600 mb-1">
                Situação inicial do pedido
              </label>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                className="w-full h-10 px-3 rounded-xl border border-stone-200 text-xs font-semibold bg-white"
              >
                {ORDER_STATUS_LIST.filter((s) => s !== 'Cancelado').map((os) => (
                  <option key={os} value={os}>
                    {os}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-brand-900 font-medium mt-1">
                {orderStatus === 'Aguardando pagamento'
                  ? 'Ação de estoque: reserva automática dos itens.'
                  : 'Ação de estoque: baixa imediata no saldo disponível.'}
              </p>
            </div>

            <div className="border-t border-stone-100 pt-4 space-y-2 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal produtos ({items.reduce((a, i) => a + i.quantity, 0)} un.)</span>
                <span>{formatCurrencyBRL(subtotal)}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Descontos aplicados</span>
                  <span>-{formatCurrencyBRL(totalDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Frete</span>
                <span>
                  {safeShipping > 0 ? formatCurrencyBRL(safeShipping) : 'Grátis'}
                </span>
              </div>
              {safeSurcharges > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Acréscimos</span>
                  <span>{formatCurrencyBRL(safeSurcharges)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-brand-950 border-t border-stone-200 pt-2.5">
                <span>Total final</span>
                <span>{formatCurrencyBRL(Math.max(0, total))}</span>
              </div>
            </div>

            {isDiscountInvalid && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  O desconto aplicado gera valor total negativo. Ajuste os valores.
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isDiscountInvalid || items.length === 0}
              className="w-full h-11 rounded-xl bg-brand-900 hover:bg-brand-950 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? 'Registrando pedido...' : 'Finalizar e salvar pedido'}
            </button>

            <div className="p-3 rounded-xl bg-cream-50 border border-stone-200/80 text-[11px] text-stone-500 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-brand-800 shrink-0" />
              <span>
                O cliente e os indicadores do painel serão sincronizados
                automaticamente.
              </span>
            </div>
          </section>
        </div>
      </form>

      {/* Modal Cadastro Rápido de Cliente */}
      {showQuickCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-stone-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-brand-950 text-white">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-gold-400" />
                <h3 className="text-sm font-bold">
                  Cadastro Rápido de Cliente
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickCustomer(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateQuickCustomer} className="p-5 space-y-3">
              <div className="flex gap-2">
                {(['PF', 'PJ'] as PersonType[]).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setQcPersonType(pt)}
                    className={`flex-1 h-9 rounded-xl text-xs font-bold border ${
                      qcPersonType === pt
                        ? 'bg-brand-900 text-white border-brand-900'
                        : 'bg-cream-50 text-stone-700 border-stone-200'
                    }`}
                  >
                    {pt === 'PF' ? 'Pessoa Física (CPF)' : 'Pessoa Jurídica (CNPJ)'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={qcName}
                  onChange={(e) => setQcName(e.target.value)}
                  placeholder="Nome completo / Razão social *"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  required
                  value={qcDocument}
                  onChange={(e) => setQcDocument(e.target.value)}
                  placeholder={qcPersonType === 'PF' ? 'CPF *' : 'CNPJ *'}
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  required
                  value={qcPhone}
                  onChange={(e) => setQcPhone(e.target.value)}
                  placeholder="WhatsApp / Telefone *"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="email"
                  required
                  value={qcEmail}
                  onChange={(e) => setQcEmail(e.target.value)}
                  placeholder="E-mail *"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={qcZip}
                  onChange={(e) => setQcZip(e.target.value)}
                  placeholder="CEP (opcional)"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  value={qcStreet}
                  onChange={(e) => setQcStreet(e.target.value)}
                  placeholder="Rua / Avenida"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  value={qcNumber}
                  onChange={(e) => setQcNumber(e.target.value)}
                  placeholder="Número"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  value={qcNeighborhood}
                  onChange={(e) => setQcNeighborhood(e.target.value)}
                  placeholder="Bairro"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  value={qcCity}
                  onChange={(e) => setQcCity(e.target.value)}
                  placeholder="Cidade"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
                <input
                  type="text"
                  maxLength={2}
                  value={qcState}
                  onChange={(e) => setQcState(e.target.value.toUpperCase())}
                  placeholder="UF"
                  className="h-10 px-3 rounded-xl border border-stone-200 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickCustomer(false)}
                  className="h-9 px-4 rounded-xl border border-stone-200 text-xs font-semibold text-stone-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-brand-900 text-white text-xs font-bold"
                >
                  Salvar e selecionar cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
