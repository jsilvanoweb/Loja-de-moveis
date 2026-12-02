import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface FlashSaleCountdownProps {
  endDateTime: string;
  compact?: boolean;
}

function getRemaining(endDateTime: string) {
  const target = new Date(endDateTime).getTime();
  const diff = target - Date.now();
  if (!Number.isFinite(target) || diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { expired: false, days, hours, minutes, seconds };
}

export function FlashSaleCountdown({
  endDateTime,
  compact = false,
}: FlashSaleCountdownProps) {
  const [rem, setRem] = useState(() => getRemaining(endDateTime));

  useEffect(() => {
    setRem(getRemaining(endDateTime));
    const timer = setInterval(() => {
      setRem(getRemaining(endDateTime));
    }, 1000);
    return () => clearInterval(timer);
  }, [endDateTime]);

  if (rem.expired) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-500">
        <Clock className="w-3.5 h-3.5" />
        Oferta encerrada
      </span>
    );
  }

  const pad = (n: number) => String(n).padStart(2, '0');

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-950 font-mono text-[11px] font-bold">
        <Clock className="w-3 h-3 text-amber-800" />
        {rem.days > 0 ? `${rem.days}d ` : ''}
        {pad(rem.hours)}:{pad(rem.minutes)}:{pad(rem.seconds)}
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-950">
      <Clock className="w-4 h-4 text-amber-700" />
      <span>Termina em:</span>
      <span className="px-2 py-0.5 rounded-lg bg-brand-950 text-gold-400 font-mono">
        {rem.days > 0 ? `${rem.days}d ` : ''}
        {pad(rem.hours)}h:{pad(rem.minutes)}m:{pad(rem.seconds)}s
      </span>
    </div>
  );
}
