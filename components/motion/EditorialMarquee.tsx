"use client";

const ITEMS = [
  "Fragrance-free",
  "pH 5.2–5.5",
  "Small-batch Bengaluru",
  "Dermatologist tested",
  "Free shipping over ₹1,499",
  "30-day calm-skin returns",
  "Non-nano mineral SPF",
  "Recyclable glass & ceramic",
];

export function EditorialMarquee() {
  return (
    <div
      aria-label="Formulation standards"
      className="group relative overflow-hidden border-y border-border bg-white/75 py-4 backdrop-blur-sm"
    >
      <div className="marquee-track flex w-max items-center gap-10 group-hover:[animation-play-state:paused]">
        {[...ITEMS, ...ITEMS].map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="inline-flex shrink-0 items-center gap-10 text-sm font-medium tracking-[-0.01em] text-ink-muted"
          >
            {item}
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-sage/60"
            />
          </span>
        ))}
      </div>
    </div>
  );
}
