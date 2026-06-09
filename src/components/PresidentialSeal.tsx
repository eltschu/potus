import { useIsPremium } from "@/hooks/useIsPremium";

interface Props { className?: string }
export const PresidentialSeal = ({ className = "w-16 h-16" }: Props) => {
  const { isPremium } = useIsPremium();
  return (
    <div className={`${className} relative ${isPremium ? "premium-seal" : ""}`}>
      {isPremium && (
        <div className="absolute inset-0 rounded-full bg-[hsl(42_90%_60%)]/40 blur-md animate-glow-pulse pointer-events-none" />
      )}
      <svg viewBox="0 0 100 100" className="relative w-full h-full">
        <defs>
          <radialGradient id="seal-gold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isPremium ? "hsl(48 100% 72%)" : "hsl(42 90% 65%)"} />
            <stop offset="60%" stopColor="hsl(42 75% 48%)" />
            <stop offset="100%" stopColor="hsl(42 70% 36%)" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#seal-gold)" stroke={isPremium ? "hsl(42 90% 55%)" : "hsl(220 55% 18%)"} strokeWidth={isPremium ? 2.5 : 2} />
        <circle cx="50" cy="50" r="38" fill="hsl(220 55% 18%)" />
        <circle cx="50" cy="50" r="36" fill="none" stroke="hsl(42 90% 65%)" strokeWidth={isPremium ? 0.9 : 0.5} />
        {Array.from({ length: isPremium ? 24 : 13 }).map((_, i, arr) => {
          const a = (i / arr.length) * Math.PI * 2 - Math.PI / 2;
          const x = 50 + Math.cos(a) * 28;
          const y = 50 + Math.sin(a) * 28;
          return <circle key={i} cx={x} cy={y} r={isPremium ? 1.1 : 0.9} fill="hsl(42 90% 65%)" />;
        })}
        <text x="50" y="56" textAnchor="middle" fontSize="14" fontWeight="900" fontFamily="Playfair Display, serif" fill="hsl(42 90% 65%)">★</text>
      </svg>
    </div>
  );
};
