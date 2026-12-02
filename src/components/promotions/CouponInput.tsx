import { useState } from 'react';
import { AlertCircle, CheckCircle2, Tag, X } from 'lucide-react';
import { formatCentsBRL } from '../../services/installmentCalculator';
import type { Coupon } from '../../types/promotion';

interface CouponInputProps {
  appliedCode: string;
  appliedCoupon: Coupon | null;
  discountCents: number;
  freeShippingGranted: boolean;
  rejectionReason: string | null;
  onApplyCode: (code: string) => void;
  onRemoveCode: () => void;
}

export function CouponInput({
  appliedCode,
  appliedCoupon,
  discountCents,
  freeShippingGranted,
  rejectionReason,
  onApplyCode,
  onRemoveCode,
}: CouponInputProps) {
  const [draft, setDraft] = useState(appliedCode);

  const handleApply = () => {
    if (!draft.trim()) return;
    onApplyCode(draft.trim().toUpperCase());
  };

  return (
    <div className="p-3.5 rounded-xl bg-cream-50 border border-stone-200 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-brand-950 inline-flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-brand-900" />
          Cupom de desconto
        </span>
        <span className="text-[10px] text-stone-400">
          Ex: BEMVINDO10, MEULAR20
        </span>
      </div>

      {appliedCoupon ? (
        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-emerald-900">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <div className="min-w-0">
              <p className="font-extrabold truncate">
                {appliedCoupon.code} aplicado!
              </p>
              <p className="text-[11px] text-emerald-800">
                {freeShippingGranted
                  ? 'Frete grátis concedido pelo cupom'
                  : `Economia de ${formatCentsBRL(discountCents)}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraft('');
              onRemoveCode();
            }}
            aria-label="Remover cupom"
            className="p-1 rounded-md hover:bg-emerald-100 text-emerald-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleApply();
              }
            }}
            placeholder="Digite o código do cupom"
            className="flex-1 h-9 px-3 rounded-lg border border-stone-200 bg-white font-bold uppercase text-brand-950"
          />
          <button
            type="button"
            onClick={handleApply}
            className="h-9 px-3.5 rounded-lg bg-brand-900 hover:bg-brand-950 text-white font-bold cursor-pointer"
          >
            Aplicar
          </button>
        </div>
      )}

      {rejectionReason && (
        <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-1.5 text-[11px]">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{rejectionReason}</span>
        </div>
      )}
    </div>
  );
}
