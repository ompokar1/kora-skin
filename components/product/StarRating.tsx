"use client";

import { Star } from "lucide-react";

export function StarRating({
  rating,
  count,
  size = 14,
}: {
  rating: number;
  count?: number;
  size?: number;
}) {
  return (
    <div className="inline-flex items-center gap-1.5" aria-label={`Rated ${rating} out of 5`}>
      <div className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            width={size}
            height={size}
            strokeWidth={1.5}
            className={
              star <= Math.round(rating)
                ? "fill-ink text-ink"
                : "fill-transparent text-[#c8c2b7]"
            }
            aria-hidden="true"
          />
        ))}
      </div>
      {count !== undefined && (
        <span className="text-xs text-ink-muted tabular-nums">
          {rating > 0 ? rating.toFixed(1) : "New"} ({count})
        </span>
      )}
    </div>
  );
}

export function StarPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? "" : "s"}`}
          className="btn-press rounded-full p-1 hover:bg-surface"
        >
          <Star
            className={`h-5 w-5 ${
              star <= value ? "fill-ink text-ink" : "fill-transparent text-[#c8c2b7]"
            }`}
            strokeWidth={1.5}
          />
        </button>
      ))}
    </div>
  );
}
