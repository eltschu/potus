import { AlertTriangle, Zap, Globe2, DollarSign, ShieldAlert, CloudRain, MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";

const ICONS: Record<string, any> = {
  national: Zap, global: Globe2, economic: DollarSign,
  scandal: AlertTriangle, natural: CloudRain, security: ShieldAlert,
};
const COLORS: Record<string, string> = {
  minor: "border-muted", moderate: "border-accent",
  major: "border-destructive", crisis: "border-destructive bg-destructive/5",
};

export const ActiveEvents = ({ events, onRespond }: { events: any[]; onRespond?: (e: any) => void }) => {
  if (!events?.length) return null;
  return (
    <Card className="paper p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3 font-semibold flex items-center justify-between">
        <span>Active situations</span>
        <span className="text-[10px] normal-case opacity-70">Click to draft a response →</span>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {events.slice(-6).map((e: any, i: number) => {
          const Icon = ICONS[e.category] || AlertTriangle;
          return (
            <button
              key={i}
              onClick={() => onRespond?.(e)}
              className={`text-left p-3 rounded border-l-4 bg-secondary/40 hover:bg-secondary transition-all hover:shadow-presidential group ${COLORS[e.severity] || "border-muted"}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon className="w-4 h-4" />
                <span className="font-semibold text-sm flex-1">{e.title}</span>
                {e.expires_week && <span className="text-[9px] text-muted-foreground shrink-0">→ W{e.expires_week}</span>}
              </div>
              <p className="text-xs text-muted-foreground">{e.description}</p>
              <div className="flex items-center justify-between mt-2">
                <span className="text-[10px] uppercase tracking-wider opacity-60">{e.severity} · {e.category}</span>
                <span className="text-[10px] text-accent opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" /> Respond
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
};
