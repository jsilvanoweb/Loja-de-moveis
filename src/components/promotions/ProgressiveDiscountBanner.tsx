import { Percent } from 'lucide-react';
import type { ProgressiveNextTierHint } from '../../types/promotion';

interface ProgressiveDiscountBannerProps {
  hint: ProgressiveNextTierHint;
  currentSavedCents: number;
}

export function ProgressiveDiscountBanner({
  hint,
}: ProgressiveDiscountBannerProps) {
  return (
    <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-brand-950 inline-flex items-center gap-1.5">
          <Percent className="w-4 h-4 text-amber-700" />
          {hint.message}
        </span>
        <span className="font-bold text-amber-800">
          {hint.progressPercent}%
        </span>
      </div>
      <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
        <div
          className="h-full bg-amber-500 transition-all duration-300"
          style={{ width: `${hint.progressPercent}%` }}
        />
      </div>
    </div>
  );
}
