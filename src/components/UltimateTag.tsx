export const UltimateTag = ({ className = "" }: { className?: string }) => (
  <span
    className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-[0.2em] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[hsl(270_80%_55%)] via-[hsl(250_85%_60%)] to-[hsl(220_85%_55%)] text-white shadow-[0_0_10px_-2px_hsl(270_80%_55%/0.7)] ring-1 ring-white/30 ${className}`}
  >
    ✦ Ultimate
  </span>
);
