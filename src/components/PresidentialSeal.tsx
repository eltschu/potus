import { useIsPremium } from "@/hooks/useIsPremium";

interface Props { className?: string }
export const PresidentialSeal = ({ className = "w-16 h-16" }: Props) => {
  const { isPremium } = useIsPremium();
  return (
    <div className={`${className} relative ${isPremium ? "premium-seal" : ""}`}>
      {isPremium && (
        <div className="absolute inset-0 rounded-full bg-[rgba(212,175,55,0.22)] blur-md animate-glow-pulse pointer-events-none" />
      )}
      <svg viewBox="0 0 100 100" className="relative w-full h-full">
        <defs>
          <radialGradient id="seal-gold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isPremium ? "#FFF2A6" : "#FFEB99"} />
            <stop offset="60%" stopColor={isPremium ? "#D9A72A" : "#D4AF37"} />
            <stop offset="100%" stopColor={isPremium ? "#9A6E12" : "#A67C00"} />
          </radialGradient>
        </defs>

        <circle cx="50" cy="50" r="48" fill="url(#seal-gold)" stroke="#4F3811" strokeWidth={3} />
        <circle cx="50" cy="50" r="40" fill="#002868" />

        <g fill="#FFFFFF" stroke="#002868" strokeWidth="0.6">
          {Array.from({ length: 13 }).map((_, index) => {
            const angle = (index / 13) * Math.PI * 2 - Math.PI / 2;
            const x = 50 + Math.cos(angle) * 33;
            const y = 50 + Math.sin(angle) * 33;
            return (
              <polygon
                key={index}
                points={`${x},${y - 2} ${x + 1.2},${y + 1.2} ${x - 1.8},${y - 0.3} ${x + 1.8},${y - 0.3} ${x - 1.2},${y + 1.2}`}
                fill="#FFFFFF"
              />
            );
          })}
        </g>

        <circle cx="50" cy="50" r="32" fill="#0A2340" />
        <circle cx="50" cy="50" r="30" fill="none" stroke="#D4AF37" strokeWidth="2" />

        <g transform="translate(50 50)">
          <path
            d="M-18 15 C -22 5, -24 -4, -20 -10 C -15 -18, -7 -22, 0 -22 C 7 -22, 15 -18, 20 -10 C 24 -4, 22 5, 18 15 C 10 8, 5 10, 0 20 C -5 10, -10 8, -18 15 Z"
            fill="#FFFFFF"
            stroke="#4F3811"
            strokeWidth="1"
          />
          <path
            d="M-16 4 C -18 2, -18 -2, -16 -4 C -12 -8, -6 -10, 0 -10 C 6 -10, 12 -8, 16 -4 C 18 -2, 18 2, 16 4 C 12 0, 6 -1, 0 -1 C -6 -1, -12 0, -16 4 Z"
            fill="#002868"
          />
          <path d="M-14 10 H14 V20 H10 L6 24 H-6 L-10 20 Z" fill="#FFFFFF" />
          <g>
            <rect x="-10" y="10" width="4" height="10" fill="#C8102E" />
            <rect x="-4" y="10" width="4" height="10" fill="#C8102E" />
            <rect x="2" y="10" width="4" height="10" fill="#C8102E" />
            <rect x="8" y="10" width="4" height="10" fill="#C8102E" />
          </g>

          <path d="M-18 -8 C -14 -2, -14 -2, -10 2 C -8 6, -4 10, 0 12 C 4 10, 8 6, 10 2 C 14 -2, 14 -2, 18 -8" fill="#0A2340" />

          <path d="M-4 -24 C -14 -23, -14 -10, -4 -10 C 2 -10, 6 -6, 8 -2 C 10 2, 10 6, 6 8 C 8 10, 10 14, 8 16 C 4 20, -2 16, -4 12 C -6 8, -6 4, -4 0 C -2 -4, 0 -10, 2 -14 C 4 -18, 2 -22, -4 -24 Z"
            fill="#FFFFFF"
            stroke="#4F3811"
            strokeWidth="0.8"
          />
          <path d="M11 -26 C 17 -24, 19 -18, 16 -13 C 14 -8, 10 -6, 7 -9 C 6 -12, 6 -17, 8 -20 C 10 -22, 12 -25, 11 -26 Z"
            fill="#F8E16C"
            stroke="#4F3811"
            strokeWidth="0.6"
          />
          <path d="M-11 -26 C -17 -24, -19 -18, -16 -13 C -14 -8, -10 -6, -7 -9 C -6 -12, -6 -17, -8 -20 C -10 -22, -12 -25, -11 -26 Z"
            fill="#F8E16C"
            stroke="#4F3811"
            strokeWidth="0.6"
          />

          <path d="M-22 2 C -26 -2, -28 -10, -24 -14 C -20 -18, -14 -16, -12 -10" fill="#3E7C25" />
          <path d="M-24 4 C -25 8, -26 12, -23 15 C -20 18, -16 19, -13 16" stroke="#3E7C25" strokeWidth="1.2" fill="none" />
          <path d="M22 2 C 26 -2, 28 -10, 24 -14 C 20 -18, 14 -16, 12 -10" fill="#8B8B8B" />
          <path d="M24 4 C 25 8, 26 12, 23 15 C 20 18, 16 19, 13 16" stroke="#8B8B8B" strokeWidth="1.2" fill="none" />

          <path d="M-26 18 L-32 24 L-30 26 L-24 20 Z" fill="#3E7C25" />
          <path d="M26 18 L32 24 L30 26 L24 20 Z" fill="#8B8B8B" />

          <path d="M-28 21 L-34 27" stroke="#3E7C25" strokeWidth="1.2" />
          <path d="M-26 24 L-32 30" stroke="#3E7C25" strokeWidth="1.2" />
          <path d="M28 21 L34 27" stroke="#8B8B8B" strokeWidth="1.2" />
          <path d="M26 24 L32 30" stroke="#8B8B8B" strokeWidth="1.2" />

          <path d="M-2 -24 C -4 -27, 4 -27, 2 -24 C 0 -22, -2 -22, -2 -24 Z" fill="#FFFFFF" />
          <path d="M-18 -32 H18 C 20 -32, 20 -28, 18 -28 H-18 C -20 -28, -20 -32, -18 -32 Z" fill="#FFFFFF" />
          <text x="0" y="-27.5" textAnchor="middle" fontSize="4.5" fontWeight="700" fill="#002868" fontFamily="Arial, sans-serif">
            E PLURIBUS UNUM
          </text>
        </g>
      </svg>
    </div>
  );
};
