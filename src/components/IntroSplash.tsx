import { useEffect, useState } from "react";

/**
 * Full-screen presidential intro shown right after sign-in.
 * Animates a glowing gold "blob" that reveals the word POTUS,
 * then fades itself out and unmounts.
 */
export const IntroSplash = ({ label = "POTUS", onDone }: { label?: string; onDone?: () => void }) => {
  const [phase, setPhase] = useState<"in" | "out" | "gone">("in");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("out"), 1500);
    const t2 = setTimeout(() => { setPhase("gone"); onDone?.(); }, 2100);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onDone]);

  if (phase === "gone") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[hsl(220_55%_8%)] ${phase === "out" ? "animate-fade-out" : "animate-fade-in"}`}
      aria-hidden
    >
      {/* Ambient orbs */}
      <div className="absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-accent/30 blur-3xl animate-glow-pulse" />
      <div className="absolute -bottom-32 -right-32 w-[480px] h-[480px] rounded-full bg-primary/40 blur-3xl animate-glow-pulse" style={{ animationDelay: "1.2s" }} />

      {/* Blob */}
      <div className="relative">
        <div className={`absolute inset-0 -m-16 rounded-full bg-gradient-gold blur-2xl ${phase === "out" ? "animate-blob-out" : "animate-blob-in"}`} />
        <div className={`relative ${phase === "out" ? "animate-blob-out" : "animate-blob-in"}`}>
          <div className="px-12 py-10 rounded-full bg-[radial-gradient(circle_at_30%_30%,hsl(42_90%_65%),hsl(42_75%_42%))] shadow-[0_0_80px_hsl(42_90%_60%/0.6)] border-2 border-accent/60">
            <div className="serif text-5xl sm:text-7xl font-black tracking-[0.25em] text-[hsl(220_55%_12%)]" style={{ textShadow: "0 2px 0 hsl(42 90% 80% / 0.5)" }}>
              {label}
            </div>
          </div>
        </div>
        <div className="mt-6 text-center text-xs uppercase tracking-[0.4em] text-accent/80 animate-quote-in" style={{ animationDelay: "0.4s" }}>
          The Oval Office
        </div>
      </div>
    </div>
  );
};
