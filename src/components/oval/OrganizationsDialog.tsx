import { useMemo, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle2, XCircle, Send, Loader2, Globe2 } from "lucide-react";
import { toast } from "sonner";
import { organizationsForYear, orgLeader, orgMembersForYear, acceptanceChance, unscP5, unscE10, type OrgDef } from "@/lib/orgs";
import { yearOf } from "@/lib/eras";

export const OrganizationsDialog = ({ campaign, onClose, onOpenUN }: any) => {
  const year = yearOf(campaign.start_year || 2026, campaign.current_week || 1);
  const orgs = useMemo(() => organizationsForYear(year), [year]);
  const [active, setActive] = useState<OrgDef | null>(null);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-5xl h-[92vh] flex flex-col p-0 border-0 overflow-hidden bg-gradient-to-b from-slate-950 to-slate-900 text-white">
        <div className="px-6 py-5 border-b border-white/10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-3xl bg-cyan-500/10 p-3 text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.16)]">
              <Globe2 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.35em] text-cyan-300/70">International Organizations · {year}</div>
              <h2 className="serif text-3xl font-bold tracking-tight">Multilateral Affairs</h2>
              <p className="mt-2 max-w-2xl text-sm text-white/70">Review global institutions, monitor membership, and open the United Nations chamber directly from here.</p>
            </div>
          </div>
          {active && (
            <Button variant="ghost" size="sm" onClick={() => setActive(null)} className="text-white hover:bg-white/10">
              <ArrowLeft className="w-4 h-4 mr-1" /> All organizations
            </Button>
          )}
        </div>

        {!active ? (
          <div className="flex-1 overflow-y-auto p-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {orgs.map(o => (
              <OrgCard key={o.key} org={o} year={year} onOpen={() => o.key === "un" ? onOpenUN?.() : setActive(o)} />
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5">
            <OrgDetail org={active} year={year} approval={campaign.approval ?? 50} campaign={campaign} onOpenUN={onOpenUN} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

function OrgCard({ org, year, onOpen }: { org: OrgDef; year: number; onOpen: () => void }) {
  const leader = orgLeader(org, year);
  const isMember = org.usMember;
  const isUN = org.key === "un";

  return (
    <button onClick={onOpen}
      className="group text-left rounded-3xl border border-white/10 bg-white/5 p-5 transition-all duration-200 hover:-translate-y-1 hover:border-cyan-400/40 hover:shadow-[0_20px_70px_rgba(34,211,238,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40"
      style={{ background: `linear-gradient(135deg, hsl(${org.theme.primary} / 0.18), hsl(${org.theme.primary} / 0.05))` }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-white/10 flex items-center justify-center text-2xl shadow-sm" style={{ color: `hsl(${org.theme.primary})` }}>{org.theme.emoji}</div>
          <div>
            <div className="font-semibold text-sm text-white">{org.shortName}</div>
            <div className="text-[10px] uppercase tracking-[0.35em] text-white/50">{org.name}</div>
          </div>
        </div>
        <Badge className={isMember ? "bg-emerald-500 text-white text-[10px]" : "bg-white/5 text-white/70 text-[10px] border border-white/10"}>
          {isMember ? "US MEMBER" : "Non-member"}
        </Badge>
      </div>

      <p className="mt-4 text-sm leading-6 text-white/70 line-clamp-3">{org.blurb}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/60">
        {leader && <span className="rounded-full bg-white/5 px-2 py-1">Leader: {leader.name}</span>}
        <span className="rounded-full bg-white/5 px-2 py-1">{org.founded} founded</span>
        {isUN && <span className="rounded-full bg-cyan-500/15 px-2 py-1 text-cyan-200">Open UN Chamber</span>}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-[0.35em] text-white/50">{isUN ? "Security Council" : "Global body"}</span>
        <span className="text-[11px] text-sky-300">{isUN ? "Tap to enter" : "Explore"}</span>
      </div>
    </button>
  );
}

function OrgDetail({ org, year, approval, campaign, onOpenUN }: { org: OrgDef; year: number; approval: number; campaign: any; onOpenUN?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [reqResult, setReqResult] = useState<null | { accepted: boolean; chance: number }>(null);
  const leader = orgLeader(org, year);
  const members = orgMembersForYear(org, year);
  const chance = acceptanceChance(org, approval);

  const requestJoin = async () => {
    setBusy(true);
    await new Promise(r => setTimeout(r, 900));
    const roll = Math.random() * 100;
    const accepted = roll < chance;
    setReqResult({ accepted, chance });
    setBusy(false);
    toast[accepted ? "success" : "error"](
      accepted ? `${org.shortName}: application accepted (rolled ${roll.toFixed(0)} vs ${chance}%).` :
                 `${org.shortName}: application declined (rolled ${roll.toFixed(0)} vs ${chance}%).`
    );
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className={`rounded-[32px] p-6 bg-gradient-to-br ${org.theme.bg} relative overflow-hidden mb-6`}>
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at center, white 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
        <div className="relative grid gap-6 lg:grid-cols-[auto_1fr] items-start">
          <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10 text-5xl shadow-xl" style={{ color: `hsl(${org.theme.primary})` }}>{org.theme.emoji}</div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.4em] text-white/70">Founded {org.founded}{org.dissolved ? ` · Dissolved ${org.dissolved}` : ""}</div>
            <h2 className="serif text-4xl font-black text-white drop-shadow-sm mt-3">{org.name}</h2>
            <p className="text-sm text-white/80 mt-3 max-w-3xl italic">{org.theme.motto || org.blurb}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Badge className={org.usMember ? "bg-emerald-500 text-white" : "bg-white/10 text-white border border-white/15"}>
                {org.usMember ? "★ US MEMBER" : "Non-member"}
              </Badge>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.35em] text-white/70">{org.shortName}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card className="p-5 bg-white/5 border-white/10 text-white">
          <div className="flex flex-col gap-6">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/50 mb-2">Leadership · {year}</div>
              {leader ? (
                <>
                  <div className="font-bold text-2xl">{leader.name}</div>
                  <div className="text-sm text-white/70 mt-1">{leader.title}</div>
                </>
              ) : (
                <div className="text-sm text-white/60 italic">No standing leader.</div>
              )}
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/50 mb-2">Membership snapshot</div>
              <div className="flex flex-wrap gap-2">
                {members.map((m, i) => (
                  <span key={i} className="rounded-full bg-white/5 px-3 py-1 text-[11px] text-white/80" style={{ border: `1px solid hsl(${org.theme.primary} / 0.35)` }}>{m}</span>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/50 mb-2">Operations available</div>
              <ul className="text-sm space-y-2 text-white/80">
                {org.features.map(f => <li key={f} className="flex items-start gap-2"><span className="mt-1 text-sky-300">▸</span>{f}</li>)}
              </ul>
            </div>

            {org.key === "un" && (
              <Button size="sm" onClick={onOpenUN} className="mt-4 w-full bg-cyan-500 text-white hover:bg-cyan-400">
                <Send className="w-3.5 h-3.5 mr-1.5" /> Open the UN Chamber
              </Button>
            )}
          </div>
        </Card>

        <Card className="p-5 bg-white/5 border-white/10 text-white">
          <div className="space-y-4">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/50 mb-2">Membership status</div>
              {org.usMember ? (
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="w-5 h-5" /> <span className="font-semibold">United States is a member</span>
                </div>
              ) : (
                <div className="text-sm text-white/80">The US is not a member. Estimated acceptance odds if you petition:</div>
              )}
            </div>

            {!org.usMember && (
              <>
                <div className="text-5xl font-black" style={{ color: chance >= 60 ? "hsl(140 60% 60%)" : chance >= 25 ? "hsl(42 90% 60%)" : "hsl(0 70% 60%)" }}>
                  {chance}%
                </div>
                <div className="text-[10px] text-white/50">
                  {chance < 20 && "Diplomatically improbable."}
                  {chance >= 20 && chance < 60 && "Long shot — would require leverage."}
                  {chance >= 60 && "Likely acceptance."}
                </div>
                {!reqResult ? (
                  <Button size="sm" onClick={requestJoin} disabled={busy} className="mt-3 w-full bg-sky-500 text-white hover:bg-sky-400">
                    {busy ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Petitioning…</> : "Request Membership"}
                  </Button>
                ) : (
                  <div className={`mt-3 rounded-xl border p-3 text-xs ${reqResult.accepted ? "border-emerald-500/40 bg-emerald-900/30" : "border-red-500/40 bg-red-900/30"}`}>
                    {reqResult.accepted ? (
                      <><CheckCircle2 className="w-4 h-4 inline mr-1" /> Accepted. Diplomatic memo dispatched — formal accession at next session.</>
                    ) : (
                      <><XCircle className="w-4 h-4 inline mr-1" /> Petition declined. Try again later or shore up relations first.</>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Org-specific intel panel */}
      <div className="px-5 pb-6">
        {org.key === "nato" && <NatoPanel year={year} />}
        {org.key === "g7" && <G7Panel year={year} />}
        {org.key === "opec" && <OpecPanel />}
        {org.key === "warsaw" && <WarsawPanel />}
        {org.key === "brics" && <BricsPanel />}
        {(org.key === "asean" || org.key === "au" || org.key === "eec" || org.key === "g20" || org.key === "gatt_wto") && <GenericPanel org={org} year={year} />}
      </div>
    </div>
  );
}

// ─────── per-org panels ───────
function NatoPanel({ year }: { year: number }) {
  return (
    <Card className="p-5 bg-gradient-to-br from-[hsl(215,70%,18%)] to-[hsl(215,80%,8%)] border-cyan-700/30 text-white">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
        <div className="text-[10px] uppercase tracking-widest text-cyan-300">Article 5 Status · {year}</div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="bg-black/30 rounded p-3"><div className="text-[10px] text-white/50 uppercase">Alliance posture</div><div className="font-bold mt-0.5">{year >= 2022 ? "Heightened (Russia/Ukraine)" : year < 1991 ? "Cold War standoff" : "Stable peacetime"}</div></div>
        <div className="bg-black/30 rounded p-3"><div className="text-[10px] text-white/50 uppercase">Eastern flank</div><div className="font-bold mt-0.5">{year < 1991 ? "Fulda Gap watch" : year < 2004 ? "Partnership for Peace" : "Forward-deployed"}</div></div>
      </div>
    </Card>
  );
}
function G7Panel({ year }: { year: number }) {
  return (
    <Card className="p-5 bg-gradient-to-br from-amber-900/30 to-yellow-900/10 border-amber-700/30 text-white">
      <div className="text-[10px] uppercase tracking-widest text-amber-300 mb-2">Summit Agenda · {year}</div>
      <ul className="text-sm space-y-1 text-white/80">
        <li>▸ Joint communiqué draft circulated by the host delegation</li>
        <li>▸ Bilateral pull-aside slots: 4 confirmed</li>
        <li>▸ Family photo: scheduled, lighting confirmed</li>
      </ul>
    </Card>
  );
}
function OpecPanel() {
  return (
    <Card className="p-5 bg-gradient-to-br from-orange-900/30 to-black border-orange-700/30 text-white">
      <div className="text-[10px] uppercase tracking-widest text-orange-300 mb-2">Spot Brent · approximate</div>
      <div className="font-mono text-3xl text-orange-400">$74.20/bbl</div>
      <div className="text-xs text-white/60 mt-1">Quota whispers from Vienna · next meeting in 6 weeks.</div>
    </Card>
  );
}
function WarsawPanel() {
  return (
    <Card className="p-5 bg-gradient-to-br from-red-950 to-stone-950 border-red-700/30 text-white">
      <div className="text-[10px] uppercase tracking-widest text-red-300 mb-2">CIA Brief · Adversary Bloc</div>
      <p className="text-sm text-white/80">Soviet-led mutual defense pact. US can only observe — no accession possible.</p>
    </Card>
  );
}
function BricsPanel() {
  return (
    <Card className="p-5 bg-gradient-to-br from-rose-900/40 to-amber-900/20 border-rose-700/30 text-white">
      <div className="text-[10px] uppercase tracking-widest text-rose-300 mb-2">Counter-Bloc Watch</div>
      <p className="text-sm text-white/80">Explicitly framed as an alternative to the US-led order. New Development Bank challenges IMF terms.</p>
    </Card>
  );
}
function GenericPanel({ org, year }: { org: OrgDef; year: number }) {
  return (
    <Card className="p-5 bg-white/5 border-white/10 text-white">
      <div className="text-[10px] uppercase tracking-widest text-white/50 mb-2">Briefing · {year}</div>
      <p className="text-sm text-white/80">{org.blurb}</p>
    </Card>
  );
}
