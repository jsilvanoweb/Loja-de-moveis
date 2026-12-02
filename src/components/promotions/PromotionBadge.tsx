import { Flame, Tag } from 'lucide-react';

interface PromotionBadgeProps {
  label: string;
  isFlashSale?: boolean;
}

export function PromotionBadge({
  label,
  isFlashSale = false,
}: PromotionBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shadow-xs ${
        isFlashSale
          ? 'bg-amber-500 text-brand-950'
          : 'bg-brand-900/90 text-gold-400'
      }`}
    >
      {isFlashSale ? (
        <Flame className="w-3 h-3 fill-brand-950" />
      ) : (
        <Tag className="w-3 h-3" />
      )}
      {label}
    </span>
  );
}
