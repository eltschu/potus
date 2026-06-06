import { AlertTriangle, Zap, Globe2, DollarSign, ShieldAlert, CloudRain, Siren, ChevronRight } from "lucide-react";

const ICONS: Record<string, any> = {
  national: Zap, global: Globe2, economic: DollarSign,
  scandal: AlertTriangle, natural: CloudRain, security: ShieldAlert,
};

const SEV: Record<string, { ring: string; pill: string; stripe: string; pulse: boolean; label: string }> = {
  minor:    { ring: "border-muted-foreground/30",   pill: "bg-muted text-foreground",                stripe: "bg-muted-foreground/60",  pulse: false, label: "ADVISORY" },
  moderate: { ring: "border-amber-500/60",          pill: "bg-amber-500 text-zinc-900",              stripe: "bg-amber-500",            pulse: false, label: "WATCH" },
  major:    { ring: "border-orange-600/70",         pill: "bg-orange-600 text-white",                stripe: "bg-orange-600",           pulse: true,  label: "WARNING" },
  crisis:   { ring: "border-destructive",           pill: "bg-destructive text-destructive-foreground", stripe: "bg-destructive",       pulse: true,  label: "CRISIS" },
};

export const ActiveEvents = ({ events, onRespond }: { events: any[]; onRespond?: (e: any) => void }) => {
  if (!events?.length) return null;
  return (
    <div className="bg-card border border-border rounded-md overflow-hidden shadow-presidential">
      <div className="bg-zinc-900 text-zinc-100 px-4 py-2 flex items-center justify-between border-b-2 border-destructive/70">
        <div className="flex items-center gap-2">
          <Siren className="w-4 h-4 text-destructive animate-pulse" />
          <span className="text-xs uppercase tracking-[0.3em] font-bold">Alert Center</span>
          <span className="text-[10px] text-zinc-400">· {events.length} active</span>
        </div>
        <span className="text-[10px] uppercase tracking-wider text-zinc-400">Tap to respond</span>
      </div>
      <div className="divide-y divide-border">
        {events.slice(-6).map((e: any, i: number) => {
          const Icon = ICONS[e.category] || AlertTriangle;
          const s = SEV[e.severity] || SEV.minor;
          return (
            <button
              key={i}
              onClick={() => onRespond?.(e)}
              className={`w-full text-left flex items-stretch group hover:bg-secondary/60 transition-colors ${s.pulse ? "animate-[pulse_3s_ease-in-out_infinite]" : ""}`}
            >
              <div className={`w-1.5 ${s.stripe} shrink-0`} />
              <div className="flex-1 px-3 py-2.5 flex items-start gap-3">
                <div className={`mt-0.5 w-8 h-8 rounded-full bg-background border-2 ${s.ring} flex items-center justify-center shrink-0`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold tracking-wider ${s.pill}`}>{s.label}</span>
                    <span className="text-[9px] uppercase tracking-wider text-muted-foreground">{e.category}</span>
                    {e.expires_week && <span className="text-[9px] text-muted-foreground ml-auto">→ W{e.expires_week}</span>}
                  </div>
                  <div className="font-semibold text-sm leading-tight mt-0.5">{e.title}</div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{e.description}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all self-center shrink-0" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
