import { Star } from 'lucide-react';

interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
  size?: number;
  showNumeric?: boolean;
}

export function RatingStars({
  rating,
  reviewCount,
  size = 14,
  showNumeric = true,
}: RatingStarsProps) {
  const fullStars = Math.round(rating);

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`Avaliação ${rating} de 5`}>
        {Array.from({ length: 5 }).map((_, index) => {
          const filled = index < fullStars;
          return (
            <Star
              key={index}
              size={size}
              className={
                filled
                  ? 'fill-amber-400 text-amber-400'
                  : 'fill-stone-200 text-stone-200'
              }
            />
          );
        })}
      </div>
      {showNumeric && (
        <span className="text-xs font-medium text-stone-600">
          {rating.toFixed(1)}
          {typeof reviewCount === 'number' && (
            <span className="text-stone-400 ml-1">({reviewCount})</span>
          )}
        </span>
      )}
    </div>
  );
}
