import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Loader2, ThumbsUp, ThumbsDown, Minus, Handshake, Search, TrendingUp, TrendingDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { loadOrSeedLobbies, computeStanding, stanceFor, lobbiesFor, type LobbyRow } from "@/lib/lobbies";

export function LobbiesDialog({ campaign, onClose }: { campaign: any; onClose: () => void }) {
  const [rows, setRows] = useState<LobbyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "endorsing" | "opposing" | "neutral">("all");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const r = await loadOrSeedLobbies(campaign);
      // Live-recompute so the dialog always shows current standing even if week hasn't ticked.
      const year = campaign.start_year + Math.floor((campaign.current_week - 1) / 52);
      const defs = new Map(lobbiesFor(campaign.country || "US", year).map(d => [d.key, d]));
      const live = r.map(row => {
        const d = defs.get(row.key);
        if (!d) return row;
        const s = computeStanding(d, campaign);
        return { ...row, standing: s, stance: stanceFor(s) };
      });
      setRows(live.sort((a, b) => b.standing - a.standing));
      setLoading(false);
    })();
  }, [campaign.id]);

  const filtered = rows
    .filter(r => !q || r.name.toLowerCase().includes(q.toLowerCase()))
    .filter(r => filter === "all" || r.stance === filter);

  const summary = {
    endorsing: rows.filter(r => r.stance === "endorsing").length,
    opposing: rows.filter(r => r.stance === "opposing").length,
    neutral: rows.filter(r => r.stance === "neutral").length,
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 gap-0 border border-accent/30">
        <div className="relative overflow-hidden px-6 pt-6 pb-5 bg-gradient-to-br from-[hsl(220_60%_18%)] via-[hsl(220_45%_25%)] to-[hsl(42_50%_28%)]">
          <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_75%_40%,hsl(var(--accent)/0.5),transparent_55%)]" />
          <DialogHeader className="relative">
            <DialogTitle className="serif text-2xl flex items-center gap-3 text-white">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-accent shadow-[0_0_20px_hsl(var(--accent)/0.7)]">
                <Handshake className="w-6 h-6 text-accent-foreground" />
              </div>
              <div>
                <div className="leading-tight">Lobbies & Interest Groups</div>
                <div className="text-[11px] font-normal uppercase tracking-[0.25em] text-white/60 mt-1 not-italic">
                  Their standing shifts with every decision
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>
          <div className="relative flex items-center gap-2 mt-4 flex-wrap">
            <Chip icon={ThumbsUp} label="Endorsing" value={summary.endorsing} tone="good" />
            <Chip icon={Minus} label="Neutral" value={summary.neutral} />
            <Chip icon={ThumbsDown} label="Opposing" value={summary.opposing} tone="bad" />
          </div>
        </div>

        <div className="px-6 pb-6 pt-4 space-y-3">
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search lobbies…" className="pl-9 h-9" />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["all", "endorsing", "neutral", "opposing"] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full border transition-all ${filter === f ? "bg-accent text-accent-foreground border-accent" : "bg-transparent border-border text-muted-foreground hover:border-accent/50 hover:text-foreground"}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin inline mr-2" />Reading K Street cables…</div>
          ) : (
            <div className="space-y-2">
              {filtered.map((r, i) => <LobbyCard key={r.id} row={r} idx={i} />)}
              {filtered.length === 0 && <p className="text-sm text-muted-foreground italic text-center py-6">No lobbies match.</p>}
            </div>
          )}

          <p className="text-[10px] text-muted-foreground text-center pt-2">
            Standings update from your party, values, decisions, and economy. Endorsers boost approval{campaign.campaign_mode ? " and bundle campaign cash" : ""}; opponents run attack ads.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Chip({ icon: Icon, label, value, tone }: any) {
  const cls = tone === "good"
    ? "bg-success/20 border-success/40 text-success-foreground"
    : tone === "bad"
    ? "bg-destructive/20 border-destructive/40 text-white"
    : "bg-white/10 border-white/15 text-white";
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-sm border ${cls}`}>
      <Icon className="w-3 h-3" />
      <span className="text-[10px] uppercase tracking-wider font-bold opacity-80">{label}</span>
      <span className="text-[11px] font-black">{value}</span>
    </div>
  );
}

function LobbyCard({ row, idx }: { row: LobbyRow; idx: number }) {
  const last = row.history?.[row.history.length - 1];
  const prev = row.history?.[row.history.length - 2];
  const trend = last && prev ? last.standing - prev.standing : 0;
  const s = row.standing;
  const barColor = row.stance === "endorsing" ? "bg-gradient-to-r from-emerald-500 to-green-400"
    : row.stance === "opposing" ? "bg-gradient-to-r from-rose-500 to-red-400"
    : "bg-gradient-to-r from-slate-400 to-slate-500";
  const StanceIcon = row.stance === "endorsing" ? ThumbsUp : row.stance === "opposing" ? ThumbsDown : Minus;
  return (
    <div className="paper p-3 rounded-md border border-border hover:border-accent/40 transition-all animate-fade-in" style={{ animationDelay: `${Math.min(idx * 25, 300)}ms` }}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="font-semibold text-sm">{row.name}</div>
            <Badge className={`text-[10px] gap-1 ${row.stance === "endorsing" ? "bg-emerald-600" : row.stance === "opposing" ? "bg-rose-600" : "bg-slate-500"} text-white`}>
              <StanceIcon className="w-3 h-3" />{row.stance}
            </Badge>
            {trend !== 0 && (
              <span className={`text-[10px] font-bold flex items-center gap-0.5 ${trend > 0 ? "text-emerald-500" : "text-rose-500"}`}>
                {trend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {trend > 0 ? "+" : ""}{trend}
              </span>
            )}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">{row.short_desc}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-2xl font-black serif tabular-nums leading-none">{s}</div>
          <div className="text-[9px] uppercase tracking-widest text-muted-foreground">standing</div>
        </div>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${barColor} transition-all duration-500`} style={{ width: `${s}%` }} />
      </div>
      {row.last_effect?.note && (
        <div className="mt-2 text-[11px] text-muted-foreground italic">
          Last week: {row.last_effect.note}
          {typeof row.last_effect.approval === "number" && Math.abs(row.last_effect.approval) > 0.05 && (
            <span className={`ml-1 font-semibold ${row.last_effect.approval > 0 ? "text-emerald-500" : "text-rose-500"}`}>
              {row.last_effect.approval > 0 ? "+" : ""}{row.last_effect.approval.toFixed(2)} approval
            </span>
          )}
        </div>
      )}
    </div>
  );
}
