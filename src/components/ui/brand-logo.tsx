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
          <stop offset="0%" stopColor="#252622" />
          <stop offset="100%" stopColor="#1C1D1A" />
        </linearGradient>
        <linearGradient id="wmBronzeRibbon" x1="12" y1="16" x2="36" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A47755" />
          <stop offset="100%" stopColor="#7E583B" />
        </linearGradient>
        <linearGradient id="wmChampagneFold" x1="28" y1="14" x2="52" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F3EE" />
          <stop offset="100%" stopColor="#D8D3C9" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="url(#wmBgGrad)"
        stroke="#E5E1D9"
        strokeOpacity="0.2"
        strokeWidth="2"
      />
      <path d="M13 19L22 14V43L13 48V19Z" fill="url(#wmBronzeRibbon)" />
      <path d="M22 14L32 23V50L22 43V14Z" fill="#8C6446" fillOpacity="0.92" />
      <path d="M32 23L42 14V43L32 50V23Z" fill="url(#wmChampagneFold)" />
      <path d="M42 14L51 19V48L42 43V14Z" fill="#D8D3C9" />
      <path d="M32 23L32 50" stroke="#F5F3EE" strokeOpacity="0.6" strokeWidth="1.3" strokeLinecap="round" />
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
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 min-[375px]:gap-2 sm:gap-2.5", className)}>
      <BrandMark className="h-7 w-7 min-[375px]:h-8 min-[375px]:w-8 sm:h-10 sm:w-10" />
      <span className="min-w-0 leading-tight">
        <span
          className={cn(
            "block text-[15px] font-bold tracking-[-0.03em] sm:text-lg",
            inverted ? "text-white" : "text-foreground"
          )}
        >
          <span>wall</span>
          <span className={cn("font-display italic font-semibold tracking-tight", inverted ? "text-[#C4A48A]" : "text-gold-700 dark:text-gold-300")}>Max</span>
        </span>
        <span
          className={cn(
            "block whitespace-nowrap text-[7.5px] font-bold uppercase tracking-[0.06em] min-[375px]:text-[8.5px] min-[375px]:tracking-[0.11em] sm:text-[9.5px] sm:tracking-[0.18em]",
            inverted ? "text-pine-300" : "text-muted-foreground"
          )}
        >
          {subtitle}
        </span>
      </span>
    </span>
  );
}
