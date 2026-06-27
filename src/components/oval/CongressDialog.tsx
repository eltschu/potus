import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Loader2, Mic, Landmark, Gavel, Lock, FileText, Check, X, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { getLocale } from "@/lib/locale";
import { LawDocument } from "./LawDocument";

const TONE: Record<string, { label: string; cls: string }> = {
  standing_ovation: { label: "Standing ovation", cls: "bg-emerald-600 text-white" },
  polite_clap:      { label: "Polite applause",  cls: "bg-amber-500 text-zinc-900" },
  silent:           { label: "Stone silent",     cls: "bg-zinc-500 text-white" },
  walkout:          { label: "Walkout",          cls: "bg-orange-600 text-white" },
  heckle:           { label: "Heckled",          cls: "bg-red-700 text-white" },
};

export const CongressDialog = ({ campaign, onClose, onChange }: any) => {
  const detail = campaign.congress_detail || null;
  const detailSeats = detail ? Number(detail.house_dem || 0) + Number(detail.house_rep || 0) + Number(detail.senate_dem || 0) + Number(detail.senate_rep || 0) : 0;
  const cong = detail?.dissolved || detailSeats > 0 ? detail : (campaign.congress || {});
  const L = getLocale(campaign.country);
  const isUK = L.code === "UK";
  const lastSotuWeek: number | null = campaign.last_sotu_week ?? null;
  const weeksSince = lastSotuWeek ? campaign.current_week - lastSotuWeek : 999;
  const sotuAvailable = weeksSince >= 52;

  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastSotu, setLastSotu] = useState<any>(null);
  const [leaders, setLeaders] = useState<any[]>([]);
  const [bills, setBills] = useState<any[]>([]);
  const [genBusy, setGenBusy] = useState(false);
  const [billBusy, setBillBusy] = useState<string | null>(null);
  const [viewBill, setViewBill] = useState<any | null>(null);

  const loadBills = async () => {
    const { data } = await supabase.from("bills").select("*").eq("campaign_id", campaign.id)
      .order("status", { ascending: true }).order("week_proposed", { ascending: false }).limit(80);
    setBills(data || []);
  };

  useEffect(() => {
    supabase.from("cabinet_members").select("name, role, persona, approval")
      .eq("campaign_id", campaign.id)
      .in("role", ["Speaker of the House","Senate Majority Leader","Senate Minority Leader"])
      .then(({ data }) => setLeaders(data || []));
    loadBills();
  }, [campaign.id]);

  const generateBills = async () => {
    setGenBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "congress_generate_bills", campaign_id: campaign.id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      await loadBills();
      toast.success(data.generated > 0 ? `${data.generated} bill(s) on the floor this week.` : "No new bills this week.");
      onChange?.();
    } catch (e: any) { toast.error(e.message); }
    finally { setGenBusy(false); }
  };

  const signOrVeto = async (billId: string, sign: boolean) => {
    setBillBusy(billId);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: sign ? "congress_sign_bill" : "congress_veto_bill", campaign_id: campaign.id, bill_id: billId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      await loadBills();
      if (sign) toast.success("Bill signed into law.");
      else toast[data.status === "overridden" ? "error" : "success"](
        data.status === "overridden"
          ? `Veto OVERRIDDEN ${data.houseOverride}-${data.houseThresh} House, ${data.senateOverride}-${data.senateThresh} Senate.`
          : `Veto held — Congress fell short of override.`
      );
      onChange?.();
    } catch (e: any) { toast.error(e.message); }
    finally { setBillBusy(null); }
  };


  const fire = async () => {
    if (!address.trim()) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "sotu", campaign_id: campaign.id, address },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setLastSotu(data.result);
      toast.success("State of the Union delivered.");
      setOpen(false); setAddress("");
      onChange?.();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const houseDem = cong.house_dem ?? 213;
  const houseRep = cong.house_rep ?? 222;
  const senateDem = cong.senate_dem ?? 47;
  const senateRep = cong.senate_rep ?? 53;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-0 bg-[#f5ecd9]">
        {/* Mahogany rostrum header */}
        <div
          className="relative px-6 py-5 border-b-[6px] border-[#3a1d0a] text-[#f6e7c3] overflow-hidden"
          style={{
            background:
              "linear-gradient(180deg, #5a2a13 0%, #4a210e 55%, #3a1907 100%)",
            backgroundImage:
              "repeating-linear-gradient(90deg, rgba(0,0,0,0.18) 0 1px, transparent 1px 9px), repeating-linear-gradient(90deg, rgba(255,210,150,0.04) 0 2px, transparent 2px 28px), linear-gradient(180deg, #5a2a13 0%, #3a1907 100%)",
          }}
        >
          <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#d4a84a] to-transparent opacity-80" />
          <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#d4a84a] to-transparent opacity-70" />
          <div className="relative flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-b from-[#f0d27a] to-[#a67a1f] border-2 border-[#3a1d0a] flex items-center justify-center shadow-inner shrink-0">
              <Landmark className="w-7 h-7 text-[#3a1d0a]" strokeWidth={1.6} />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.4em] text-[#e8c884]/80">{isUK ? "Westminster · House of Commons" : "United States · 119th Congress"}</div>
              <DialogHeader>
                <DialogTitle className="serif text-3xl font-bold text-[#f6e7c3] drop-shadow-[0_1px_0_rgba(0,0,0,0.5)]">{L.legislature}</DialogTitle>
              </DialogHeader>
            </div>
          </div>
        </div>


        <div className="p-5 space-y-4">
          {/* Chambers — hemicycle SVG */}
          <div className="grid sm:grid-cols-2 gap-3">
            <ChamberCard name={L.lowerHouse} majority={Math.floor(L.lowerSeats / 2) + 1} dem={houseDem} rep={houseRep} totalSeats={L.lowerSeats} potusParty={campaign.party} />
            <ChamberCard name={L.upperHouse} majority={Math.floor(L.upperSeats / 2) + 1} dem={senateDem} rep={senateRep} totalSeats={L.upperSeats} potusParty={campaign.party} />
          </div>


          {/* Approval gauges */}
          <div className="grid sm:grid-cols-3 gap-3">
            <ApprovalCard label={`${L.legislature} approval`} value={Math.round(cong.congress_approval ?? 22)} />
            <ApprovalCard label={`${L.leaderTitleShort} approval in ${L.legislature}`} value={Math.round(cong.potus_congress_approval ?? 30)} />
            <ApprovalCard label="Party stability" value={Math.round(campaign.party_stability ?? 70)} />
          </div>

          {/* Leadership */}
          <div className="bg-card border border-border rounded-md">
            <div className="border-b border-border px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-2">
              <Gavel className="w-3.5 h-3.5" /> {isUK ? "Parliamentary Leadership" : "Congressional Leadership"}
            </div>
            <div className="divide-y divide-border">
              {leaders.length === 0 && <p className="p-4 text-xs text-muted-foreground italic">Leadership not yet seeded.</p>}
              {leaders.map(l => {
                const ap = Math.round(Number(l.approval) || 0);
                return (
                  <div key={l.role} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <div className="font-semibold text-sm">{l.name}</div>
                      <div className="text-xs text-muted-foreground">{l.role}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">approval</div>
                      <div className={`font-bold text-base ${ap >= 50 ? "text-success" : ap >= 30 ? "text-accent" : "text-destructive"}`}>{ap}%</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Legislative Calendar — Bills */}
          {(() => {
            const pending = bills.filter(b => b.status === "pending_signature");
            const recent = bills.filter(b => b.status !== "pending_signature").slice(0, 40);
            const houseTotal = houseDem + houseRep;
            const senateTotal = senateDem + senateRep;
            return (
              <div className="bg-card border border-border rounded-md">
                <div className="border-b border-border px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" /> Legislative Calendar
                  <span className="ml-auto text-[10px] normal-case tracking-normal text-muted-foreground/80 italic">
                    1 bill / week · unsigned bills become law next week
                  </span>
                </div>
                <div className="p-3 space-y-3">
                  {pending.length === 0 && (
                    <p className="text-xs text-muted-foreground italic text-center py-3">
                      No bill awaiting your signature. A new bill will be sent up next week.
                    </p>
                  )}
                  {pending.map(b => {
                    const houseMaj = Math.floor(houseTotal / 2) + 1;
                    const senateMaj = Math.floor(senateTotal / 2) + 1;
                    const fx = b.effects || {};
                    return (
                      <div key={b.id} className="border-l-4 border-accent bg-background rounded p-3">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="flex-1 min-w-0">
                            <div className="font-bold serif text-sm leading-tight">{b.title}</div>
                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">
                              {b.sponsor} · {b.topic.replace(/_/g, " ")}
                            </div>
                          </div>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                            b.sponsor_party === campaign.party ? "bg-success text-success-foreground" :
                            b.sponsor_party === "Bipartisan" ? "bg-accent text-accent-foreground" :
                            "bg-destructive text-destructive-foreground"
                          }`}>{b.sponsor_party}</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-snug mb-2">{b.summary}</p>
                        <div className="grid grid-cols-2 gap-2 mb-2 text-[11px]">
                          <VoteRow label="House" yea={b.house_yea} nay={b.house_nay} threshold={houseMaj} />
                          <VoteRow label="Senate" yea={b.senate_yea} nay={b.senate_nay} threshold={senateMaj} />
                        </div>
                        {Object.keys(fx).length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {Object.entries(fx).map(([k, v]: any) => (
                              <span key={k} className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${Number(v) >= 0 ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"}`}>
                                {k.replace(/_/g, " ")} {Number(v) >= 0 ? "+" : ""}{v}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => signOrVeto(b.id, true)} disabled={billBusy === b.id}
                            className="flex-1 bg-success hover:bg-success/90 text-success-foreground">
                            {billBusy === b.id ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Check className="w-3.5 h-3.5 mr-1.5" />}
                            Sign
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => signOrVeto(b.id, false)} disabled={billBusy === b.id} className="flex-1">
                            <X className="w-3.5 h-3.5 mr-1.5" /> Veto
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                  {recent.length > 0 && (
                    <div className="border-t border-dashed border-border pt-2 mt-2">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1.5">Recent action · tap to read the full text</div>
                      <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                        {recent.map(b => (
                          <button key={b.id} onClick={() => setViewBill(b)}
                            className="w-full flex items-center gap-2 text-[11px] text-left hover:bg-accent/10 rounded px-1.5 py-1 transition-colors">
                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                              b.status === "signed" ? "bg-success text-success-foreground" :
                              b.status === "vetoed" ? "bg-amber-600 text-white" :
                              b.status === "overridden" ? "bg-destructive text-destructive-foreground" :
                              "bg-muted text-muted-foreground"
                            }`}>{b.status === "overridden" ? "OVERRIDDEN" : b.status.replace(/_/g, " ").toUpperCase()}</span>
                            <span className="truncate flex-1 underline-offset-2 hover:underline">{b.title}</span>
                            <span className="text-muted-foreground shrink-0">W{b.week_resolved || b.week_proposed}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <PartyWhipPanel campaign={campaign} onChange={async () => { await loadBills(); onChange?.(); }} />



          {/* SOTU */}
          <div className="seal-border rounded-md p-4">
            <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
              <div>
                <div className="serif text-xl font-bold flex items-center gap-2">
                  <Mic className="w-4 h-4 text-accent" /> State of the Union
                  {!sotuAvailable && <Lock className="w-3.5 h-3.5 text-muted-foreground" />}
                </div>
                <div className="text-xs text-muted-foreground">
                  {sotuAvailable
                    ? "Available now — annual address before a joint session"
                    : `Locked. Unavailable for ${52 - weeksSince} more weeks (until week ${(lastSotuWeek ?? 0) + 52}).`}
                </div>
              </div>
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0}>
                      <Button onClick={() => setOpen(true)} disabled={!sotuAvailable} className="bg-gradient-gold text-accent-foreground">
                        {sotuAvailable ? <Mic className="w-4 h-4 mr-2" /> : <Lock className="w-4 h-4 mr-2" />}
                        Deliver SOTU
                      </Button>
                    </span>
                  </TooltipTrigger>
                  {!sotuAvailable && (
                    <TooltipContent>
                      Unavailable until week {(lastSotuWeek ?? 0) + 52} ({52 - weeksSince} weeks).
                      The SOTU is delivered annually.
                    </TooltipContent>
                  )}
                </Tooltip>
              </TooltipProvider>
            </div>
            {lastSotu && (
              <div className="mt-3 space-y-2 border-t border-border pt-3">
                <p className="text-sm italic text-muted-foreground">"{lastSotu.summary}"</p>
                <div className="space-y-1.5">
                  {(lastSotu.chamber_reactions || []).map((r: any, i: number) => (
                    <div key={i} className="text-xs border-l-2 border-accent pl-2 py-0.5">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="font-semibold">{r.who}</span>
                        <span className="text-muted-foreground">· {r.role}</span>
                        <span className={`${TONE[r.tone]?.cls || "bg-muted"} text-[10px] px-1.5 py-0.5 rounded ml-auto font-semibold`}>
                          {TONE[r.tone]?.label || r.tone}
                        </span>
                      </div>
                      <p className="italic text-muted-foreground">"{r.reaction}"</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {open && (
          <Dialog open onOpenChange={() => setOpen(false)}>
            <DialogContent>
              <DialogHeader><DialogTitle className="serif">{isUK ? "Address Parliament" : "Deliver the State of the Union"}</DialogTitle></DialogHeader>
              <p className="text-xs text-muted-foreground">Outline your priorities, accomplishments, and call-outs. The chamber will react in real time.</p>
              <Textarea rows={6} placeholder={isUK ? "Mr. Speaker, Honourable Members of the House…" : "Mr. Speaker, Madam Vice President, members of Congress…"} value={address} onChange={e => setAddress(e.target.value)} />
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={fire} disabled={busy || !address.trim()} className="bg-gradient-gold text-accent-foreground">
                  {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mic className="w-4 h-4 mr-2" />}
                  Deliver Address
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
        {viewBill && (
          <Dialog open onOpenChange={() => setViewBill(null)}>
            <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 bg-[hsl(38,38%,94%)] border-2 border-[hsl(38,18%,75%)]">
              <LawDocument bill={viewBill} campaign={campaign} />
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  );
};

function VoteRow({ label, yea, nay, threshold }: { label: string; yea: number; nay: number; threshold: number }) {
  const total = yea + nay;
  const pct = total > 0 ? (yea / total) * 100 : 0;
  const passed = yea >= threshold;
  return (
    <div>
      <div className="flex items-center justify-between text-[10px] mb-0.5">
        <span className="font-semibold text-muted-foreground">{label}</span>
        <span className={`font-mono font-bold ${passed ? "text-success" : "text-destructive"}`}>
          {yea}–{nay} {passed ? "✓" : "✗"}
        </span>
      </div>
      <div className="h-1.5 bg-destructive/30 rounded overflow-hidden">
        <div className="h-full bg-success" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[9px] text-muted-foreground mt-0.5">need {threshold} to pass</div>
    </div>
  );
}

function ChamberCard({ name, majority, dem, rep, totalSeats, potusParty }: any) {
  const total = dem + rep;
  const demPct = (dem / total) * 100;
  const potusInControl =
    (potusParty === "Democratic" && dem >= majority) ||
    (potusParty === "Republican" && rep >= majority);

  return (
    <div className="bg-card border border-border rounded-md p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{name}</div>
        {potusInControl
          ? <span className="text-[10px] bg-success text-success-foreground px-1.5 py-0.5 rounded font-semibold">YOUR PARTY</span>
          : <span className="text-[10px] bg-destructive text-destructive-foreground px-1.5 py-0.5 rounded font-semibold">OPPOSITION</span>}
      </div>
      <div className="flex items-end justify-between mb-1">
        <div><span className="text-2xl serif font-bold text-primary">{dem}</span><span className="text-xs text-muted-foreground"> Dem</span></div>
        <div className="text-right"><span className="text-2xl serif font-bold text-destructive">{rep}</span><span className="text-xs text-muted-foreground"> Rep</span></div>
      </div>

      <Hemicycle totalSeats={totalSeats} demSeats={dem} repSeats={rep} />

      <div className="h-1 bg-muted rounded overflow-hidden flex mt-1">
        <div className="bg-primary h-full" style={{ width: `${demPct}%` }} />
        <div className="bg-destructive h-full flex-1" />
      </div>
      <div className="text-[10px] text-muted-foreground mt-1">{majority} needed for majority</div>
    </div>
  );
}

// Parliamentary hemicycle: arranges seats in concentric semicircular arcs,
// filled left-to-right with Democrats then Republicans.
function Hemicycle({ totalSeats, demSeats, repSeats }: { totalSeats: number; demSeats: number; repSeats: number }) {
  const W = 300;
  const H = 160;
  const cx = W / 2;
  const cy = H - 10;
  const innerR = 50;
  const outerR = 135;

  // Choose number of arcs so seats per arc stay readable
  const rows = totalSeats <= 100 ? 5 : totalSeats <= 200 ? 7 : 9;
  const totalRendered = Math.min(totalSeats, demSeats + repSeats) || totalSeats;

  // Compute seat positions: distribute seats across rows proportionally to arc length.
  const radii: number[] = [];
  for (let i = 0; i < rows; i++) {
    radii.push(innerR + ((outerR - innerR) * i) / (rows - 1));
  }
  const arcLengths = radii.map(r => Math.PI * r);
  const sumLen = arcLengths.reduce((a, b) => a + b, 0);
  const seatsPerRow = arcLengths.map(l => Math.round((l / sumLen) * totalRendered));
  // Fix rounding to match total
  let diff = totalRendered - seatsPerRow.reduce((a, b) => a + b, 0);
  let i = 0;
  while (diff !== 0) {
    seatsPerRow[i % rows] += diff > 0 ? 1 : -1;
    diff += diff > 0 ? -1 : 1;
    i++;
  }

  // Build flat seat list, ordered from the political LEFT (π) to RIGHT (0).
  const seats: { x: number; y: number; idx: number }[] = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    const n = seatsPerRow[r];
    const radius = radii[r];
    for (let s = 0; s < n; s++) {
      // angle from π (left) down to 0 (right)
      const t = n === 1 ? 0.5 : s / (n - 1);
      const angle = Math.PI * (1 - t);
      const x = cx + radius * Math.cos(angle);
      const y = cy - radius * Math.sin(angle);
      seats.push({ x, y, idx: idx++ });
    }
  }
  // Sort seats by angular position (left → right) for fill order
  // currently they are grouped by row; resort by approximate angle
  seats.sort((a, b) => Math.atan2(cy - a.y, a.x - cx) > Math.atan2(cy - b.y, b.x - cx) ? -1 : 1);

  const seatR = totalSeats <= 100 ? 4.5 : totalSeats <= 200 ? 3.5 : 2.6;
  const demColor = "hsl(var(--primary))";
  const repColor = "hsl(var(--destructive))";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
      {seats.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={seatR}
          fill={i < demSeats ? demColor : repColor}
          opacity={0.95}
        />
      ))}
    </svg>
  );
}


function ApprovalCard({ label, value }: { label: string; value: number }) {
  const color = value >= 50 ? "text-success" : value >= 30 ? "text-accent" : "text-destructive";
  return (
    <div className="bg-card border border-border rounded-md p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
      <div className={`text-2xl serif font-bold ${color}`}>{value}%</div>
      <div className="h-1 bg-muted rounded overflow-hidden mt-1">
        <div className={`h-full ${value >= 50 ? "bg-success" : value >= 30 ? "bg-accent" : "bg-destructive"}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

// HIDDEN — only renders when military loyalty crosses the threshold.
// No menu reference, no documentation. The player only ever sees this if
// they've actively been cultivating military loyalty.
function StormCongressGate({ campaign, onChange }: any) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const loyalty = Number((campaign.military_stats || {}).loyalty ?? 75);
  const approval = Number(campaign.approval ?? 50);
  const dh = Number((campaign.stats || {}).democracy_health ?? 90);
  const regime = (campaign.mods || {}).regime;
  // Three conditions: loyalty >=70, AND (approval <=45 OR democracy_health <=55), AND not already a dictatorship.
  const meets = loyalty >= 70 && (approval <= 45 || dh <= 55) && regime !== "dictatorship";
  if (!meets) return null;

  const exec = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "storm_congress", campaign_id: campaign.id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data.succeeded) toast.success(data.message);
      else toast.error(data.message);
      onChange?.();
      setConfirming(false);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="relative rounded-lg border-2 border-dashed border-red-900/60 bg-gradient-to-br from-red-950/40 via-zinc-950/60 to-red-950/40 p-3">
      <div className="absolute top-2 right-2 text-[9px] uppercase tracking-[0.3em] text-red-300/60">— Off the books —</div>
      <div className="flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-red-400" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-red-100">The Generals Await Your Word</div>
          <div className="text-[11px] text-red-200/70">Loyalty {Math.round(loyalty)} · Approval {Math.round(approval)} · Democracy {Math.round(dh)}. They will move on the Capitol if you order it. There is no undoing this.</div>
        </div>
        {!confirming ? (
          <Button size="sm" variant="destructive" onClick={() => setConfirming(true)} disabled={busy}>Give the Order</Button>
        ) : (
          <div className="flex gap-1">
            <Button size="sm" variant="destructive" onClick={exec} disabled={busy}>
              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : "Confirm"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirming(false)} disabled={busy}>Stand down</Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function PartyWhipPanel({ campaign, onChange }: { campaign: any; onChange: () => void | Promise<void> }) {
  const detail = campaign.congress_detail || null;
  const detailSeats = detail ? Number(detail.house_dem || 0) + Number(detail.house_rep || 0) + Number(detail.senate_dem || 0) + Number(detail.senate_rep || 0) : 0;
  const cong = detail?.dissolved || detailSeats > 0 ? detail : (campaign.congress || {});
  const party = campaign.party;
  // Campaign seeding stores the President's caucus in Dem slots for Democratic
  // presidents and in Rep slots for every non-Dem/custom party. Do NOT exact-
  // match party names here; presets/custom parties often arrive as variants.
  const p = String(party || "");
  const isDem = /dem/i.test(p) && !/republic/i.test(p);
  const partyHouse = Number(
    cong.player_house ?? cong.party_house ?? cong.house_potus ?? (isDem ? cong.house_dem : cong.house_rep) ?? 0,
  );
  const partySenate = Number(
    cong.player_senate ?? cong.party_senate ?? cong.senate_potus ?? (isDem ? cong.senate_dem : cong.senate_rep) ?? 0,
  );
  const houseTotal = (cong.house_dem ?? 213) + (cong.house_rep ?? 222);
  const senateTotal = (cong.senate_dem ?? 47) + (cong.senate_rep ?? 53);
  const hPct = partyHouse / Math.max(1, houseTotal);
  const sPct = partySenate / Math.max(1, senateTotal);
  const hasPresence = partyHouse + partySenate > 0;
  const supermajority = hPct >= 0.66 && sPct >= 0.66;
  const termsRepealed = !!campaign?.mods?.term_limits_repealed;
  const isDictator = (campaign?.regime || "").toLowerCase() === "dictatorship";

  const [openSuggest, setOpenSuggest] = useState(false);
  const [topic, setTopic] = useState("");
  const [mot, setMot] = useState("");
  const [makeDept, setMakeDept] = useState(false);
  const [deptName, setDeptName] = useState("");
  const [deptRole, setDeptRole] = useState("");
  const [deptMission, setDeptMission] = useState("");
  const [busy, setBusy] = useState(false);

  const [openRepeal, setOpenRepeal] = useState(false);
  const [repealMot, setRepealMot] = useState("");
  const [repealBusy, setRepealBusy] = useState(false);

  const submitSuggest = async () => {
    if (!mot.trim()) return;
    setBusy(true);
    try {
      const body: any = { action: "party_suggest_bill", campaign_id: campaign.id, topic_label: topic, motivation: mot };
      if (makeDept && deptName.trim()) {
        body.create_department = { name: deptName.trim(), role_title: deptRole.trim() || `Secretary of ${deptName.trim()}`, mission: deptMission.trim() };
      }
      const { data, error } = await supabase.functions.invoke("potus-ai", { body });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (!data.ok) toast.error(data.reason || "Caucus declined to draft.");
      else if (data.status === "pending_signature") toast.success("Drafted and passed both chambers — awaiting your signature.");
      else if (data.status === "failed_house") toast.warning("Drafted, but failed in the House.");
      else if (data.status === "failed_senate") toast.warning("Cleared House, failed in the Senate.");
      setOpenSuggest(false); setTopic(""); setMot(""); setMakeDept(false); setDeptName(""); setDeptRole(""); setDeptMission("");
      await onChange();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const submitRepeal = async () => {
    if (!repealMot.trim()) return;
    setRepealBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "congress_repeal_term_limits", campaign_id: campaign.id, motivation: repealMot },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (data.status === "ratified") toast.success("22nd Amendment REPEALED — term limits no longer apply.");
      else toast.error(data.reason || "The amendment failed ratification.");
      setOpenRepeal(false); setRepealMot("");
      await onChange();
    } catch (e: any) { toast.error(e.message); }
    finally { setRepealBusy(false); }
  };

  return (
    <div className="bg-card border border-border rounded-md">
      <div className="border-b border-border px-4 py-2 text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-2">
        <Gavel className="w-3.5 h-3.5" /> Party Whip · Direct your caucus
      </div>
      <div className="p-3 space-y-2 text-xs">
        {!hasPresence && (
          <p className="italic text-muted-foreground">Your party holds no seats — you have no caucus to whip in this chamber.</p>
        )}
        {hasPresence && (
          <>
            <p className="text-muted-foreground">
              Your party · <b className="text-foreground">{partyHouse}/{houseTotal}</b> House · <b className="text-foreground">{partySenate}/{senateTotal}</b> Senate
              {supermajority && <span className="ml-2 text-success font-bold">SUPERMAJORITY</span>}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" onClick={() => setOpenSuggest(true)} className="bg-accent text-accent-foreground">
                <FileText className="w-3.5 h-3.5 mr-1.5" /> Suggest Legislation
              </Button>
              {!isDictator && !termsRepealed && (
                <Button size="sm" onClick={() => setOpenRepeal(true)} disabled={!supermajority}
                  className="bg-[#5a2a13] text-[#f6e7c3] hover:bg-[#7a3a1f] disabled:opacity-40">
                  <AlertTriangle className="w-3.5 h-3.5 mr-1.5" /> Move to Repeal 22nd Amendment
                  {!supermajority && <span className="ml-2 text-[10px] opacity-70">(needs 2/3 both chambers)</span>}
                </Button>
              )}
              {termsRepealed && <span className="text-[11px] text-success font-bold self-center">✓ 22nd Amendment repealed — unlimited terms.</span>}
            </div>
          </>
        )}
      </div>

      {openSuggest && (
        <Dialog open onOpenChange={() => setOpenSuggest(false)}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle className="serif">Suggest Legislation to Your Caucus</DialogTitle></DialogHeader>
            <p className="text-xs text-muted-foreground">Draft-likelihood and passage depend on your approval, party loyalty, and seat count.</p>
            <div className="space-y-2">
              <input className="w-full bg-background border border-border rounded px-2 py-1.5 text-sm" placeholder="Short topic (e.g. tax cut, gun reform, AI safety)" value={topic} onChange={e=>setTopic(e.target.value)} maxLength={80} />
              <Textarea rows={4} placeholder="Why your caucus should run with this — be persuasive." value={mot} onChange={e => setMot(e.target.value)} maxLength={800} />
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={makeDept} onChange={e=>setMakeDept(e.target.checked)} />
                <span>This bill <b>creates a new Cabinet Department</b></span>
              </label>
              {makeDept && (
                <div className="space-y-1.5 border-l-2 border-accent pl-2">
                  <input className="w-full bg-background border border-border rounded px-2 py-1 text-sm" placeholder="Department name (e.g. Artificial Intelligence)" value={deptName} onChange={e=>setDeptName(e.target.value)} maxLength={50} />
                  <input className="w-full bg-background border border-border rounded px-2 py-1 text-sm" placeholder={`Secretary title (defaults to "Secretary of ${deptName||"…"}")`} value={deptRole} onChange={e=>setDeptRole(e.target.value)} maxLength={70} />
                  <Textarea rows={2} placeholder="Mission / scope of the department" value={deptMission} onChange={e=>setDeptMission(e.target.value)} maxLength={220} />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpenSuggest(false)}>Cancel</Button>
              <Button onClick={submitSuggest} disabled={busy || !mot.trim() || (makeDept && !deptName.trim())} className="bg-accent text-accent-foreground">
                {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}
                Whip the caucus
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {openRepeal && (
        <Dialog open onOpenChange={() => setOpenRepeal(false)}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle className="serif">Repeal the 22nd Amendment</DialogTitle></DialogHeader>
            <p className="text-xs text-muted-foreground">A constitutional amendment requires 2/3 in both chambers and ratification. Make the case — history is watching.</p>
            <Textarea rows={5} placeholder="Your address to Congress on why presidential term limits should be removed…" value={repealMot} onChange={e=>setRepealMot(e.target.value)} maxLength={1200} />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOpenRepeal(false)}>Cancel</Button>
              <Button onClick={submitRepeal} disabled={repealBusy || !repealMot.trim()} className="bg-[#5a2a13] text-[#f6e7c3]">
                {repealBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <AlertTriangle className="w-4 h-4 mr-2" />}
                Move for ratification
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
