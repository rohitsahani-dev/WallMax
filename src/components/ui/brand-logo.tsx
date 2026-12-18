import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("h-9 w-9 shrink-0 shadow-sm sm:h-10 sm:w-10", className)}
    >
      <defs>
        <linearGradient id="wmBgGrad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#141417" />
          <stop offset="100%" stopColor="#26242B" />
        </linearGradient>
        <linearGradient id="wmBronzeRibbon" x1="12" y1="16" x2="36" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C8935B" />
          <stop offset="100%" stopColor="#9A6534" />
        </linearGradient>
        <linearGradient id="wmChampagneFold" x1="28" y1="14" x2="52" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0D8B4" />
          <stop offset="100%" stopColor="#C9945A" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="url(#wmBgGrad)"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="2"
      />
      <path d="M13 19L22 14V43L13 48V19Z" fill="url(#wmBronzeRibbon)" />
      <path d="M22 14L32 23V50L22 43V14Z" fill="#B37944" fillOpacity="0.92" />
      <path d="M32 23L42 14V43L32 50V23Z" fill="url(#wmChampagneFold)" />
      <path d="M42 14L51 19V48L42 43V14Z" fill="#E6C799" />
      <path d="M32 23L32 50" stroke="#FFFBF5" strokeOpacity="0.65" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function BrandLogo({
  inverted = false,
  subtitle = "Architectural Walls",
  className
}: {
  inverted?: boolean;
  subtitle?: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark />
      <span className="leading-tight">
        <span
          className={cn(
            "block text-base font-bold tracking-[-0.03em] sm:text-lg",
            inverted ? "text-white" : "text-foreground"
          )}
        >
          <span>wall</span>
          <span className="font-display italic font-semibold tracking-tight text-gold-500 dark:text-gold-300">Max</span>
        </span>
        <span
          className={cn(
            "block text-[9.5px] font-bold uppercase tracking-[0.2em]",
            inverted ? "text-pine-300" : "text-muted-foreground"
          )}
        >
          {subtitle}
        </span>
      </span>
    </span>
  );
}
