import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, ThumbsUp, ThumbsDown, Minus, Handshake, Search, TrendingUp, TrendingDown, Gift, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { loadOrSeedLobbies, computeStanding, stanceFor, lobbiesFor, offerFavor, requestsFor, type LobbyRow, type LobbyDef, type LobbyRequest } from "@/lib/lobbies";

export function LobbiesDialog({ campaign, onClose }: { campaign: any; onClose: () => void }) {
  const [rows, setRows] = useState<LobbyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"standing" | "trend" | "name">("standing");
  const [filter, setFilter] = useState<"all" | "endorsing" | "opposing" | "neutral">("all");

  const [defs, setDefs] = useState<Map<string, LobbyDef>>(new Map());
  const [requests, setRequests] = useState<LobbyRequest[]>(requestsFor(campaign));

  useEffect(() => {
    (async () => {
      setLoading(true);
      const r = await loadOrSeedLobbies(campaign);
      // Live-recompute so the dialog always shows current standing even if week hasn't ticked.
      const year = campaign.start_year + Math.floor((campaign.current_week - 1) / 52);
      const defMap = new Map(lobbiesFor(campaign.country || "US", year).map(d => [d.key, d]));
      setDefs(defMap);
      const live = r.map(row => {
        const d = defMap.get(row.key);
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
    .filter(r => filter === "all" || r.stance === filter)
    .sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "trend" ? trendOf(b) - trendOf(a) : b.standing - a.standing);
  const impact = rows.reduce((n, r) => n + (typeof r.last_effect?.approval === "number" ? r.last_effect.approval : 0), 0);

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
            <Chip icon={impact >= 0 ? TrendingUp : TrendingDown} label="Net approval last turn" value={`${impact >= 0 ? "+" : ""}${impact.toFixed(2)}`} tone={impact > 0.05 ? "good" : impact < -0.05 ? "bad" : undefined} />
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
              <select aria-label="Sort lobbies" value={sort} onChange={e => setSort(e.target.value as any)}
                className="ml-auto text-xs h-7 rounded-md border border-border bg-background px-2">
                <option value="standing">Sort: standing</option>
                <option value="trend">Sort: biggest movers</option>
                <option value="name">Sort: name</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin inline mr-2" />Reading K Street cables…</div>
          ) : (
            <div className="space-y-2">
              {filtered.map((r, i) => (
                <LobbyCard key={r.id} row={r} idx={i} campaign={campaign} def={defs.get(r.key)}
                  request={requests.find(x => x.lobby_key === r.key && x.status === "active")
                    || [...requests].reverse().find(x => x.lobby_key === r.key)}
                  onOffered={(req) => setRequests(prev => [...prev, req])} />
              ))}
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

const AXIS: Record<string, [string, string]> = {
  econ: ["Wants more public spending", "Wants lower taxes and spending"], biz: ["Wary of big business", "Pro-business"],
  labor: ["Management side", "Pro-union"], social: ["Socially progressive", "Socially conservative"],
  religion: ["Secular", "Faith-driven"], guns: ["Gun control", "Gun rights"], immig: ["Restrict immigration", "Open to immigration"],
  foreign: ["Restraint abroad", "Assertive abroad"], green: ["Fossil-fuel friendly", "Climate action"],
};
function trendOf(r: LobbyRow) { const h = r.history || []; return h.length > 1 ? h[h.length - 1].standing - h[h.length - 2].standing : 0; }

function LobbyCard({ row, idx, campaign, def, request, onOffered }: { row: LobbyRow; idx: number; campaign: any; def?: LobbyDef; request?: LobbyRequest; onOffered: (r: LobbyRequest) => void }) {
  const [open, setOpen] = useState(false);
  const [offering, setOffering] = useState(false);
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
      <button onClick={() => setOpen(o => !o)} className="mt-2 text-[11px] font-semibold text-accent hover:underline" aria-expanded={open}>
        {open ? "Hide dossier" : "Open policy dossier"}
      </button>
      {open && (
        <div className="mt-2 grid gap-3 sm:grid-cols-2 text-xs">
          <div>
            <div className="uppercase tracking-wider text-[10px] text-muted-foreground mb-1">What they care about</div>
            <ul className="space-y-0.5">
              {Object.entries(row.ideology || {}).filter(([, v]) => typeof v === "number" && Math.abs(v as number) >= 0.2)
                .sort((a, b) => Math.abs(b[1] as number) - Math.abs(a[1] as number))
                .map(([k, v]) => <li key={k}>{(AXIS[k] || [k, k])[(v as number) > 0 ? 1 : 0]} {Math.abs(v as number) >= 0.7 ? "(strongly)" : ""}</li>)}
            </ul>
          </div>
          <div>
            <div className="uppercase tracking-wider text-[10px] text-muted-foreground mb-1">Standing history</div>
            {(row.history || []).length < 2 ? <p className="text-muted-foreground italic">Not enough turns recorded yet.</p> : (
              <div className="flex items-end gap-0.5 h-12" aria-label="Standing over recent turns">
                {row.history.slice(-16).map((h, n) => (
                  <div key={n} title={`Week ${h.week}: ${h.standing}`} className={`flex-1 rounded-sm ${h.stance === "endorsing" ? "bg-success" : h.stance === "opposing" ? "bg-destructive" : "bg-muted-foreground/50"}`} style={{ height: `${Math.max(6, h.standing)}%` }} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {def && (
        <div className="mt-2">
          {request?.status === "active" ? (
            <div className="flex items-start gap-2 p-2 rounded-md bg-accent/10 border border-accent/30 text-xs">
              <Clock className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-semibold">Their request:</span> {request.text}
                <span className="text-muted-foreground"> — deliver by week {request.deadline_week}.</span>
              </div>
            </div>
          ) : request?.status === "fulfilled" ? (
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-500">
              <CheckCircle2 className="w-3.5 h-3.5" /> You came through for them. They remember.
            </div>
          ) : request?.status === "expired" ? (
            <div className="flex items-center gap-1.5 text-[11px] text-rose-500">
              <XCircle className="w-3.5 h-3.5" /> You let their request lapse. They remember that too.
            </div>
          ) : row.standing < 80 ? (
            <Button size="sm" variant="outline" disabled={offering}
              className="h-7 text-[11px] gap-1.5 border-accent/40 hover:bg-accent/10"
              onClick={async () => {
                setOffering(true);
                const req = await offerFavor(campaign, def);
                if (req) onOffered(req);
                setOffering(false);
              }}>
              {offering ? <Loader2 className="w-3 h-3 animate-spin" /> : <Gift className="w-3 h-3" />}
              Offer a favor
            </Button>
          ) : null}
        </div>
      )}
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
