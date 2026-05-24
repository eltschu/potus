interface Props { className?: string }
export const PresidentialSeal = ({ className = "w-16 h-16" }: Props) => (
  <div className={`${className} relative`}>
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <defs>
        <radialGradient id="seal-gold" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="hsl(42 90% 65%)" />
          <stop offset="60%" stopColor="hsl(42 75% 48%)" />
          <stop offset="100%" stopColor="hsl(42 70% 36%)" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="url(#seal-gold)" stroke="hsl(220 55% 18%)" strokeWidth="2" />
      <circle cx="50" cy="50" r="38" fill="hsl(220 55% 18%)" />
      <circle cx="50" cy="50" r="36" fill="none" stroke="hsl(42 90% 65%)" strokeWidth="0.5" />
      {/* stars */}
      {Array.from({ length: 13 }).map((_, i) => {
        const a = (i / 13) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + Math.cos(a) * 28;
        const y = 50 + Math.sin(a) * 28;
        return <circle key={i} cx={x} cy={y} r="0.9" fill="hsl(42 90% 65%)" />;
      })}
      <text x="50" y="56" textAnchor="middle" fontSize="14" fontWeight="900" fontFamily="Playfair Display, serif" fill="hsl(42 90% 65%)">★</text>
    </svg>
  </div>
);
