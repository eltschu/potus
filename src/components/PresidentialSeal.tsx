import { useIsPremium } from "@/hooks/useIsPremium";

interface Props { className?: string }
export const PresidentialSeal = ({ className = "w-16 h-16" }: Props) => {
  const { isPremium } = useIsPremium();
  return (
    <div className={`${className} relative ${isPremium ? "premium-seal" : ""}`}>
      {isPremium && (
        <div className="absolute inset-0 rounded-full bg-[hsl(48_100%_70%)]/30 blur-md animate-glow-pulse pointer-events-none" />
      )}
      <svg viewBox="0 0 100 100" className="relative w-full h-full">
        <defs>
          <radialGradient id="seal-gold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isPremium ? "#FFE082" : "#FFD54F"} />
            <stop offset="55%" stopColor={isPremium ? "#D6A317" : "#D4AF37"} />
            <stop offset="100%" stopColor={isPremium ? "#A67919" : "#B8860B"} />
          </radialGradient>
        </defs>

        <circle cx="50" cy="50" r="48" fill="url(#seal-gold)" stroke="#5C3A0F" strokeWidth={2.5} />
        <circle cx="50" cy="50" r="36" fill="#0A2340" />
        <circle cx="50" cy="50" r="32" fill="none" stroke="#D4AF37" strokeWidth={1.8} />

        {Array.from({ length: isPremium ? 32 : 13 }).map((_, i, arr) => {
          const a = (i / arr.length) * Math.PI * 2 - Math.PI / 2;
          const x = 50 + Math.cos(a) * 30;
          const y = 50 + Math.sin(a) * 30;
          return <circle key={i} cx={x} cy={y} r={isPremium ? 1.3 : 1.1} fill="#F8E16C" />;
        })}

        <g transform="translate(50 50)">
          <path
            d="M-18 6 C -22 0, -22 -10, -14 -16 C -8 -20, 8 -20, 14 -16 C 22 -10, 22 0, 18 6 C 10 0, 6 6, 0 16 C -6 6, -10 0, -18 6 Z"
            fill="#F8E16C"
            stroke="#5C3A0F"
            strokeWidth="1"
          />
          <path
            d="M-12 -2 L-12 -14 C -12 -16, -8 -18, -4 -18 L4 -18 C 8 -18, 12 -16, 12 -14 L12 -2 Z"
            fill="#0B3D91"
            stroke="#5C3A0F"
            strokeWidth="0.8"
          />
          <path d="M-10 0 H10 V18 L6 22 H-6 L-10 18 Z" fill="#FFFFFF" stroke="#5C3A0F" strokeWidth="0.8" />
          <g fill="#C8102E">
            <rect x="-8" y="2" width="16" height="2" />
            <rect x="-8" y="6" width="16" height="2" />
            <rect x="-8" y="10" width="16" height="2" />
          </g>
          <path d="M-22 16 C -18 12, -18 18, -26 18 C -24 22, -20 20, -18 18" fill="#3E7C25" />
          <path d="M22 16 C 18 12, 18 18, 26 18 C 24 22, 20 20, 18 18" fill="#8B8B8B" />
          <path d="M-24 15 C -26 12, -28 9, -30 6" stroke="#3E7C25" strokeWidth="1.8" fill="none" />
          <path d="M24 15 C 26 12, 28 9, 30 6" stroke="#8B8B8B" strokeWidth="1.8" fill="none" />
          <circle cx="-25" cy="7" r="1.5" fill="#3E7C25" />
          <circle cx="-27" cy="10" r="1.5" fill="#3E7C25" />
          <circle cx="25" cy="7" r="1.5" fill="#8B8B8B" />
          <circle cx="27" cy="10" r="1.5" fill="#8B8B8B" />
        </g>

        <circle cx="50" cy="50" r="4" fill="#FFFFFF" />
      </svg>
    </div>
  );
};
