import { useIsPremium } from "@/hooks/useIsPremium";

interface Props { className?: string }
export const PresidentialSeal = ({ className = "w-16 h-16" }: Props) => {
  const { isPremium } = useIsPremium();
  return (
    <div className={`${className} relative ${isPremium ? "premium-seal" : ""}`}>
      {isPremium && (
        <div className="absolute inset-0 rounded-full bg-[rgba(212,175,55,0.22)] blur-md animate-glow-pulse pointer-events-none" />
      )}
      <svg viewBox="0 0 102 102" className="relative w-full h-full">
        <defs>
          <radialGradient id="seal-gold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isPremium ? "#FFF5B8" : "#FFED9D"} />
            <stop offset="60%" stopColor={isPremium ? "#D8A72A" : "#D4AF37"} />
            <stop offset="100%" stopColor={isPremium ? "#9A6E12" : "#A67C00"} />
          </radialGradient>
          <path id="seal-text-path" d="M19 51a32 32 0 1 1 64 0a32 32 0 1 1 -64 0" />
        </defs>

        <circle cx="51" cy="51" r="49" fill="url(#seal-gold)" stroke="#4F3811" strokeWidth="2" />
        <circle cx="51" cy="51" r="45" fill="#F6E7C3" />
        <circle cx="51" cy="51" r="36" fill="#001A4A" />

        <text fontSize="5" fontWeight="700" fill="#002868" fontFamily="Arial, sans-serif">
          <textPath href="#seal-text-path" startOffset="16%">
            SEAL OF THE PRESIDENT OF THE UNITED STATES
          </textPath>
        </text>

        <g fill="#FFFFFF" stroke="#001A4A" strokeWidth="0.4">
          {Array.from({ length: 13 }).map((_, index) => {
            const angle = (index / 13) * Math.PI * 2 - Math.PI / 2;
            const x = 51 + Math.cos(angle) * 33;
            const y = 51 + Math.sin(angle) * 33;
            return (
              <polygon
                key={index}
                points={`${x},${y - 2.5} ${x + 1.7},${y + 1.1} ${x - 1.7},${y + 1.1}`}
                fill="#FFFFFF"
              />
            );
          })}
        </g>

        <path d="M15 64 C 15 73, 24 78, 36 78 H66 C 78 78, 87 73, 87 64 C 87 55, 78 50, 66 50 H36 C 24 50, 15 55, 15 64 Z" fill="#FFFFFF" stroke="#4F3811" strokeWidth="1" />
        <path d="M18 64 C 18 58, 22 53, 28 53 H74 C 80 53, 84 58, 84 64 V76 H18 V64 Z" fill="#002868" />
        <g fill="#C8102E">
          <rect x="24" y="58" width="4" height="16" />
          <rect x="30" y="58" width="4" height="16" />
          <rect x="36" y="58" width="4" height="16" />
          <rect x="42" y="58" width="4" height="16" />
          <rect x="48" y="58" width="4" height="16" />
          <rect x="54" y="58" width="4" height="16" />
          <rect x="60" y="58" width="4" height="16" />
        </g>

        <g transform="translate(51 35)">
          <ellipse cx="0" cy="0" rx="22" ry="14" fill="#FFFFFF" stroke="#4F3811" strokeWidth="1" />
          <path d="M-18 6 C -22 0, -22 -8, -18 -12 C -12 -20, -4 -24, 0 -24 C 4 -24, 12 -20, 18 -12 C 22 -8, 22 0, 18 6 C 12 0, 8 5, 0 16 C -8 5, -12 0, -18 6 Z" fill="#FFFFFF" stroke="#4F3811" strokeWidth="1" />
          <path d="M-14 -2 C -16 -8, -12 -12, -6 -12 C -4 -12, 0 -10, 0 -10 C 0 -10, 4 -12, 6 -12 C 12 -12, 16 -8, 14 -2 C 10 -5, 6 -6, 0 -6 C -6 -6, -10 -5, -14 -2 Z" fill="#002868" />
          <path d="M-14 6 H14 V24 H10 L6 28 H-6 L-10 24 Z" fill="#FFFFFF" stroke="#4F3811" strokeWidth="0.8" />
          <g>
            <rect x="-10" y="6" width="4" height="14" fill="#C8102E" />
            <rect x="-4" y="6" width="4" height="14" fill="#C8102E" />
            <rect x="2" y="6" width="4" height="14" fill="#C8102E" />
            <rect x="8" y="6" width="4" height="14" fill="#C8102E" />
          </g>

          <path d="M-24 -18 C -26 -14, -28 -6, -26 0 C -24 6, -20 10, -16 8 C -12 6, -10 0, -12 -6 C -14 -12, -16 -16, -24 -18 Z" fill="#3E7C25" stroke="#2E5E1E" strokeWidth="0.8" />
          <path d="M24 -18 C 26 -14, 28 -6, 26 0 C 24 6, 20 10, 16 8 C 12 6, 10 0, 12 -6 C 14 -12, 16 -16, 24 -18 Z" fill="#8B8B8B" stroke="#5F5F5F" strokeWidth="0.8" />

          <path d="M-10 -24 H10 L8 -28 H-8 Z" fill="#FFFFFF" />
          <text x="0" y="-25.5" textAnchor="middle" fontSize="4" fontWeight="600" fill="#002868" fontFamily="Arial, sans-serif">
            E PLURIBUS UNUM
          </text>
        </g>
      </svg>
    </div>
  );
};
