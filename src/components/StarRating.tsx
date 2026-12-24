import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  size?: 'sm' | 'md';
}

export function StarRating({ rating, reviewCount, size = 'sm' }: StarRatingProps) {
  const starSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const filled = Math.round(rating);

  return (
    <div className="inline-flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>
      <div className="inline-flex items-center">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`${starSize} ${
              i <= filled ? 'text-[#FFC220] fill-[#FFC220]' : 'text-[#DDE2EA] fill-[#DDE2EA]'
            }`}
          />
        ))}
      </div>
      {reviewCount !== undefined && (
        <span className="text-xs text-[#5A6478] tabular-nums ml-0.5">
          ({reviewCount.toLocaleString('en-US')})
        </span>
      )}
    </div>
  );
}
