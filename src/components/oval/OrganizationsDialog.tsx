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
          <div className="flex-1 overflow-hidden p-5 grid gap-5 lg:grid-cols-[320px_1fr]">
            <div className="overflow-y-auto rounded-[28px] border border-white/10 bg-slate-950/80 p-4 shadow-[0_24px_80px_rgba(0,0,0,0.25)]">
              <div className="mb-4 border-b border-white/10 pb-4">
                <p className="text-[10px] uppercase tracking-[0.35em] text-slate-400">Organizations</p>
                <h3 className="mt-3 text-xl font-semibold text-white">Browse the global menu</h3>
              </div>
              <div className="space-y-3">
                {orgs.map(o => (
                  <OrgCard key={o.key} org={o} year={year} onOpen={() => o.key === "un" ? onOpenUN?.() : setActive(o)} />
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-white/10 bg-slate-950/70 p-8 text-slate-300 shadow-[0_24px_80px_rgba(0,0,0,0.22)]">
              <p className="text-[10px] uppercase tracking-[0.35em] text-slate-400">Organization details</p>
              <h3 className="mt-3 text-3xl font-bold text-white">Select an institution</h3>
              <p className="mt-5 leading-7 text-slate-400">This view now behaves like a classic vertical menu. Pick an institution from the left to inspect its leader, membership, and operations. The UN entry opens the UN Chamber instantly.</p>
              <div className="mt-8 grid gap-4">
                <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                  <div className="text-sm uppercase tracking-[0.35em] text-slate-400">Quick tip</div>
                  <p className="mt-3 text-sm text-slate-200">The list is ordered by global relevance. UN is highlighted for direct chamber access.</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-white/5 p-5">
                  <div className="text-sm uppercase tracking-[0.35em] text-slate-400">Navigation</div>
                  <p className="mt-3 text-sm text-slate-200">Use the left menu to open each organization. Use the back button once you select an organization to return to the menu.</p>
                </div>
              </div>
            </div>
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
      className="group flex w-full items-center justify-between gap-4 rounded-3xl border border-white/10 bg-slate-950/80 px-5 py-4 text-left transition-all duration-200 hover:border-sky-400/40 hover:bg-slate-900/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/20">
      <div className="flex items-center gap-4">
        <div className="grid h-14 w-14 place-items-center rounded-3xl bg-white/5 text-3xl" style={{ color: `hsl(${org.theme.primary})` }}>{org.theme.emoji}</div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.35em] text-slate-400">{org.shortName}</p>
          <h3 className="text-base font-semibold text-white">{org.name}</h3>
          <p className="mt-2 max-w-[280px] text-sm leading-6 text-slate-400 line-clamp-2">{org.blurb}</p>
        </div>
      </div>

      <div className="flex flex-col items-end gap-2">
        <Badge className={isMember ? "bg-emerald-500 text-white text-[10px]" : "bg-white/5 text-white/70 text-[10px] border border-white/10"}>
          {isMember ? "US MEMBER" : "Non-member"}
        </Badge>
        {isUN && <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs uppercase tracking-[0.35em] text-cyan-200">UN</span>}
        <span className="text-[11px] text-slate-400">{leader ? leader.name : `${org.founded} founded`}</span>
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
      <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr] mb-4">
        <Card className="p-6 bg-slate-950/90 border border-white/10 text-white shadow-[0_20px_80px_rgba(0,0,0,0.22)]">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-5">
              <div className="grid h-24 w-24 place-items-center rounded-3xl bg-white/10 text-6xl shadow-2xl" style={{ color: `hsl(${org.theme.primary})` }}>{org.theme.emoji}</div>
              <div className="space-y-3">
                <div className="text-[10px] uppercase tracking-[0.4em] text-slate-400">Founded {org.founded}{org.dissolved ? ` · Dissolved ${org.dissolved}` : ""}</div>
                <h2 className="serif text-4xl font-black text-white">{org.name}</h2>
                <p className="max-w-3xl text-sm leading-7 text-slate-300 italic">{org.theme.motto || org.blurb}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Badge className={org.usMember ? "bg-emerald-500 text-white" : "bg-white/10 text-white border border-white/15"}>
                {org.usMember ? "★ US MEMBER" : "Non-member"}
              </Badge>
              <span className="rounded-full border border-white/10 bg-white/5 px-4 py-1 text-[11px] uppercase tracking-[0.35em] text-slate-300">{org.shortName}</span>
              {leader && <span className="rounded-full border border-white/10 bg-white/5 px-4 py-1 text-[11px] text-slate-300">Leader: {leader.name}</span>}
            </div>

            {org.key === "un" && (
              <div className="rounded-3xl border border-cyan-500/20 bg-cyan-500/10 p-5 text-slate-100">
                <div className="text-sm uppercase tracking-[0.35em] text-cyan-200">United Nations</div>
                <div className="mt-3 text-2xl font-semibold">Open the UN Chamber directly from here.</div>
                <p className="mt-2 text-sm text-slate-200/80">Use the Security Council floor to make resolutions, lobby members, and influence global votes.</p>
                <Button size="sm" onClick={onOpenUN} className="mt-5 bg-cyan-500 text-white hover:bg-cyan-400">
                  <Send className="w-3.5 h-3.5 mr-1.5" /> Open UN Chamber
                </Button>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6 bg-white/5 border-white/10 text-white shadow-[0_20px_60px_rgba(0,0,0,0.22)]">
          <div className="space-y-5">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">Membership status</div>
              {org.usMember ? (
                <div className="flex items-center gap-3 rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-200">
                  <CheckCircle2 className="w-5 h-5" /> <span className="font-semibold">United States is a member</span>
                </div>
              ) : (
                <div className="rounded-3xl border border-white/10 bg-white/5 p-4 text-slate-200">
                  <p className="text-sm text-slate-300">The US is not a member. Estimated acceptance odds if you petition:</p>
                  <div className="mt-4 text-5xl font-black" style={{ color: chance >= 60 ? "hsl(140 60% 60%)" : chance >= 25 ? "hsl(42 90% 60%)" : "hsl(0 70% 60%)" }}>
                    {chance}%
                  </div>
                  <p className="mt-2 text-[11px] uppercase tracking-[0.35em] text-slate-400">
                    {chance < 20 ? "Diplomatically improbable." : chance < 60 ? "Long shot — would require leverage." : "Likely acceptance."}
                  </p>
                  {!reqResult ? (
                    <Button size="sm" onClick={requestJoin} disabled={busy} className="mt-5 w-full bg-sky-500 text-white hover:bg-sky-400">
                      {busy ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Petitioning…</> : "Request Membership"}
                    </Button>
                  ) : (
                    <div className={`mt-5 rounded-2xl border p-3 text-sm ${reqResult.accepted ? "border-emerald-500/40 bg-emerald-900/30 text-emerald-100" : "border-red-500/40 bg-red-900/30 text-red-100"}`}>
                      {reqResult.accepted ? (
                        <><CheckCircle2 className="w-4 h-4 inline mr-2" /> Accepted. Diplomatic memo dispatched — formal accession at next session.</>
                      ) : (
                        <><XCircle className="w-4 h-4 inline mr-2" /> Petition declined. Try again later or shore up relations first.</>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 bg-white/5 border-white/10 text-white">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-3">Membership snapshot</div>
          <div className="flex flex-wrap gap-2">
            {members.map((m, i) => (
              <span key={i} className="rounded-full bg-white/5 px-3 py-2 text-[11px] text-white/80" style={{ border: `1px solid hsl(${org.theme.primary} / 0.35)` }}>{m}</span>
            ))}
          </div>
        </Card>

        <Card className="p-5 bg-white/5 border-white/10 text-white">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-3">Operations available</div>
          <ul className="space-y-3 text-sm text-white/80">
            {org.features.map(f => <li key={f} className="flex items-start gap-2"><span className="mt-1 text-sky-300">▸</span>{f}</li>)}
          </ul>
        </Card>

        <Card className="p-5 bg-white/5 border-white/10 text-white">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-3">Quick facts</div>
          <div className="space-y-3 text-sm text-white/80">
            <div className="rounded-2xl bg-white/5 p-3">Founded: {org.founded}</div>
            {org.dissolved && <div className="rounded-2xl bg-white/5 p-3">Dissolved: {org.dissolved}</div>}
            <div className="rounded-2xl bg-white/5 p-3">Membership: {org.usMember ? "United States" : "Non-member"}</div>
            {leader && <div className="rounded-2xl bg-white/5 p-3">Leader: {leader.name}</div>}
          </div>
        </Card>
      </div>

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
