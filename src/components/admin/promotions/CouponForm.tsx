import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Wand2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ORDER_MODULE_CONFIG } from '../../../data/orderConfig';
import {
  COUPON_STATUS_LABELS,
  CUSTOMER_ELIGIBILITY_LABELS,
  DISCOUNT_KIND_LABELS,
} from '../../../data/promotionConfig';
import { CouponService } from '../../../services/couponService';
import { categoryRepository } from '../../../services/categoryRepository';
import { fromCents, toCents } from '../../../services/installmentCalculator';
import { productRepository } from '../../../services/productRepository';
import type { PaymentMethod } from '../../../types/order';
import type {
  Coupon,
  CouponStatus,
  CustomerEligibilityGroup,
  DiscountKind,
} from '../../../types/promotion';

interface CouponFormProps {
  initial?: Coupon | null;
  onSave: (
    payload: Omit<
      Coupon,
      'id' | 'usageCount' | 'reservedCount' | 'createdAt'
    > & { id?: string }
  ) => void;
  onCancel: () => void;
}

export function CouponForm({ initial, onSave, onCancel }: CouponFormProps) {
  const { data: products = [] } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => productRepository.getAll(),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => categoryRepository.getAll(),
  });

  const [internalName, setInternalName] = useState(
    initial?.internalName ?? ''
  );
  const [code, setCode] = useState(initial?.code ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [discountKind, setDiscountKind] = useState<DiscountKind>(
    initial?.discountKind ?? 'percentage'
  );
  const [discountValueInput, setDiscountValueInput] = useState(() => {
    if (!initial) return '10';
    return initial.discountKind === 'fixed'
      ? String(fromCents(initial.discountValue))
      : String(initial.discountValue);
  });
  const [minOrderReais, setMinOrderReais] = useState(() =>
    initial ? String(fromCents(initial.minOrderCents)) : '0'
  );
  const [maxDiscountReais, setMaxDiscountReais] = useState(() =>
    initial?.maxDiscountCents ? String(fromCents(initial.maxDiscountCents)) : ''
  );
  const [startDate, setStartDate] = useState(
    initial?.startDate ?? new Date().toISOString().slice(0, 10)
  );
  const [startTime, setStartTime] = useState(initial?.startTime ?? '00:00');
  const [endDate, setEndDate] = useState(initial?.endDate ?? '2027-12-31');
  const [endTime, setEndTime] = useState(initial?.endTime ?? '23:59');
  const [totalLimit, setTotalLimit] = useState(
    initial?.totalUsageLimit ? String(initial.totalUsageLimit) : ''
  );
  const [perCustLimit, setPerCustLimit] = useState(
    initial?.perCustomerLimit ? String(initial.perCustomerLimit) : ''
  );
  const [productIds, setProductIds] = useState<string[]>(
    initial?.productIds ?? []
  );
  const [categorySlugs, setCategorySlugs] = useState<string[]>(
    initial?.categorySlugs ?? []
  );
  const [customerEligibility, setCustomerEligibility] =
    useState<CustomerEligibilityGroup>(
      initial?.customerEligibility ?? 'all'
    );
  const [allowedPayments, setAllowedPayments] = useState<PaymentMethod[]>(
    initial?.allowedPaymentMethods ?? []
  );
  const [allowAccumulation, setAllowAccumulation] = useState(
    initial?.allowAccumulation ?? true
  );
  const [status, setStatus] = useState<CouponStatus>(
    initial?.status ?? 'active'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal =
      discountKind === 'fixed'
        ? toCents(Number(discountValueInput) || 0)
        : Number(discountValueInput) || 0;

    onSave({
      id: initial?.id,
      internalName: internalName.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim(),
      discountKind,
      discountValue: numericVal,
      minOrderCents: toCents(Number(minOrderReais) || 0),
      maxDiscountCents: maxDiscountReais
        ? toCents(Number(maxDiscountReais) || 0)
        : null,
      startDate,
      startTime,
      endDate,
      endTime,
      totalUsageLimit: totalLimit ? Math.max(1, Number(totalLimit)) : null,
      perCustomerLimit: perCustLimit ? Math.max(1, Number(perCustLimit)) : null,
      productIds,
      categorySlugs,
      customerEligibility,
      eligibleCustomerIds: initial?.eligibleCustomerIds ?? [],
      eligibleTagIds: initial?.eligibleTagIds ?? [],
      allowedPaymentMethods: allowedPayments,
      allowedRegionIds: initial?.allowedRegionIds ?? [],
      allowAccumulation,
      status,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 space-y-5 shadow-xs text-xs"
    >
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-3 rounded-xl border border-stone-200 font-bold inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>
          <h3 className="text-base font-extrabold text-brand-950">
            {initial ? `Editar Cupom: ${initial.code}` : 'Cadastrar Novo Cupom'}
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Nome interno *
          </label>
          <input
            required
            value={internalName}
            onChange={(e) => setInternalName(e.target.value)}
            placeholder="Ex.: Cupom Boas-vindas"
            className="w-full h-10 px-3 rounded-xl border border-stone-200"
          />
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Código do cupom *
          </label>
          <div className="flex gap-1.5">
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="EX: BEMVINDO10"
              className="flex-1 h-10 px-3 rounded-xl border border-stone-200 font-mono font-extrabold uppercase"
            />
            <button
              type="button"
              onClick={() => setCode(CouponService.generateRandomCode())}
              title="Gerar código automático"
              className="h-10 px-3 rounded-xl bg-cream-100 hover:bg-cream-200 text-brand-950 font-bold inline-flex items-center gap-1"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Gerar
            </button>
          </div>
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as CouponStatus)}
            className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white font-semibold"
          >
            {(['active', 'scheduled', 'paused', 'ended'] as CouponStatus[]).map(
              (st) => (
                <option key={st} value={st}>
                  {COUPON_STATUS_LABELS[st]}
                </option>
              )
            )}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block font-bold text-stone-700 mb-1">
            Descrição comercial
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: 10% de desconto na primeira compra acima de R$ 500."
            className="w-full h-10 px-3 rounded-xl border border-stone-200"
          />
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Tipo de desconto
          </label>
          <select
            value={discountKind}
            onChange={(e) => setDiscountKind(e.target.value as DiscountKind)}
            className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white font-semibold"
          >
            {Object.entries(DISCOUNT_KIND_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Valor do desconto ({discountKind === 'fixed' ? 'R$' : '%'})
          </label>
          <input
            type="number"
            step="0.01"
            min={0}
            value={discountValueInput}
            onChange={(e) => setDiscountValueInput(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-stone-200 font-bold"
          />
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Elegibilidade de cliente
          </label>
          <select
            value={customerEligibility}
            onChange={(e) =>
              setCustomerEligibility(e.target.value as CustomerEligibilityGroup)
            }
            className="w-full h-10 px-3 rounded-xl border border-stone-200 bg-white font-semibold"
          >
            {Object.entries(CUSTOMER_ELIGIBILITY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Compra mínima (R$)
          </label>
          <input
            type="number"
            step="0.01"
            min={0}
            value={minOrderReais}
            onChange={(e) => setMinOrderReais(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-stone-200"
          />
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Teto máximo desconto (R$, opcional)
          </label>
          <input
            type="number"
            step="0.01"
            min={0}
            value={maxDiscountReais}
            onChange={(e) => setMaxDiscountReais(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-stone-200"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Limite total
            </label>
            <input
              type="number"
              min={1}
              value={totalLimit}
              onChange={(e) => setTotalLimit(e.target.value)}
              placeholder="Ilimitado"
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Por cliente
            </label>
            <input
              type="number"
              min={1}
              value={perCustLimit}
              onChange={(e) => setPerCustLimit(e.target.value)}
              placeholder="Ilimitado"
              className="w-full h-10 px-3 rounded-xl border border-stone-200"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Data início
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-10 px-2 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700 mb-1">Hora</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full h-10 px-2 rounded-xl border border-stone-200"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Data término
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full h-10 px-2 rounded-xl border border-stone-200"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700 mb-1">Hora</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full h-10 px-2 rounded-xl border border-stone-200"
            />
          </div>
        </div>

        <div className="flex items-end">
          <label className="flex items-center gap-2 font-bold text-brand-950 h-10">
            <input
              type="checkbox"
              checked={allowAccumulation}
              onChange={(e) => setAllowAccumulation(e.target.checked)}
            />
            Permitir acumular com outras promoções
          </label>
        </div>
      </div>

      {/* Escopo Opcional: Categorias / Produtos / Pagamentos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-stone-100">
        <div>
          <p className="font-bold text-stone-700 mb-1.5">
            Categorias participantes (vazio = todas)
          </p>
          <div className="max-h-32 overflow-y-auto space-y-1 border border-stone-200 rounded-xl p-2.5">
            {categories.map((cat) => (
              <label key={cat.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={categorySlugs.includes(cat.slug)}
                  onChange={(e) =>
                    setCategorySlugs((prev) =>
                      e.target.checked
                        ? [...prev, cat.slug]
                        : prev.filter((s) => s !== cat.slug)
                    )
                  }
                />
                <span>{cat.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="font-bold text-stone-700 mb-1.5">
            Produtos participantes (vazio = todos)
          </p>
          <div className="max-h-32 overflow-y-auto space-y-1 border border-stone-200 rounded-xl p-2.5">
            {products.map((prod) => (
              <label key={prod.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={productIds.includes(prod.id)}
                  onChange={(e) =>
                    setProductIds((prev) =>
                      e.target.checked
                        ? [...prev, prod.id]
                        : prev.filter((id) => id !== prod.id)
                    )
                  }
                />
                <span className="truncate">{prod.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="font-bold text-stone-700 mb-1.5">
            Formas de pagamento permitidas (vazio = todas)
          </p>
          <div className="max-h-32 overflow-y-auto space-y-1 border border-stone-200 rounded-xl p-2.5">
            {ORDER_MODULE_CONFIG.paymentMethods.map((pm) => (
              <label key={pm} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={allowedPayments.includes(pm)}
                  onChange={(e) =>
                    setAllowedPayments((prev) =>
                      e.target.checked
                        ? [...prev, pm]
                        : prev.filter((m) => m !== pm)
                    )
                  }
                />
                <span>{pm}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 px-4 rounded-xl border border-stone-200 font-semibold text-stone-600"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="h-10 px-5 rounded-xl bg-brand-900 hover:bg-brand-950 text-white font-bold inline-flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4" />
          Salvar cupom
        </button>
      </div>
    </form>
  );
}
