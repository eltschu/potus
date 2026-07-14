import { useIsPremium } from "@/hooks/useIsPremium";

// A stylized "No. 10 Downing Street" crest — deliberately not the actual Royal
// Coat of Arms, which is copyrighted. Circular, gold/navy, with a crown motif.
interface Props { className?: string }
export const UKCrest = ({ className = "w-16 h-16" }: Props) => {
  const { isPremium } = useIsPremium();
  return (
    <div className={`${className} relative ${isPremium ? "premium-seal" : ""}`}>
      {isPremium && (
        <div className="absolute inset-0 rounded-full bg-[rgba(212,175,55,0.22)] blur-md animate-glow-pulse pointer-events-none" />
      )}
      <svg viewBox="0 0 102 102" className="relative w-full h-full">
        <defs>
          <radialGradient id="uk-gold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={isPremium ? "#FFF5B8" : "#FFED9D"} />
            <stop offset="60%" stopColor={isPremium ? "#D8A72A" : "#D4AF37"} />
            <stop offset="100%" stopColor={isPremium ? "#9A6E12" : "#A67C00"} />
          </radialGradient>
          <path id="uk-text-path" d="M19 51a32 32 0 1 1 64 0a32 32 0 1 1 -64 0" />
        </defs>
        <circle cx="51" cy="51" r="49" fill="url(#uk-gold)" stroke="#4F3811" strokeWidth="2" />
        <circle cx="51" cy="51" r="45" fill="#F6E7C3" />
        <circle cx="51" cy="51" r="36" fill="#012169" />
        <text fontSize="4.4" fontWeight="700" fill="#012169" fontFamily="Georgia, serif">
          <textPath href="#uk-text-path" startOffset="10%">
            10 DOWNING STREET · HM GOVERNMENT · UNITED KINGDOM
          </textPath>
        </text>
        {/* Stylized St Edward's-inspired crown */}
        <g transform="translate(51 52)" stroke="#FFD96B" strokeWidth="0.6" fill="#C8102E">
          <rect x="-11" y="4" width="22" height="4" rx="0.6" fill="#FFD96B" />
          <path d="M-11 4 L-11 -2 L-7 2 L-4 -6 L0 3 L4 -6 L7 2 L11 -2 L11 4 Z" fill="#FFD96B" stroke="#8a6b12" strokeWidth="0.5" />
          <circle cx="-7" cy="2" r="1.2" fill="#012169" />
          <circle cx="0" cy="3" r="1.2" fill="#012169" />
          <circle cx="7" cy="2" r="1.2" fill="#012169" />
          <path d="M0 -11 L1 -8 L4 -8 L1.5 -6 L2.5 -3 L0 -4.8 L-2.5 -3 L-1.5 -6 L-4 -8 L-1 -8 Z" fill="#FFD96B" />
          <line x1="0" y1="-8" x2="0" y2="-4" stroke="#FFD96B" strokeWidth="0.8" />
        </g>
      </svg>
    </div>
  );
};
