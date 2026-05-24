import { Card } from "@/components/ui/card";
import { Trophy } from "lucide-react";

const LABELS: Record<string, string> = {
  gdp: "GDP",
  military_power: "Military",
  soft_power: "Soft Power",
  innovation: "Innovation",
  us_approval_abroad: "US-Friendly",
};

export const GlobalRankings = ({ rankings }: { rankings: Record<string, string[]> }) => {
  const entries = Object.entries(rankings || {}).filter(([, v]) => Array.isArray(v) && v.length > 0);
  if (entries.length === 0) return null;
  return (
    <Card className="paper p-4">
      <div className="flex items-center gap-2 mb-3">
        <Trophy className="w-4 h-4 text-accent" />
        <h3 className="serif font-bold">Global Rankings — Top 5</h3>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {entries.map(([k, list]) => (
          <div key={k} className="text-xs">
            <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-1">{LABELS[k] || k}</div>
            <ol className="space-y-0.5">
              {list.slice(0, 5).map((v, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className="text-muted-foreground tabular-nums">{i + 1}.</span>
                  <span className="truncate">{v}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </Card>
  );
};
