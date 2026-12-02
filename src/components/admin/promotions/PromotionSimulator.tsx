import { useMemo, useState } from 'react';
import { CheckCircle2, FlaskConical, XCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ORDER_MODULE_CONFIG } from '../../../data/orderConfig';
import { customerRepository } from '../../../services/customerRepository';
import { DiscountService } from '../../../services/discountService';
import { formatCentsBRL } from '../../../services/installmentCalculator';
import { PaymentService } from '../../../services/paymentService';
import { productRepository } from '../../../services/productRepository';
import type { PaymentMethod } from '../../../types/order';
import type { Coupon } from '../../../types/promotion';

interface PromotionSimulatorProps {
  coupons: Coupon[];
}

export function PromotionSimulator({ coupons }: PromotionSimulatorProps) {
  const { data: products = [] } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productRepository.getAll(),
  });
  const { data: customers = [] } = useQuery({
    queryKey: ['admin', 'customers'],
    queryFn: () => customerRepository.getAll(),
  });

  const [customerId, setCustomerId] = useState(() => customers[0]?.id ?? '');
  const [productId, setProductId] = useState(() => products[0]?.id ?? '');
  const [quantity, setQuantity] = useState(2);
  const [couponCode, setCouponCode] = useState('BEMVINDO10');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Pix');
  const [simDateTime, setSimDateTime] = useState(() =>
    new Date().toISOString().slice(0, 16)
  );

  const selectedProduct =
    products.find((p) => p.id === productId) ?? products[0];
  const selectedCustomer = customers.find((c) => c.id === customerId) ?? null;
  const paymentMethodCfg = PaymentService.getMethods().find(
    (m) => m.orderPaymentMethod === paymentMethod
  );

  const result = useMemo(() => {
    if (!selectedProduct) return null;
    return DiscountService.evaluateCheckoutOrCart({
      items: [{ product: selectedProduct, quantity }],
      couponCode,
      customer: selectedCustomer,
      paymentMethod,
      paymentMethodConfig: paymentMethodCfg,
      freightCents: 6900,
      refDateTime: simDateTime,
    });
  }, [
    selectedProduct,
    quantity,
    couponCode,
    selectedCustomer,
    paymentMethod,
    paymentMethodCfg,
    simDateTime,
  ]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 text-xs">
      <div className="xl:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3.5 shadow-xs">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-amber-700" />
          <div>
            <h3 className="text-sm font-extrabold text-brand-950">
              Simulador de Promoções (Sem Impacto em Pedidos)
            </h3>
            <p className="text-stone-500">
              Não cria pedidos, não consome cupons e não altera estoque.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Cliente demonstrativo
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white"
            >
              <option value="">-- Visitante não logado --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.ordersCount} pedidos • {c.personType})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block font-bold text-stone-700 mb-1">
                Produto
              </label>
              <select
                value={selectedProduct?.id ?? ''}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-700 mb-1">Qtd.</label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) =>
                  setQuantity(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-full h-9 px-3 rounded-xl border border-stone-200 font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Cupom
              </label>
              <select
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white font-mono"
              >
                <option value="">Sem cupom</option>
                {coupons.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Forma pagamento
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
                className="w-full h-9 px-3 rounded-xl border border-stone-200 bg-white"
              >
                {ORDER_MODULE_CONFIG.paymentMethods.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Data e horário simulados
            </label>
            <input
              type="datetime-local"
              value={simDateTime}
              onChange={(e) => setSimDateTime(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-stone-200"
            />
          </div>
        </div>
      </div>

      {/* Resultado */}
      <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4 shadow-xs">
        {result && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-cream-50 border border-stone-200">
                <span className="text-stone-400 block">Valor original</span>
                <strong className="text-base text-brand-950">
                  {formatCentsBRL(result.originalSubtotalCents)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-emerald-700 block">Economia total</span>
                <strong className="text-base text-emerald-800">
                  -{formatCentsBRL(result.totalSavedCents)}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-brand-950 text-white">
                <span className="text-white/70 block">Valor final</span>
                <strong className="text-base text-gold-400">
                  {formatCentsBRL(result.finalPayableBeforeFreightCents)}
                </strong>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-bold text-emerald-800">
                Regras Aplicadas ({result.appliedRules.length})
              </p>
              {result.appliedRules.length === 0 ? (
                <p className="text-stone-400">Nenhum desconto aplicado.</p>
              ) : (
                result.appliedRules.map((ar) => (
                  <div
                    key={ar.name}
                    className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      {ar.name}
                    </span>
                    <strong className="text-emerald-800">
                      -{formatCentsBRL(ar.savedCents)}
                    </strong>
                  </div>
                ))
              )}
            </div>

            {result.rejectedRules.length > 0 && (
              <div className="space-y-2">
                <p className="font-bold text-rose-700">
                  Regras Rejeitadas ({result.rejectedRules.length})
                </p>
                {result.rejectedRules.map((rr) => (
                  <div
                    key={rr.name}
                    className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-800"
                  >
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>{rr.name}:</strong> {rr.reason}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
