import { useMemo, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle2, XCircle, Send, Loader2, Globe2, Plus, Flag as FlagIcon } from "lucide-react";
import { toast } from "sonner";
import { organizationsForYear, orgLeader, orgMembersForYear, acceptanceChance, type OrgDef } from "@/lib/orgs";
import { yearOf } from "@/lib/eras";

/**
 * Vertical, themed organizations menu.
 * - One row per organization, each row themed to that org (flag, gradient).
 * - Member orgs are visible on the main list.
 * - Non-member orgs hide behind a single "Join an Organization" button.
 * - Each org opens a dedicated themed detail panel.
 */
export const OrganizationsDialog = ({ campaign, onClose, onOpenUN }: any) => {
  const year = yearOf(campaign.start_year || 2026, campaign.current_week || 1);
  const orgs = useMemo(() => organizationsForYear(year), [year]);
  const [active, setActive] = useState<OrgDef | null>(null);
  const [joinMenu, setJoinMenu] = useState(false);

  const members = orgs.filter(o => o.usMember);
  const nonMembers = orgs.filter(o => !o.usMember);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl h-[92vh] flex flex-col p-0 border-0 overflow-hidden bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 text-white">
        <header className="px-6 py-4 border-b border-white/10 flex items-center gap-3">
          <div className="rounded-2xl bg-cyan-500/10 p-2 text-cyan-300">
            <Globe2 className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] uppercase tracking-[0.35em] text-cyan-300/70">International Affairs · {year}</div>
            <h2 className="serif text-2xl font-bold tracking-tight truncate">Organizations</h2>
          </div>
          {(active || joinMenu) && (
            <Button variant="ghost" size="sm" onClick={() => { setActive(null); setJoinMenu(false); }} className="text-white hover:bg-white/10">
              <ArrowLeft className="w-4 h-4 mr-1" /> Back
            </Button>
          )}
        </header>

        {/* Main list */}
        {!active && !joinMenu && (
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            <div className="text-[10px] uppercase tracking-[0.35em] text-slate-400 px-2 mb-1">US Memberships</div>
            {members.map(o => (
              <OrgRow key={o.key} org={o} year={year}
                onOpen={() => o.key === "un" ? onOpenUN?.() : setActive(o)} />
            ))}

            {/* Join button — same size as org rows */}
            <button onClick={() => setJoinMenu(true)}
              className="group w-full mt-3 rounded-2xl border border-dashed border-white/20 bg-white/[0.03] hover:border-cyan-400/60 hover:bg-cyan-500/5 transition-all px-5 py-4 flex items-center gap-4 text-left">
              <div className="w-14 h-10 rounded-md bg-white/5 border border-white/10 grid place-items-center text-cyan-300">
                <Plus className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="text-[11px] uppercase tracking-[0.35em] text-cyan-300/70">Diplomatic Petition</div>
                <h3 className="text-base font-semibold text-white">Join an Organization</h3>
                <p className="text-xs text-slate-400 mt-0.5">Petition for membership in {nonMembers.length} non-member bodies.</p>
              </div>
            </button>
          </div>
        )}

        {/* Join submenu */}
        {!active && joinMenu && (
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            <div className="text-[10px] uppercase tracking-[0.35em] text-slate-400 px-2 mb-1">Petition for Membership</div>
            {nonMembers.length === 0 && <p className="text-sm text-slate-400 px-3 py-6 text-center">The United States is already in every active organization this era.</p>}
            {nonMembers.map(o => (
              <OrgRow key={o.key} org={o} year={year} onOpen={() => setActive(o)} />
            ))}
          </div>
        )}

        {/* Detail */}
        {active && (
          <div className="flex-1 overflow-y-auto">
            <OrgDetail org={active} year={year} approval={campaign.approval ?? 50} onOpenUN={onOpenUN} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

// ──────────────────────────── Row ────────────────────────────
function OrgRow({ org, year, onOpen }: { org: OrgDef; year: number; onOpen: () => void }) {
  const leader = orgLeader(org, year);
  const grad = org.theme.bg; // e.g. "from-[hsl(...)] to-[hsl(...)]"
  return (
    <button onClick={onOpen}
      className={`group w-full rounded-2xl border border-white/10 bg-gradient-to-r ${grad} hover:border-white/30 hover:brightness-110 transition-all px-5 py-4 flex items-center gap-4 text-left shadow-lg shadow-black/30`}>
      <OrgFlag org={org} className="w-14 h-10 shrink-0 rounded-md overflow-hidden border border-white/30 shadow-md bg-white/10" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-white truncate">{org.shortName}</h3>
          {org.usMember ? (
            <Badge className="bg-emerald-500/90 text-white text-[9px] tracking-wider px-1.5 py-0">MEMBER</Badge>
          ) : (
            <Badge className="bg-white/10 text-white/70 text-[9px] tracking-wider border border-white/20 px-1.5 py-0">PETITION</Badge>
          )}
        </div>
        <p className="text-xs text-white/80 truncate">{org.name}</p>
        <p className="text-[11px] text-white/60 truncate mt-0.5">{leader ? `${leader.title}: ${leader.name}` : `Founded ${org.founded}`}</p>
      </div>
      <ArrowLeft className="w-4 h-4 text-white/60 rotate-180 group-hover:translate-x-0.5 transition-transform" />
    </button>
  );
}

function OrgFlag({ org, className }: { org: OrgDef; className?: string }) {
  const [err, setErr] = useState(false);
  const base = `${className} rounded-lg overflow-hidden ring-1 ring-white/40 shadow-[0_4px_14px_-2px_rgba(0,0,0,0.6)]`;
  if (org.theme.flag && !err) {
    return (
      <img
        src={org.theme.flag}
        alt={`${org.shortName} flag`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setErr(true)}
        className={`${base} object-cover bg-white`}
      />
    );
  }
  return (
    <div className={`${base} grid place-items-center font-black text-white text-xs bg-gradient-to-br`}
      style={{ backgroundImage: `linear-gradient(135deg, hsl(${org.theme.primary}), hsl(${org.theme.primary} / 0.55))` }}>
      {org.shortName.slice(0, 2).toUpperCase()}
    </div>
  );
}

// ──────────────────────────── Detail ────────────────────────────
function OrgDetail({ org, year, approval, onOpenUN }: { org: OrgDef; year: number; approval: number; onOpenUN?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [reqResult, setReqResult] = useState<null | { accepted: boolean; chance: number }>(null);
  const leader = orgLeader(org, year);
  const members = orgMembersForYear(org, year);
  const chance = acceptanceChance(org, approval);
  const grad = org.theme.bg;

  const requestJoin = async () => {
    setBusy(true);
    await new Promise(r => setTimeout(r, 900));
    const roll = Math.random() * 100;
    const accepted = roll < chance;
    setReqResult({ accepted, chance });
    setBusy(false);
    toast[accepted ? "success" : "error"](
      accepted ? `${org.shortName}: application accepted (rolled ${roll.toFixed(0)} vs ${chance}%).`
               : `${org.shortName}: application declined (rolled ${roll.toFixed(0)} vs ${chance}%).`
    );
  };

  return (
    <div>
      {/* Themed hero banner */}
      <div className={`bg-gradient-to-br ${grad} px-6 py-6 border-b border-white/10`}>
        <div className="flex items-center gap-5">
          <OrgFlag org={org} className="w-24 h-16 rounded-md overflow-hidden border-2 border-white/40 shadow-2xl bg-white/10" />
          <div className="flex-1 min-w-0">
            <div className="text-[10px] uppercase tracking-[0.4em] text-white/70">Founded {org.founded}{org.dissolved ? ` · Dissolved ${org.dissolved}` : ""}</div>
            <h2 className="serif text-3xl font-black text-white truncate">{org.name}</h2>
            {org.theme.motto && <p className="text-xs italic text-white/80 mt-1">"{org.theme.motto}"</p>}
            <div className="flex flex-wrap gap-2 mt-3">
              <Badge className={org.usMember ? "bg-emerald-500 text-white" : "bg-white/15 text-white border border-white/30"}>
                {org.usMember ? "★ US MEMBER" : "Non-member"}
              </Badge>
              <span className="rounded-full border border-white/20 bg-black/20 px-3 py-0.5 text-[10px] uppercase tracking-[0.3em] text-white/90">{org.category}</span>
              {leader && <span className="rounded-full border border-white/20 bg-black/20 px-3 py-0.5 text-[10px] text-white/90">{leader.title}: {leader.name}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Per-org themed body */}
      <div className="p-5 space-y-4">
        <OrgPanel org={org} year={year} />

        {org.key === "un" && (
          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-[0.35em] text-cyan-200">United Nations Chamber</div>
              <p className="text-sm text-white/90 mt-1">Open the Security Council floor for resolutions and votes.</p>
            </div>
            <Button size="sm" onClick={onOpenUN} className="bg-cyan-500 text-white hover:bg-cyan-400">
              <Send className="w-3.5 h-3.5 mr-1.5" /> Open Chamber
            </Button>
          </div>
        )}

        {/* Membership petition */}
        {!org.usMember && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Petition for membership</div>
            <div className="mt-2 flex items-center gap-4 flex-wrap">
              <div className="text-4xl font-black" style={{ color: chance >= 60 ? "hsl(140 60% 60%)" : chance >= 25 ? "hsl(42 90% 60%)" : "hsl(0 70% 60%)" }}>{chance}%</div>
              <p className="text-xs text-slate-300 flex-1 min-w-[200px]">
                {chance < 20 ? "Diplomatically improbable." : chance < 60 ? "Long shot — would require leverage." : "Likely acceptance."}
              </p>
              {!reqResult ? (
                <Button size="sm" onClick={requestJoin} disabled={busy} className="bg-sky-500 text-white hover:bg-sky-400">
                  {busy ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Petitioning…</> : "Submit Petition"}
                </Button>
              ) : (
                <div className={`rounded-lg border px-3 py-2 text-xs ${reqResult.accepted ? "border-emerald-500/40 bg-emerald-900/30 text-emerald-100" : "border-red-500/40 bg-red-900/30 text-red-100"}`}>
                  {reqResult.accepted
                    ? <><CheckCircle2 className="w-3.5 h-3.5 inline mr-1.5" /> Accepted</>
                    : <><XCircle className="w-3.5 h-3.5 inline mr-1.5" /> Declined</>}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Members & features */}
        <div className="grid md:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">Membership snapshot · {year}</div>
            <div className="flex flex-wrap gap-1.5">
              {members.map((m, i) => (
                <span key={i} className="rounded-full bg-white/5 px-2 py-1 text-[11px] text-white/85" style={{ border: `1px solid hsl(${org.theme.primary} / 0.35)` }}>{m}</span>
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">Operations</div>
            <ul className="space-y-1.5 text-sm text-white/85">
              {org.features.map(f => <li key={f} className="flex items-start gap-2"><span className="mt-1" style={{ color: `hsl(${org.theme.primary})` }}>▸</span>{f}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────── Per-org themed panels ────────────────────────────
function OrgPanel({ org, year }: { org: OrgDef; year: number }) {
  switch (org.key) {
    case "nato": return (
      <div className="rounded-2xl border border-cyan-700/40 bg-gradient-to-br from-[hsl(215,70%,18%)] to-[hsl(215,80%,8%)] p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
          <div className="text-[10px] uppercase tracking-widest text-cyan-300">Article 5 Status · {year}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Tile label="Alliance posture" value={year >= 2022 ? "Heightened (Russia/Ukraine)" : year < 1991 ? "Cold War standoff" : "Stable peacetime"} />
          <Tile label="Eastern flank" value={year < 1991 ? "Fulda Gap watch" : year < 2004 ? "Partnership for Peace" : "Forward-deployed"} />
        </div>
      </div>
    );
    case "un": return null; // hero already wired
    case "g7":
    case "g20": return (
      <div className="rounded-2xl border border-amber-700/40 bg-gradient-to-br from-amber-900/30 to-yellow-900/10 p-4">
        <div className="text-[10px] uppercase tracking-widest text-amber-300 mb-2">Summit Agenda · {year}</div>
        <ul className="text-sm space-y-1 text-white/85">
          <li>▸ Joint communiqué draft circulated</li>
          <li>▸ 4 confirmed bilateral pull-asides</li>
          <li>▸ Family photo scheduled · lighting confirmed</li>
        </ul>
      </div>
    );
    case "opec": return (
      <div className="rounded-2xl border border-orange-700/40 bg-gradient-to-br from-orange-900/30 to-black p-4">
        <div className="text-[10px] uppercase tracking-widest text-orange-300 mb-2">Spot Brent · approximate</div>
        <div className="font-mono text-3xl text-orange-400">${year < 1973 ? "3.00" : year < 2000 ? "22.10" : year < 2020 ? "61.50" : "74.20"}/bbl</div>
        <div className="text-xs text-white/60 mt-1">Quota whispers from Vienna · next meeting in 6 weeks.</div>
      </div>
    );
    case "warsaw": return (
      <div className="rounded-2xl border border-red-700/40 bg-gradient-to-br from-red-950 to-stone-950 p-4">
        <div className="text-[10px] uppercase tracking-widest text-red-300 mb-2">CIA Brief · Adversary Bloc</div>
        <p className="text-sm text-white/85">Soviet-led mutual defense pact. US can only observe — no accession possible.</p>
      </div>
    );
    case "brics":
    case "sco":
    case "csto": return (
      <div className="rounded-2xl border border-rose-700/40 bg-gradient-to-br from-rose-900/40 to-amber-900/20 p-4">
        <div className="text-[10px] uppercase tracking-widest text-rose-300 mb-2">Counter-Bloc Watch</div>
        <p className="text-sm text-white/85">Framed as an alternative to the US-led order. Intelligence reports indicate increasing coordination.</p>
      </div>
    );
    case "imf":
    case "wb": return (
      <div className="rounded-2xl border border-emerald-700/40 bg-gradient-to-br from-emerald-950 to-slate-950 p-4">
        <div className="text-[10px] uppercase tracking-widest text-emerald-300 mb-2">Bretton Woods Desk</div>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <Tile label="SDR rate" value="4.06%" />
          <Tile label="US quota share" value="17.43%" />
          <Tile label="Open programs" value={String(12 + (year % 5))} />
        </div>
      </div>
    );
    case "oecd": return (
      <div className="rounded-2xl border border-sky-700/40 bg-gradient-to-br from-sky-950 to-slate-950 p-4">
        <div className="text-[10px] uppercase tracking-widest text-sky-300 mb-2">Paris Desk · OECD</div>
        <p className="text-sm text-white/85">Global minimum tax (Pillar 2) implementation tracker. 138 jurisdictions signed.</p>
      </div>
    );
    case "commonwealth": return (
      <div className="rounded-2xl border border-blue-700/40 bg-gradient-to-br from-blue-950 to-slate-950 p-4">
        <div className="text-[10px] uppercase tracking-widest text-amber-200 mb-2">Marlborough House</div>
        <p className="text-sm text-white/85">Observer status only. The Crown holds the gavel.</p>
      </div>
    );
    case "oas": return (
      <div className="rounded-2xl border border-blue-700/40 bg-gradient-to-br from-blue-950 to-red-950 p-4">
        <div className="text-[10px] uppercase tracking-widest text-amber-200 mb-2">Inter-American Affairs</div>
        <p className="text-sm text-white/85">Democratic Charter monitoring. Western Hemisphere standing committee in session.</p>
      </div>
    );
    case "arab": return (
      <div className="rounded-2xl border border-green-800/40 bg-gradient-to-br from-green-950 to-stone-950 p-4">
        <div className="text-[10px] uppercase tracking-widest text-green-300 mb-2">Cairo Desk · Arab League</div>
        <p className="text-sm text-white/85">{year >= 2011 ? "Post-Arab Spring fault lines." : year >= 1979 ? "Egypt suspended (Camp David)." : "Pan-Arab solidarity, mostly aspirational."}</p>
      </div>
    );
    case "aukus": return (
      <div className="rounded-2xl border border-blue-700/40 bg-gradient-to-br from-blue-950 via-slate-950 to-red-950 p-4">
        <div className="text-[10px] uppercase tracking-widest text-cyan-300 mb-2">Anglosphere Submarine Pact</div>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <Tile label="Pillar 1" value="Nuclear subs" />
          <Tile label="Pillar 2" value="AI / quantum" />
          <Tile label="RAN subs by" value="2030s" />
        </div>
      </div>
    );
    case "quad": return (
      <div className="rounded-2xl border border-indigo-700/40 bg-gradient-to-br from-indigo-950 to-orange-950 p-4">
        <div className="text-[10px] uppercase tracking-widest text-indigo-300 mb-2">Indo-Pacific Quad</div>
        <p className="text-sm text-white/85">Maritime domain awareness, vaccine partnership, critical-tech working groups.</p>
      </div>
    );
    case "asean":
    case "au":
    case "eec":
    case "gatt_wto":
    default: return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="text-[10px] uppercase tracking-widest text-white/50 mb-2">Briefing · {year}</div>
        <p className="text-sm text-white/85">{org.blurb}</p>
      </div>
    );
  }
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-black/30 rounded-lg p-3 border border-white/10">
      <div className="text-[9px] text-white/50 uppercase tracking-wider">{label}</div>
      <div className="font-bold text-sm mt-0.5 text-white">{value}</div>
    </div>
  );
}
