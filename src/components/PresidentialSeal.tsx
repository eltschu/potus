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

        <g>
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

        {/* micro center star */}
        <polygon
          points="51,47.5 52.18,50.78 55.65,50.78 52.83,52.82 53.92,56.1 51,54.1 48.08,56.1 49.17,52.82 46.35,50.78 49.82,50.78"
          fill="#FFFFFF"
          stroke="#FFD96B"
          strokeWidth="0.25"
        />
      </svg>
    </div>
  );
};
