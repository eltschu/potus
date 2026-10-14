import { GarrisonPanel } from "@/components/oval/GarrisonPanel";
import { StrategicWarDialog } from "@/components/oval/StrategicWarDialog";
import { useEffect, useState, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Send, Loader2, Crosshair, Shield, Activity, AlertTriangle, Radio, Anchor, Plane, Skull, Rocket, Users, Truck, Building2, DollarSign, Satellite, ArrowUp, ArrowDown, Swords, Flag, Handshake, Atom, Map as MapIcon, X, Archive, ClipboardList, Lock } from "lucide-react";
import { toast } from "sonner";
import { WorldCountryMap } from "./WorldCountryMap";
import { RegionMap } from "./RegionMap";

import { useIsPremium } from "@/hooks/useIsPremium";
import { PremiumLockDialog } from "@/components/PremiumLockDialog";

const HOSTILE_ACTIONS = [
  "Airstrike", "Drone Strike", "Special Ops Raid", "Naval Blockade",
  "Cyber Attack", "Covert Sabotage", "Show of Force",
];
const FRIENDLY_ACTIONS = [
  "Troop Deployment (basing)", "Foreign Aid Package", "Military Equipment Transfer",
  "Joint Military Exercise", "Humanitarian Relief", "Intelligence Sharing",
  "Diplomatic Visit", "Peacekeeping Mission",
];
const ACTION_TYPES = [...HOSTILE_ACTIONS, ...FRIENDLY_ACTIONS];
// War theater — once a conflict is open, full-spectrum kinetic options unlock.
const WAR_ACTION_TYPES = [
  "Ground Offensive", "Offensive Ground Deployment", "Armored Assault",
  "Amphibious Assault", "Airborne Assault", "Artillery Barrage",
  "Air Superiority Campaign", "Strategic Bombing Campaign",
  "Airstrike", "Drone Strike", "Special Ops Raid", "Naval Blockade",
  "Carrier Strike Group Move-Up", "Submarine Interdiction",
  "Cyber Attack", "Covert Sabotage", "Show of Force",
  "Defensive Entrenchment", "Tactical Withdrawal",
];

// Force requirements per action type. Slots map to military_stats keys (stockpile) AND us_deployed keys (war theater).
const SLOT_TO_MIL: Record<string, string> = {
  troops: "troops_deployed",
  tanks: "tanks",
  aircraft: "combat_aircraft",
  ships: "warships",
  submarines: "submarines",
};
const SLOT_LABEL: Record<string, string> = {
  troops: "Troops",
  tanks: "Tanks",
  aircraft: "Combat Aircraft",
  ships: "Warships",
  submarines: "Submarines",
};
type Req = { slot: string; min: number; label?: string };
const ACTION_REQS: Record<string, Req[]> = {
  "Airstrike": [{ slot: "aircraft", min: 4 }],
  "Drone Strike": [{ slot: "aircraft", min: 1, label: "UCAVs / Aircraft" }],
  "Special Ops Raid": [{ slot: "troops", min: 50, label: "Special Forces" }],
  "Naval Blockade": [{ slot: "ships", min: 3 }],
  "Cyber Attack": [],
  "Covert Sabotage": [{ slot: "troops", min: 20, label: "Operatives" }],
  "Show of Force": [{ slot: "aircraft", min: 2 }],
  "Ground Offensive": [{ slot: "troops", min: 5000 }, { slot: "tanks", min: 20 }],
  "Offensive Ground Deployment": [{ slot: "troops", min: 3000 }],
  "Armored Assault": [{ slot: "tanks", min: 30 }, { slot: "troops", min: 1000 }],
  "Amphibious Assault": [{ slot: "ships", min: 4 }, { slot: "troops", min: 2000, label: "Marines" }],
  "Airborne Assault": [{ slot: "aircraft", min: 6 }, { slot: "troops", min: 1500, label: "Paratroopers" }],
  "Artillery Barrage": [{ slot: "troops", min: 500, label: "Artillery Crews" }, { slot: "tanks", min: 10, label: "Artillery / SPGs" }],
  "Air Superiority Campaign": [{ slot: "aircraft", min: 20, label: "Fighters" }],
  "Strategic Bombing Campaign": [{ slot: "aircraft", min: 12, label: "Bombers" }],
  "Carrier Strike Group Move-Up": [{ slot: "ships", min: 5, label: "Warships (incl. carrier)" }],
  "Submarine Interdiction": [{ slot: "submarines", min: 2 }],
  "Defensive Entrenchment": [{ slot: "troops", min: 1000 }],
  "Tactical Withdrawal": [],
};
const reqsFor = (a: string): Req[] => ACTION_REQS[a] || [];
const buildCommitNote = (c: Record<string, number>) => {
  const parts = Object.entries(c).filter(([, v]) => v > 0)
    .map(([k, v]) => `${v.toLocaleString()} ${SLOT_LABEL[k] || k}`);
  return parts.length ? `\n\n[COMMITTED FORCES: ${parts.join(", ")}]` : "";
};

function ForceCommit({ reqs, pool, value, onChange, poolLabel }: {
  reqs: Req[]; pool: Record<string, number>; value: Record<string, number>;
  onChange: (v: Record<string, number>) => void; poolLabel: string;
}) {
  if (!reqs.length) return null;
  return (
    <div className="bg-zinc-950 border border-amber-700/40 rounded p-2 space-y-2">
      <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
        ▸ commit forces ({poolLabel})
      </div>
      {reqs.map(r => {
        const avail = Number(pool[r.slot] || 0);
        const v = Number(value[r.slot] || 0);
        const ok = v >= r.min && v <= avail;
        const short = avail < r.min;
        return (
          <div key={r.slot} className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="text-zinc-300 font-mono">{r.label || SLOT_LABEL[r.slot]}</span>
              <span className={`font-mono ${short ? "text-red-400" : "text-zinc-500"}`}>
                min {r.min.toLocaleString()} · avail {avail.toLocaleString()}
              </span>
            </div>
            <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem_2.75rem] items-center gap-1">
              <button type="button" onClick={() => onChange({ ...value, [r.slot]: Math.max(0, v - (r.slot === "troops" ? 500 : 2)) })}
                className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded font-mono text-xs">−</button>
              <input type="number" value={v}
                onChange={e => onChange({ ...value, [r.slot]: Math.max(0, parseInt(e.target.value) || 0) })}
                className={`flex-1 bg-zinc-900 border ${ok ? "border-emerald-700/60" : "border-red-700/60"} rounded px-2 py-1 text-zinc-100 text-right font-mono text-xs`} />
              <button type="button" onClick={() => onChange({ ...value, [r.slot]: Math.min(avail, v + (r.slot === "troops" ? 500 : 2)) })}
                className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded font-mono text-xs">+</button>
              <button type="button" onClick={() => onChange({ ...value, [r.slot]: Math.min(avail, r.min) })}
                className="px-2 py-0.5 bg-amber-900/40 hover:bg-amber-800/60 text-amber-200 rounded font-mono text-[10px]">MIN</button>
            </div>
          </div>
        );
      })}
      {reqs.some(r => Number(pool[r.slot] || 0) < r.min) && (
        <p className="text-[10px] text-red-400 italic">⚠ Insufficient forces available. Build stockpile or redeploy.</p>
      )}
    </div>
  );
}
const commitMeetsReqs = (reqs: Req[], pool: Record<string, number>, value: Record<string, number>) =>
  reqs.every(r => {
    const v = Number(value[r.slot] || 0);
    const avail = Number(pool[r.slot] || 0);
    return v >= r.min && v <= avail;
  });

const THREAT: Record<string, { label: string; bg: string; ring: string }> = {
  calm:     { label: "DEFCON 5", bg: "bg-emerald-600", ring: "ring-emerald-400" },
  moderate: { label: "DEFCON 4", bg: "bg-lime-600",    ring: "ring-lime-400" },
  elevated: { label: "DEFCON 3", bg: "bg-amber-600",   ring: "ring-amber-400" },
  high:     { label: "DEFCON 2", bg: "bg-orange-600",  ring: "ring-orange-400" },
  critical: { label: "DEFCON 1", bg: "bg-red-700",     ring: "ring-red-500" },
};

// Lightweight region grouping — used only by the world map tab.
const REGIONS: Record<string, string[]> = {
  "N. America": ["United States","Canada","Mexico"],
  "S. America": ["Brazil","Argentina","Colombia","Chile","Peru","Venezuela","Cuba"],
  "Europe": ["United Kingdom","France","Germany","Italy","Spain","Poland","Netherlands","Belgium","Switzerland","Ireland","Portugal","Czechia","Hungary","Romania","Finland","Denmark","Sweden","Norway","Greece","Ukraine"],
  "Mid. East": ["Israel","Saudi Arabia","Iran","Iraq","Syria","Qatar","UAE","Turkey","Egypt"],
  "Africa": ["South Africa","Nigeria","Kenya","Ethiopia"],
  "Asia": ["China","Japan","India","North Korea","South Korea","Pakistan","Afghanistan","Indonesia","Vietnam","Philippines","Thailand","Malaysia","Singapore"],
  "Oceania": ["Australia","New Zealand"],
  "Russia": ["Russia"],
};
const REGION_OF = (country: string) => {
  for (const [r, list] of Object.entries(REGIONS)) if (list.includes(country)) return r;
  return "Other";
};

export const SituationRoomDialog = ({ campaign, onClose, secretaryAdvisory, onChange }: any) => {
  const [actions, setActions] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const mil = campaign.military_stats || {};
  const cong = campaign.congress_detail || campaign.congress || {};
  const latest = reports[0];
  const threat = THREAT[latest?.threat_level || "moderate"];

  const [conflicts, setConflicts] = useState<any[]>([]);
  const [conflictEvents, setConflictEvents] = useState<any[]>([]);
  const [worldActors, setWorldActors] = useState<any[]>([]);

  const loadAll = async () => {
    const [{ data: a }, { data: r }, { data: m }, { data: cf }, { data: ce }, { data: wa }] = await Promise.all([
      supabase.from("military_actions").select("*").eq("campaign_id", campaign.id).order("created_at", { ascending: false }),
      supabase.from("situation_reports").select("*").eq("campaign_id", campaign.id).order("week", { ascending: false }).limit(10),
      supabase.from("chat_messages").select("*").eq("campaign_id", campaign.id).eq("scope", "situation_room").order("created_at", { ascending: true }),
      supabase.from("conflicts").select("*").eq("campaign_id", campaign.id).order("started_week", { ascending: false }),
      supabase.from("conflict_events").select("*").eq("campaign_id", campaign.id).order("created_at", { ascending: false }).limit(200),
      supabase.from("world_actors").select("id, country, name, relation, stance, is_key").eq("campaign_id", campaign.id).eq("kind", "country"),
    ]);
    setActions(a || []); setReports(r || []); setMessages(m || []);
    setConflicts(cf || []); setConflictEvents(ce || []); setWorldActors(wa || []);
  };
  useEffect(() => { loadAll(); }, [campaign.id]);

  // Keep the map colors live — poll world_actors + conflicts every 12s, and refresh on focus.
  useEffect(() => {
    const refresh = async () => {
      const [{ data: wa }, { data: cf }] = await Promise.all([
        supabase.from("world_actors").select("id, country, name, relation, stance, is_key").eq("campaign_id", campaign.id).eq("kind", "country"),
        supabase.from("conflicts").select("*").eq("campaign_id", campaign.id).order("started_week", { ascending: false }),
      ]);
      if (wa) setWorldActors(wa);
      if (cf) setConflicts(cf);
    };
    const i = setInterval(refresh, 12000);
    const onVis = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVis);
    const ch = supabase.channel(`sitroom-${campaign.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "world_actors", filter: `campaign_id=eq.${campaign.id}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "conflicts", filter: `campaign_id=eq.${campaign.id}` }, refresh)
      .subscribe();
    return () => { clearInterval(i); document.removeEventListener("visibilitychange", onVis); supabase.removeChannel(ch); };
  }, [campaign.id]);

  const send = async () => {
    if (!input.trim()) return;
    const text = input;
    setInput("");
    setChatBusy(true);
    setMessages(m => [...m, {
      role: "user", content: text, id: crypto.randomUUID(),
      sender_name: campaign.president_name, sender_role: "President",
    }]);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "situation_room_chat", campaign_id: campaign.id, message: text },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const replies = Array.isArray(data?.replies) ? data.replies : (data?.reply ? [{ name: "Situation Room", role: "Brass", content: data.reply }] : []);
      setMessages(m => [
        ...m,
        ...replies.map((r: any) => ({
          role: "assistant",
          content: r.content,
          sender_name: r.name,
          sender_role: r.role,
          id: crypto.randomUUID(),
        })),
      ]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setChatBusy(false); }
  };

  const roleAccent = (role?: string): { bg: string; text: string; ring: string } => {
    switch (role) {
      case "Secretary of Defense":            return { bg: "bg-amber-900/40",    text: "text-amber-300",    ring: "ring-amber-700" };
      case "Chairman of the Joint Chiefs":    return { bg: "bg-emerald-900/40",  text: "text-emerald-300",  ring: "ring-emerald-700" };
      case "National Security Advisor":       return { bg: "bg-sky-900/40",      text: "text-sky-300",      ring: "ring-sky-700" };
      case "Director of the CIA":             return { bg: "bg-violet-900/40",   text: "text-violet-300",   ring: "ring-violet-700" };
      case "Director of the FBI":             return { bg: "bg-rose-900/40",     text: "text-rose-300",     ring: "ring-rose-700" };
      case "Secretary of State":              return { bg: "bg-cyan-900/40",     text: "text-cyan-300",     ring: "ring-cyan-700" };
      default:                                return { bg: "bg-zinc-800",        text: "text-zinc-300",     ring: "ring-zinc-700" };
    }
  };
  const initials = (name?: string) => (name || "?").split(" ").map(s => s[0]).join("").slice(0, 2).toUpperCase();

  return (
    <Dialog open onOpenChange={onClose}>
       <DialogContent className="max-w-5xl h-[92dvh] flex flex-col p-0 bg-zinc-950 text-zinc-100 border-zinc-800 font-mono">
        <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950 border-b-2 border-amber-600/40 pl-4 pr-14 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Crosshair className="w-7 h-7 text-amber-500" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">// classified</div>
              <h2 className="text-lg font-bold tracking-wider">SITUATION ROOM</h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`${threat.bg} text-white px-3 py-1.5 rounded ring-2 ${threat.ring} ring-offset-2 ring-offset-zinc-950`}>
              <div className="text-[9px] uppercase tracking-widest opacity-80">Threat Level</div>
              <div className="font-bold tracking-wider">{threat.label}</div>
            </div>
            <div className="text-right">
              <div className="text-[9px] uppercase tracking-widest text-zinc-500">Nuclear Posture</div>
              <div className="font-bold text-amber-400">{mil.nuclear_alert || "DEFCON 5"}</div>
            </div>
          </div>
        </div>

        <Tabs defaultValue="map" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="mx-4 mt-3 grid h-auto grid-cols-3 sm:grid-cols-5 bg-zinc-900 border border-zinc-800">
            <TabsTrigger value="map" className="data-[state=active]:bg-amber-600/20 data-[state=active]:text-amber-400 text-xs"><MapIcon className="w-3 h-3 mr-1" />Map</TabsTrigger>
            <TabsTrigger value="conflicts" className="data-[state=active]:bg-red-600/20 data-[state=active]:text-red-400 text-xs relative">
              <Swords className="w-3 h-3 mr-1" />Wars
              {conflicts.filter(c=>c.status==="active"||c.status==="escalated").length>0 && (
                <span className="ml-1 bg-red-600 text-white text-[9px] px-1.5 rounded-full font-bold">{conflicts.filter(c=>c.status==="active"||c.status==="escalated").length}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="stats" className="data-[state=active]:bg-amber-600/20 data-[state=active]:text-amber-400 text-xs"><Shield className="w-3 h-3 mr-1" />Forces</TabsTrigger>
            <TabsTrigger value="nation" className="data-[state=active]:bg-amber-600/20 data-[state=active]:text-amber-400 text-xs"><Flag className="w-3 h-3 mr-1" />Nation</TabsTrigger>
            <TabsTrigger value="chat" className="data-[state=active]:bg-amber-600/20 data-[state=active]:text-amber-400 text-xs"><Radio className="w-3 h-3 mr-1" />Brass</TabsTrigger>
          </TabsList>

          {/* Sitrep tab removed — weekly intel briefing deprecated to save AI tokens. */}


          {/* WORLD MAP — interactive */}
          <TabsContent value="map" className="flex-1 overflow-y-auto p-4 space-y-4">
            <WorldMapPanel
              campaign={campaign}
              actors={worldActors}
              conflicts={conflicts}
              actions={actions}
              secretaryAdvisory={!!secretaryAdvisory}
              onChange={loadAll}
            />
          </TabsContent>

          {/* CONFLICTS — manage active wars */}
          <TabsContent value="conflicts" className="flex-1 overflow-y-auto p-4 space-y-3">
            <ConflictsPanel campaign={campaign} conflicts={conflicts} events={conflictEvents} mil={mil} onChange={loadAll} />
          </TabsContent>


          <TabsContent value="stats" className="flex-1 overflow-y-auto p-4 space-y-3">
            <GarrisonPanel campaign={campaign} mil={mil} onChange={() => { loadAll(); onChange?.(); }} />
            <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1">// readiness · all theaters</div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Gauge label="Combat Readiness" value={Math.round(mil.readiness ?? 75)} icon={Shield} />
              <Gauge label="Troop Morale" value={Math.round(mil.morale ?? 70)} icon={Activity} />
              <Gauge label="Military Loyalty" value={Math.round(mil.loyalty ?? 75)} icon={Shield} />
              <Gauge label="Operations Success" value={Math.round(mil.operations_success_rate ?? 75)} icon={Crosshair} />
              <Gauge label="Public Support" value={Math.round(mil.public_support ?? 60)} icon={Radio} />
            </div>

            <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1 mt-4">// active deployment</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Stat icon={Plane} label="Troops Deployed" value={(mil.troops_deployed ?? 165000).toLocaleString()} />
              <Stat icon={Crosshair} label="Active Theaters" value={String(mil.active_theaters ?? 3)} />
              <Stat icon={Anchor} label="Carrier Groups" value={String(mil.carrier_groups_at_sea ?? 4)} />
              <Stat icon={Skull} label="Casualties (cum.)" value={(mil.casualties_total ?? 0).toLocaleString()} accent="text-red-400" />
            </div>

            <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1 mt-4">// force composition · total active</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <Stat icon={Users} label="Army" value={(mil.army_personnel ?? 452000).toLocaleString()} />
              <Stat icon={Anchor} label="Navy" value={(mil.navy_personnel ?? 348000).toLocaleString()} />
              <Stat icon={Plane} label="Air Force" value={(mil.airforce_personnel ?? 329000).toLocaleString()} />
              <Stat icon={Shield} label="Marines" value={(mil.marines_personnel ?? 178000).toLocaleString()} />
              <Stat icon={Satellite} label="Space Force" value={(mil.spaceforce_personnel ?? 8600).toLocaleString()} />
              <Stat icon={Users} label="National Guard" value={(mil.guard_personnel ?? 433000).toLocaleString()} />
            </div>

            <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1 mt-4">// hardware inventory</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Stat icon={Truck} label="Tanks" value={(mil.tanks ?? 5500).toLocaleString()} />
              <Stat icon={Plane} label="Combat Aircraft" value={(mil.combat_aircraft ?? 2800).toLocaleString()} />
              <Stat icon={Anchor} label="Warships" value={(mil.warships ?? 296).toLocaleString()} />
              <Stat icon={Rocket} label="Submarines" value={(mil.submarines ?? 68).toLocaleString()} />
              <Stat icon={Rocket} label="Nuclear Warheads" value={(mil.nuclear_warheads ?? 5244).toLocaleString()} accent="text-amber-400" />
              <Stat icon={Building2} label="Foreign Bases" value={(mil.foreign_bases ?? 750).toLocaleString()} />
              <Stat icon={Satellite} label="Mil. Satellites" value={(mil.military_satellites ?? 247).toLocaleString()} />
              <Stat icon={DollarSign} label="Budget ($B/yr)" value={`$${(mil.annual_budget_b ?? 886).toLocaleString()}B`} />
            </div>

            <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1 mt-4">// nuclear command</div>
            {secretaryAdvisory ? <p className="text-xs text-zinc-400">Current posture: {mil.nuclear_alert || "DEFCON 5"} · Presidential authority</p> : <NuclearPosture campaign={campaign} mil={mil} onChange={loadAll} />}
          </TabsContent>

          {/* NATION — domestic security, regime stability, social barometer */}
          <TabsContent value="nation" className="flex-1 overflow-y-auto p-4 space-y-4">
             {secretaryAdvisory ? <p className="text-xs text-zinc-400">National security policy remains with the President. Submit recommendations through your departmental memorandum.</p> : <NationPanel campaign={{ ...campaign, congress_detail: cong }} mil={mil} reports={reports} onChange={async () => { await loadAll(); onChange?.(); }} />}
          </TabsContent>



          <TabsContent value="chat" className="flex-1 overflow-hidden flex flex-col">
            <div className="text-[10px] uppercase tracking-widest text-zinc-500 px-4 py-2 border-b border-zinc-800">
              // SecDef · Joint Chiefs · NSA · CIA · FBI · State — secure group channel
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && <p className="text-sm text-zinc-500 text-center font-sans italic">Open the floor — every advisor will weigh in with their own voice.</p>}
              {messages.map(m => {
                const isUser = m.role === "user";
                const accent = roleAccent(m.sender_role);
                return (
                  <div key={m.id} className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"} font-sans`}>
                    {!isUser && (
                      <div className={`w-8 h-8 rounded-full ${accent.bg} ${accent.text} ring-1 ${accent.ring} flex items-center justify-center text-[10px] font-bold shrink-0 mt-1`}>
                        {initials(m.sender_name)}
                      </div>
                    )}
                    <div className={`max-w-[78%] rounded-lg px-3 py-2 text-sm ${isUser ? "bg-amber-600 text-zinc-950 font-medium" : `${accent.bg} text-zinc-100 border border-zinc-700`}`}>
                      {!isUser && (
                        <div className={`text-[10px] uppercase tracking-wider font-bold mb-1 ${accent.text}`}>
                          {m.sender_name}
                          {m.sender_role && <span className="opacity-70 normal-case ml-1.5 tracking-normal">· {m.sender_role}</span>}
                        </div>
                      )}
                      {isUser && (
                        <div className="text-[10px] uppercase tracking-wider font-bold mb-1 text-zinc-900/80">
                          {m.sender_name || "President"} · POTUS
                        </div>
                      )}
                      {m.content}
                    </div>
                  </div>
                );
              })}
              {chatBusy && <div className="flex justify-start"><div className="bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm flex items-center gap-2 text-zinc-400"><Loader2 className="w-4 h-4 animate-spin" /> advisors deliberating…</div></div>}
            </div>
            <div className="p-3 border-t border-zinc-800 flex gap-2 bg-zinc-900">
              <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                placeholder="Address the room…" disabled={chatBusy}
                className="bg-zinc-950 border-zinc-700 text-zinc-100 font-sans" />
              <Button onClick={send} disabled={chatBusy || !input.trim()} className="bg-amber-600 hover:bg-amber-500 text-zinc-950"><Send className="w-4 h-4" /></Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

function Gauge({ label, value, icon: Icon }: any) {
  const color = value >= 75 ? "text-emerald-400" : value >= 50 ? "text-amber-400" : value >= 25 ? "text-orange-400" : "text-red-500";
  const bar = value >= 75 ? "bg-emerald-500" : value >= 50 ? "bg-amber-500" : value >= 25 ? "bg-orange-500" : "bg-red-600";
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-zinc-500"><Icon className="w-3 h-3" />{label}</div>
        <div className={`text-2xl font-bold ${color}`}>{value}<span className="text-xs">%</span></div>
      </div>
      <div className="h-1.5 bg-zinc-800 rounded overflow-hidden"><div className={`h-full ${bar}`} style={{ width: `${value}%` }} /></div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, accent }: any) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded p-3">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-zinc-500 mb-1"><Icon className="w-3 h-3" />{label}</div>
      <div className={`text-lg font-bold ${accent || "text-zinc-100"}`}>{value}</div>
    </div>
  );
}

function SecretStormCongressGate({ campaign, mil, onChange }: any) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const loyalty = Math.round(Number(mil?.loyalty ?? campaign?.military_stats?.loyalty ?? 75));
  const democracy = Math.round(Number(campaign?.stats?.democracy_health ?? 90));
  const regime = String(campaign?.mods?.regime || campaign?.regime || "").toLowerCase();

  if (loyalty < 85 || regime === "dictatorship") return null;

  const execute = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "storm_congress", campaign_id: campaign.id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.error(data?.message || (data?.succeeded ? "Congress has been dissolved." : "The order failed."));
      setConfirming(false);
      onChange?.();
    } catch (e: any) {
      toast.error(e.message || "Order failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded border border-red-950/70 bg-gradient-to-br from-zinc-950 via-red-950/20 to-zinc-950 p-3 shadow-[0_0_30px_rgba(127,29,29,0.12)]">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-red-950/60 border border-red-900 flex items-center justify-center">
          <AlertTriangle className="w-4 h-4 text-red-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] uppercase tracking-[0.25em] text-red-500/70">// continuity channel · eyes only</div>
          <div className="text-sm font-bold text-red-100">Capitol Neutralization Protocol</div>
          <div className="text-[11px] text-red-200/60">Military loyalty {loyalty}% · Democracy index {democracy}%. This path can fracture the Republic.</div>
        </div>
        {!confirming ? (
          <Button size="sm" variant="destructive" onClick={() => setConfirming(true)} disabled={busy} className="text-[11px]">
            Open sealed order
          </Button>
        ) : (
          <div className="flex gap-1">
            <Button size="sm" variant="destructive" onClick={execute} disabled={busy} className="text-[11px]">
              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : "Storm Congress"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirming(false)} disabled={busy} className="text-[11px] bg-zinc-950 border-zinc-700 text-zinc-300">
              Stand down
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function NationPanel({ campaign, mil, reports, onChange }: any) {
  const stats = campaign.stats || {};
  const democracy = Math.round(Number(stats.democracy_health ?? 90));
  const loyalty = Math.round(Number(mil.loyalty ?? 75));
  const lean = Math.max(-100, Math.min(100, Number(stats.ideology_lean ?? 0)));
  const leanLabel = lean <= -60 ? "Hard Left" : lean <= -20 ? "Progressive" : lean < 20 ? "Centrist" : lean < 60 ? "Conservative" : "Hard Right";
  const leanPct = (lean + 100) / 2;
  const approval = Math.round(Number(campaign.approval ?? 50));
  const unrestRisk = Math.max(0, Math.min(100, Math.round((100 - approval) * 0.5 + (100 - democracy) * 0.3 + (100 - loyalty) * 0.2)));
  const intel = (reports || []).slice(0, 2);

  const [selState, setSelState] = useState<{ ab: string; name: string; val: number } | null>(null);
  const [bills, setBills] = useState<any[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadBills = async () => {
    const { data } = await supabase.from("bills").select("*")
      .eq("campaign_id", campaign.id).eq("status", "pending_signature")
      .order("week_proposed", { ascending: false }).limit(5);
    setBills(data || []);
  };
  useEffect(() => { loadBills(); /* eslint-disable-next-line */ }, [campaign.id]);

  const signOrVeto = async (id: string, sign: boolean) => {
    setBusyId(id);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: sign ? "congress_sign_bill" : "congress_veto_bill", campaign_id: campaign.id, bill_id: id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success(sign ? "Bill signed into law." : (data.status === "overridden" ? "Veto overridden by Congress." : "Veto held."));
      await loadBills();
      onChange?.();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusyId(null); }
  };

  const federalAction = async (kind: string) => {
    if (!selState) return;
    setBusyId("fed");
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "federal_state_action", campaign_id: campaign.id, state: selState.ab, kind },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success(`${kind} ordered in ${selState.name}.`);
      setSelState(null);
      onChange?.();
    } catch (e: any) { toast.error(e.message || "Action failed."); }
    finally { setBusyId(null); }
  };

  const FEDERAL_ACTIONS = [
    { k: "Deploy National Guard", d: "Restores short-term stability. Local approval can suffer." },
    { k: "Federal Disaster Aid", d: "Emergency aid package. Stabilizes communities, adds debt." },
    { k: "FBI Task Force", d: "Crackdown on organized crime / extremism." },
    { k: "Federal Infrastructure Grant", d: "Long-term stability and goodwill. Costs Treasury." },
    { k: "Emergency Declaration", d: "Federal control in crisis. Stabilizing but polarizing." },
  ];

  return (
    <>
      <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1">// regime barometer</div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Gauge label="Democratic Health" value={democracy} icon={Flag} />
        <Gauge label="Military Loyalty" value={loyalty} icon={Shield} />
        <Gauge label="Approval Rating" value={approval} icon={Activity} />
        <Gauge label="Civil Unrest Risk" value={unrestRisk} icon={AlertTriangle} />
      </div>

      <SecretStormCongressGate campaign={campaign} mil={mil} onChange={onChange} />

      <div className="bg-zinc-900 border border-zinc-800 rounded p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] uppercase tracking-widest text-zinc-500">// ideological drift</div>
          <div className="text-xs font-bold text-amber-300">{leanLabel} <span className="text-zinc-500 font-normal">({lean > 0 ? "+" : ""}{lean})</span></div>
        </div>
        <div className="relative h-2 bg-gradient-to-r from-blue-700 via-zinc-600 to-red-700 rounded overflow-hidden">
          <div className="absolute top-1/2 -translate-y-1/2 w-1 h-4 bg-white shadow" style={{ left: `${leanPct}%`, transform: `translate(-50%, -50%)` }} />
        </div>
        <div className="flex justify-between text-[9px] uppercase tracking-widest text-zinc-500 mt-1">
          <span>Communist</span><span>Center</span><span>Fascist</span>
        </div>
      </div>

      <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1 mt-4">// {campaign.country === "UK" ? "regional control · click a region to order action" : "state control · click a state to order federal action"}</div>
      <div className="bg-zinc-900 border border-zinc-800 rounded p-2">
        <RegionMap
          country={campaign.country}
          stateApproval={campaign.state_approval || {}}
          fallbackApproval={approval}
          onSelect={(ab, name, val) => setSelState({ ab, name, val })}
        />
      </div>

      <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1 mt-4">// bills on your desk</div>
      {bills.length === 0
        ? <p className="text-xs text-zinc-500 italic">No bills awaiting signature.</p>
        : bills.map(b => (
          <div key={b.id} className="bg-zinc-900 border border-zinc-800 rounded p-3 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-amber-300 truncate">{b.title}</div>
              <div className="text-[11px] text-zinc-400 line-clamp-2">{b.summary}</div>
            </div>
            <div className="flex gap-1 shrink-0">
              <Button size="sm" disabled={busyId === b.id} onClick={() => signOrVeto(b.id, true)} className="bg-emerald-700 hover:bg-emerald-600 text-white h-7 text-[11px] px-2">Sign</Button>
              <Button size="sm" disabled={busyId === b.id} onClick={() => signOrVeto(b.id, false)} variant="destructive" className="h-7 text-[11px] px-2">Veto</Button>
            </div>
          </div>
        ))}


      <div className="text-[10px] uppercase tracking-widest text-zinc-500 border-b border-zinc-800 pb-1 mt-4">// recent domestic intel</div>
      {intel.length === 0
        ? <p className="text-xs text-zinc-500 italic">No briefings yet — advance a week.</p>
        : intel.map((r: any) => (
            <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded p-3">
              <div className="text-[10px] uppercase tracking-widest text-amber-400 mb-1">Week {r.week}</div>
              <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">{r.summary}</p>
            </div>
          ))}

      {selState && (
        <Dialog open onOpenChange={() => setSelState(null)}>
          <DialogContent className="bg-zinc-950 border-zinc-800 text-zinc-100 max-w-sm">
            <div className="text-[10px] uppercase tracking-widest text-amber-400">// federal action</div>
            <h3 className="text-lg font-bold tracking-wider">{selState.name} <span className="text-zinc-500 text-xs font-normal">stability {selState.val}</span></h3>
            <div className="space-y-2">
              {FEDERAL_ACTIONS.map(a => (
                <button key={a.k} disabled={busyId === "fed"} onClick={() => federalAction(a.k)}
                  className="w-full text-left bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded p-2 disabled:opacity-50">
                  <div className="text-xs font-bold text-amber-300">{a.k}</div>
                  <div className="text-[11px] text-zinc-400">{a.d}</div>
                </button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}


const DEFCON_LEVELS = [
  { level: 5, label: "DEFCON 5", desc: "Normal peacetime readiness", color: "text-emerald-400", bg: "bg-emerald-700" },
  { level: 4, label: "DEFCON 4", desc: "Increased intel watch & security", color: "text-lime-400", bg: "bg-lime-700" },
  { level: 3, label: "DEFCON 3", desc: "Air Force ready in 15 minutes", color: "text-amber-400", bg: "bg-amber-700" },
  { level: 2, label: "DEFCON 2", desc: "Forces ready to deploy in 6 hours", color: "text-orange-400", bg: "bg-orange-700" },
  { level: 1, label: "DEFCON 1", desc: "Nuclear war imminent — maximum readiness", color: "text-red-400", bg: "bg-red-700" },
];

function NuclearPosture({ campaign, mil, onChange }: any) {
  const [busy, setBusy] = useState(false);
  const current = mil.nuclear_alert ?? "DEFCON 5";
  const currentLevel = parseInt(String(current).match(/\d/)?.[0] || "5", 10);
  const currentDef = DEFCON_LEVELS.find(d => d.level === currentLevel) || DEFCON_LEVELS[0];

  const setDefcon = async (level: number) => {
    if (level === currentLevel) return;
    const target = DEFCON_LEVELS.find(d => d.level === level);
    if (!target) return;
    const escalating = level < currentLevel;
    if (level <= 2 && !confirm(`Raise nuclear alert to ${target.label}? ${target.desc}. World leaders WILL react.`)) return;
    setBusy(true);
    const newMil = { ...mil, nuclear_alert: target.label };
    const { error } = await supabase.from("campaigns")
      .update({ military_stats: newMil })
      .eq("id", campaign.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Nuclear posture set to ${target.label}.${escalating ? " Allies and adversaries notified." : ""}`);
    onChange?.();
  };

  return (
    <div className="bg-zinc-900 border-2 border-amber-700/40 rounded p-3 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 bg-amber-500 rounded-full animate-pulse" />
          <div>
            <div className="text-[10px] uppercase tracking-widest text-zinc-500">Current Posture</div>
            <div className={`text-xl font-bold ${currentDef.color}`}>{currentDef.label}</div>
            <div className="text-[10px] text-zinc-400 italic">{currentDef.desc}</div>
          </div>
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant="outline" disabled={busy || currentLevel <= 1}
            onClick={() => setDefcon(currentLevel - 1)}
            className="bg-red-900/40 border-red-700 text-red-300 hover:bg-red-800 hover:text-white">
            <ArrowUp className="w-3 h-3 mr-1" /> Raise Alert
          </Button>
          <Button size="sm" variant="outline" disabled={busy || currentLevel >= 5}
            onClick={() => setDefcon(currentLevel + 1)}
            className="bg-emerald-900/40 border-emerald-700 text-emerald-300 hover:bg-emerald-800 hover:text-white">
            <ArrowDown className="w-3 h-3 mr-1" /> Stand Down
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {DEFCON_LEVELS.slice().reverse().map(d => (
          <button key={d.level} disabled={busy} onClick={() => setDefcon(d.level)}
            className={`p-2 rounded text-[10px] font-bold border transition-all ${
              d.level === currentLevel
                ? `${d.bg} text-white border-white/30 ring-2 ring-white/20`
                : "bg-zinc-950 border-zinc-700 text-zinc-400 hover:border-amber-600 hover:text-amber-300"
            }`}>
            DEFCON {d.level}
          </button>
        ))}
      </div>
    </div>
  );
}

// ============ STRATEGIC WORLD MAP ============
function WorldMapPanel({ campaign, actors, conflicts, actions, secretaryAdvisory, onChange }: any) {
  const [selected, setSelected] = useState<any | null>(null);

  const conflictByCountry = useMemo(() => {
    const m: Record<string, any> = {};
    for (const c of conflicts) if (c.status === "active" || c.status === "escalated" || c.status === "ceasefire") m[(c.enemy || "").toLowerCase()] = c;
    return m;
  }, [conflicts]);

  const handleSelect = (country: string, actor: any) => {
    setSelected(actor || { country, relation: 50, stance: "neutral" });
  };

  return (
    <div className="space-y-4">
      {secretaryAdvisory && (
        <div className="bg-amber-900/20 border-2 border-amber-600/40 rounded p-3 text-xs text-amber-300">
          ⚠ ADVISORY MODE — Submissions become recommendations to POTUS, not authorized strikes.
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2">
            <MapIcon className="w-3 h-3" /> Strategic global picture
          </div>
          <div className="text-[10px] text-zinc-500">click a nation to order operations</div>
        </div>
        <WorldCountryMap actors={actors} conflicts={conflicts} onSelect={handleSelect} year={(campaign.start_year || 2026) + Math.floor(Math.max(0, (campaign.current_week || 1) - 1) / 52)} flags={((campaign as any).mods) || {}} selfCountry={campaign.country === "UK" ? "United Kingdom" : "United States"} />
      </div>

      <div>
        <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2">▸ operations log</div>
        {actions.length === 0 ? <p className="text-sm text-zinc-500 italic">No operations on record.</p>
          : <div className="space-y-2">
              {actions.slice(0, 12).map((a: any) => (
                <div key={a.id} className="bg-zinc-900 border border-zinc-800 rounded p-3">
                  <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
                    <span className="font-bold text-sm text-amber-300">{a.action_type} → {a.target}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${a.status === "completed" ? "bg-emerald-700 text-white" : "bg-amber-600/40 text-amber-300"}`}>
                      W{a.week} · {a.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-1">▸ Objective: {a.objective}</p>
                  {a.outcome && <p className="text-xs italic border-l-2 border-amber-600 pl-2 mt-2 text-zinc-300">{a.outcome}</p>}
                </div>
              ))}
            </div>}
      </div>

      {selected && (
        <CountryActionDialog
          campaign={campaign} actor={selected} conflict={conflictByCountry[(selected.country || "").toLowerCase()]}
          secretaryAdvisory={secretaryAdvisory}
          onClose={() => setSelected(null)} onDone={() => { setSelected(null); onChange(); }} onRefresh={onChange}
        />
      )}
    </div>
  );
}

// ============ OPERATIONS — classic orders form ============
function OrdersPanel({ campaign, actors, conflicts, actions, secretaryAdvisory, onChange }: any) {
  const [actionType, setActionType] = useState(ACTION_TYPES[0]);
  const [target, setTarget] = useState("");
  const [objective, setObjective] = useState("");
  const [busy, setBusy] = useState(false);

  const conflictByCountry = useMemo(() => {
    const m: Record<string, any> = {};
    for (const c of conflicts) if (c.status === "active" || c.status === "escalated" || c.status === "ceasefire") m[(c.enemy || "").toLowerCase()] = c;
    return m;
  }, [conflicts]);

  const submit = async () => {
    if (!target.trim() || !objective.trim()) return;
    setBusy(true);
    try {
      const cf = conflictByCountry[target.trim().toLowerCase()];
      if (cf) {
        const { error } = await supabase.functions.invoke("potus-ai", {
          body: {
            action: "conflict_order", campaign_id: campaign.id, conflict_id: cf.id,
            action_type: actionType, target: target.trim(), objective,
          },
        });
        if (error) throw error;
        toast.success(secretaryAdvisory ? "Recommendation submitted. No military order issued." : `${actionType} on ${target} logged as war order.`);
      } else {
        const { error } = await supabase.functions.invoke("potus-ai", {
          body: {
            action: "military_action", campaign_id: campaign.id,
            action_type: actionType, target: target.trim(), objective,
            intent: "hostile",
          },
        });
        if (error) throw error;
        toast.success(secretaryAdvisory ? "Recommendation submitted. No military order issued." : `${actionType} on ${target} ordered.`);
      }
      setTarget(""); setObjective("");
      onChange();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const sortedActors = [...actors].sort((a: any, b: any) => (a.country || "").localeCompare(b.country || ""));

  return (
    <div className="space-y-4">
      {secretaryAdvisory && (
        <div className="bg-amber-900/20 border-2 border-amber-600/40 rounded p-3 text-xs text-amber-300">
          ⚠ ADVISORY MODE — Submissions become recommendations to POTUS, not authorized strikes.
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded p-4 space-y-3">
        <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2">
          <ClipboardList className="w-3 h-3" /> Plan an operation
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Action type</div>
          <select value={actionType} onChange={e => setActionType(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 font-mono">
            {ACTION_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Target</div>
          <Input value={target} onChange={e => setTarget(e.target.value)}
            placeholder="Country, region, or specific objective"
            list="orders-actor-list"
            className="bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm" />
          <datalist id="orders-actor-list">
            {sortedActors.map((a: any) => <option key={a.id} value={a.country} />)}
          </datalist>
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Objective</div>
          <Textarea value={objective} onChange={e => setObjective(e.target.value)} rows={4}
            placeholder="What are we trying to achieve?"
            className="bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm" />
        </div>

        <Button onClick={submit} disabled={busy || !target.trim() || !objective.trim()}
          className="w-full bg-red-700 hover:bg-red-600 text-white font-bold tracking-wider">
          {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Crosshair className="w-4 h-4 mr-2" />}
          {secretaryAdvisory ? "SUBMIT TO POTUS" : "AUTHORIZE"}
        </Button>
        <p className="text-[10px] text-zinc-500 italic">
          Hostile actions against a foreign state may trigger open war. Cap: one war per nation.
        </p>
      </div>

      <div>
        <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2">▸ recent operations</div>
        {actions.length === 0 ? <p className="text-sm text-zinc-500 italic">No operations on record.</p>
          : <div className="space-y-2">
              {actions.slice(0, 10).map((a: any) => (
                <div key={a.id} className="bg-zinc-900 border border-zinc-800 rounded p-3">
                  <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
                    <span className="font-bold text-sm text-amber-300">{a.action_type} → {a.target}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${a.status === "completed" ? "bg-emerald-700 text-white" : "bg-amber-600/40 text-amber-300"}`}>
                      W{a.week} · {a.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-1">▸ Objective: {a.objective}</p>
                  {a.outcome && <p className="text-xs italic border-l-2 border-amber-600 pl-2 mt-2 text-zinc-300">{a.outcome}</p>}
                </div>
              ))}
            </div>}
      </div>
    </div>
  );
}

function CountryActionDialog({ campaign, actor, conflict, secretaryAdvisory, onClose, onDone, onRefresh }: any) {
  const [intent, setIntent] = useState<"friendly" | "hostile">(conflict ? "hostile" : "friendly");
  const list = intent === "hostile" ? HOSTILE_ACTIONS : FRIENDLY_ACTIONS;
  const [actionType, setActionType] = useState(list[0]);
  useEffect(() => { setActionType((intent === "hostile" ? HOSTILE_ACTIONS : FRIENDLY_ACTIONS)[0]); }, [intent]);
  const [objective, setObjective] = useState("");
  const [busy, setBusy] = useState(false);

  const mil = campaign.military_stats || {};
  const isHostileTrack = !!conflict || intent === "hostile";
  const reqs = isHostileTrack ? reqsFor(actionType) : [];
  const pool: Record<string, number> = useMemo(() => {
    if (conflict) {
      // war orders pull from theater-deployed forces
      const us = conflict.us_deployed || {};
      return { troops: us.troops || 0, tanks: us.tanks || 0, aircraft: us.aircraft || 0, ships: us.ships || 0, submarines: us.submarines || 0 };
    }
    // pre-war strikes pull from national stockpile
    return { troops: mil.troops_deployed || 0, tanks: mil.tanks || 0, aircraft: mil.combat_aircraft || 0, ships: mil.warships || 0, submarines: mil.submarines || 0 };
  }, [conflict, mil, actionType]);
  const [commit, setCommit] = useState<Record<string, number>>({});
  useEffect(() => { setCommit({}); }, [actionType, intent, conflict?.id]);
  const reqsMet = !reqs.length || commitMeetsReqs(reqs, pool, commit);

  const isSelf = (actor.country || "").toLowerCase() === "united states";

  const submit = async () => {
    if (!objective.trim()) return;
    if (reqs.length && !reqsMet) { toast.error("Commit the required forces first."); return; }
    setBusy(true);
    try {
      const note = buildCommitNote(commit);
      const finalObjective = objective + note;
      if (conflict) {
        const { error } = await supabase.functions.invoke("potus-ai", {
          body: {
            action: "conflict_order", campaign_id: campaign.id, conflict_id: conflict.id,
            action_type: actionType, target: actor.country, objective: finalObjective,
            committed_units: commit,
          },
        });
        if (error) throw error;
        toast.success(secretaryAdvisory ? "Recommendation submitted. No forces committed." : `${actionType} on ${actor.country} logged. Resolves next week.`);
      } else {
        const { error } = await supabase.functions.invoke("potus-ai", {
          body: {
            action: "military_action", campaign_id: campaign.id,
            action_type: actionType, target: actor.country, objective: finalObjective,
            intent, committed_units: commit,
          },
        });
        if (error) throw error;
        toast.success(
          secretaryAdvisory ? "Recommendation submitted. No forces committed." : intent === "hostile"
            ? `${actionType} on ${actor.country} ordered — war opens in Wars tab.`
            : `${actionType} with ${actor.country} dispatched. Relations updated.`
        );
      }
      onDone();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  if (isSelf) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-md bg-zinc-950 text-zinc-100 border-zinc-800 font-mono">
          <div className="text-center py-6">
            <Flag className="w-10 h-10 mx-auto mb-3 text-blue-400" />
            <div className="text-lg font-bold text-blue-300">United States — Homeland</div>
            <p className="text-xs text-zinc-400 mt-2">Domestic operations are run from the Oval Office, not the Situation Room map.</p>
            <Button onClick={onClose} className="mt-4 bg-zinc-800 hover:bg-zinc-700">Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto bg-zinc-950 text-zinc-100 border-zinc-800 font-mono">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2 mb-3">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-zinc-500">// theater</div>
            <div className="text-lg font-bold text-amber-400 flex items-center gap-2">
              <Crosshair className="w-4 h-4" /> {actor.country}
            </div>
            <div className="text-[10px] text-zinc-500">relation {actor.relation ?? 50} · {actor.stance || "neutral"}{conflict ? ` · AT WAR (${conflict.status})` : ""}</div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-200"><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-3">
          {actor.country && <GarrisonPanel campaign={campaign} mil={mil} country={actor.country} onChange={onRefresh} />}
          {!conflict && (
            <div className="grid grid-cols-2 gap-1 bg-zinc-900 p-1 rounded border border-zinc-800">
              <button onClick={() => setIntent("friendly")}
                className={`text-xs font-bold py-2 rounded ${intent === "friendly" ? "bg-emerald-700 text-white" : "text-zinc-400 hover:text-zinc-100"}`}>
                <Handshake className="w-3 h-3 inline mr-1" /> COOPERATIVE
              </button>
              <button onClick={() => setIntent("hostile")}
                className={`text-xs font-bold py-2 rounded ${intent === "hostile" ? "bg-red-700 text-white" : "text-zinc-400 hover:text-zinc-100"}`}>
                <Swords className="w-3 h-3 inline mr-1" /> OFFENSIVE
              </button>
            </div>
          )}
          <select value={actionType} onChange={e => setActionType(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 font-mono">
            {(conflict ? HOSTILE_ACTIONS : list).map(t => <option key={t}>{t}</option>)}
          </select>
          <Textarea value={objective} onChange={e => setObjective(e.target.value)} rows={4}
            placeholder={intent === "friendly" && !conflict ? "Details — scope, value, partner units…" : "Objective — what are we trying to achieve?"}
            className="bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm" />
          {isHostileTrack && (
            <ForceCommit reqs={reqs} pool={pool} value={commit} onChange={setCommit}
              poolLabel={conflict ? "from theater deployment" : "from national stockpile"} />
          )}
          <Button onClick={submit} disabled={busy || !objective.trim() || (isHostileTrack && !reqsMet)}
            className={`w-full ${
              conflict ? "bg-red-700 hover:bg-red-600"
              : intent === "friendly" ? "bg-emerald-700 hover:bg-emerald-600"
              : "bg-red-700 hover:bg-red-600"
            } text-white font-bold tracking-wider`}>
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : (intent === "friendly" && !conflict ? <Handshake className="w-4 h-4 mr-2" /> : <Crosshair className="w-4 h-4 mr-2" />)}
            {secretaryAdvisory ? "SUBMIT TO POTUS" : conflict ? "ISSUE WAR ORDER" : intent === "friendly" ? "DISPATCH" : "AUTHORIZE STRIKE"}
          </Button>
          {!conflict && intent === "hostile" && (
            <p className="text-[10px] text-red-400/80 italic">
              ⚠ Offensive action will immediately open a war — manage it in the Wars tab.
            </p>
          )}
          {!conflict && intent === "friendly" && (
            <p className="text-[10px] text-emerald-400/80 italic">
              Cooperative actions strengthen relations. Aid, basing & joint ops boost ties.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ============ CONFLICTS PANEL ============
const STATUS_STYLE: Record<string, string> = {
  active: "bg-red-700 text-white",
  escalated: "bg-red-900 text-red-100 ring-2 ring-red-500 animate-pulse",
  ceasefire: "bg-amber-700 text-amber-100",
  resolved: "bg-emerald-700 text-emerald-100",
  us_victory: "bg-emerald-600 text-white ring-2 ring-emerald-300",
  us_defeat: "bg-zinc-800 text-red-300 ring-2 ring-red-700",
};
// Ceasefires live in active wars only — they're frozen conflicts that can reignite or deepen into peace.
const PAST_STATUSES = new Set(["resolved","us_victory","us_defeat"]);
const ACTIVE_STATUSES = new Set(["active","escalated","ceasefire"]);

function ConflictsPanel({ campaign, conflicts, events, mil, onChange }: any) {
  const [showPast, setShowPast] = useState(false);
  const active = conflicts.filter((c: any) => ACTIVE_STATUSES.has(c.status));
  const past = conflicts.filter((c: any) => PAST_STATUSES.has(c.status));
  const list = showPast ? past : active;
  const [selectedId, setSelectedId] = useState<string | null>(list[0]?.id || null);
  useEffect(() => {
    if (!list.find((c: any) => c.id === selectedId)) setSelectedId(list[0]?.id || null);
  }, [showPast, conflicts]); // eslint-disable-line
  const selected = list.find((c: any) => c.id === selectedId) || list[0];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] uppercase tracking-widest text-zinc-500">
          {showPast ? `// past wars (${past.length})` : `// active wars (${active.length})`}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="text-center py-10 text-zinc-500">
          {showPast ? <Archive className="w-10 h-10 mx-auto mb-3 opacity-50" /> : <Swords className="w-10 h-10 mx-auto mb-3 opacity-50" />}
          <p className="text-sm italic">{showPast ? "No past wars on record yet." : "No active conflicts. The world is at uneasy peace."}</p>
          {!showPast && <p className="text-xs mt-2">Aggressive military orders may escalate into open war.</p>}
        </div>
      ) : (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {list.map((c: any) => (
              <button key={c.id} onClick={() => setSelectedId(c.id)}
                className={`shrink-0 px-3 py-2 rounded border text-left ${selectedId === c.id ? "border-red-500 bg-red-950/40" : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"}`}>
                <div className="text-[10px] uppercase tracking-widest text-zinc-500 flex items-center gap-1"><Flag className="w-3 h-3" /> vs {c.enemy}</div>
                <div className="text-xs font-bold text-zinc-200">{c.theater || "—"}</div>
                <span className={`text-[9px] px-1.5 py-0.5 rounded inline-block mt-1 ${STATUS_STYLE[c.status] || "bg-zinc-700"}`}>{c.status}</span>
              </button>
            ))}
          </div>
          {selected && <ConflictDetail conflict={selected} events={events.filter((e: any) => e.conflict_id === selected.id)} campaign={campaign} mil={mil} onChange={onChange} readOnly={showPast || campaign.mode === "secretary"} />}
        </>
      )}

      {/* Past Wars toggle — pinned at bottom of the wars tab */}
      <div className="pt-3 mt-2 border-t border-zinc-800 flex justify-center">
        <Button variant="outline" onClick={() => setShowPast(s => !s)}
          className="bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100">
          <Archive className="w-3.5 h-3.5 mr-2" />
          {showPast ? `← Back to active wars (${active.length})` : `Past wars (${past.length})`}
        </Button>
      </div>
    </div>
  );
}

function ConflictDetail({ conflict, events, campaign, mil, onChange, readOnly }: any) {
  const [actionType, setActionType] = useState(WAR_ACTION_TYPES[0]);
  const [objective, setObjective] = useState("");
  const [terms, setTerms] = useState("");
  const [busy, setBusy] = useState(false);
  const [nukeBusy, setNukeBusy] = useState(false);
  const [strikeReport, setStrikeReport] = useState<any>(null);

  const [commit, setCommit] = useState<Record<string, number>>({});
  useEffect(() => { setCommit({}); }, [actionType, conflict?.id]);
  const reqs = reqsFor(actionType);
  const us = conflict.us_deployed || {};
  const warPool: Record<string, number> = {
    troops: us.troops || 0, tanks: us.tanks || 0, aircraft: us.aircraft || 0, ships: us.ships || 0, submarines: us.submarines || 0,
  };
  const reqsMet = !reqs.length || commitMeetsReqs(reqs, warPool, commit);

  const issue = async () => {
    if (!objective.trim()) return;
    if (reqs.length && !reqsMet) { toast.error("Commit the required forces from theater first."); return; }
    setBusy(true);
    const finalObjective = objective + buildCommitNote(commit);
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: {
        action: "conflict_order", campaign_id: campaign.id, conflict_id: conflict.id,
        action_type: actionType, target: conflict.enemy, objective: finalObjective,
        committed_units: commit,
      },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Order logged. Resolves on next week advance.");
    setObjective(""); setCommit({}); onChange();
  };

  const launchNuke = async () => {
    const warheads = mil.nuclear_warheads ?? 0;
    if (warheads <= 0) { toast.error("No nuclear warheads in arsenal."); return; }
    const justification = prompt(
      `☢ LAUNCH NUCLEAR STRIKE on ${conflict.enemy}?\n\nThis breaks the nuclear taboo. Allies will recoil; retaliation is likely.\nThis CANNOT be undone.\n\nState the strategic justification (visible to history):`
    );
    if (!justification || !justification.trim()) return;
    setNukeBusy(true);
    const { data, error } = await supabase.functions.invoke("potus-ai", {
      body: {
        action: "nuclear_strike",
        campaign_id: campaign.id,
        conflict_id: conflict.id,
        target: conflict.enemy,
        target_type: "state",
        justification: justification.trim(),
        yield_kt: 150,
      },
    });
    setNukeBusy(false);
    if (error) return toast.error(error.message);
    if (data?.error) return toast.error(data.error);
    setStrikeReport(data);
    onChange();
  };

  const negotiate = async () => {
    if (!terms.trim()) return;
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "conflict_negotiate", campaign_id: campaign.id, conflict_id: conflict.id, terms },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(data?.result?.accepted ? "Terms accepted." : "Terms rejected.");
    setTerms(""); onChange();
  };


  const enemy = conflict.enemy_forces || {};
  const allKeys = Array.from(new Set([...Object.keys(us), ...Object.keys(enemy)]));
  const isCeasefire = conflict.status === "ceasefire";
  const isLive = !readOnly && (conflict.status === "active" || conflict.status === "escalated" || isCeasefire);

  return (
    <div className="space-y-3">
      <div className="bg-zinc-900 border-2 border-red-900/40 rounded p-3">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-zinc-500">// {readOnly ? "past war" : "active war"}</div>
            <div className="text-lg font-bold text-red-400 flex items-center gap-2"><Swords className="w-4 h-4" /> United States vs {conflict.enemy}</div>
            <div className="text-xs text-zinc-400">
              {conflict.theater} · started week {conflict.started_week}
              {conflict.ended_week ? ` · ended week ${conflict.ended_week}` : ""}
            </div>
          </div>
          <div className={`px-3 py-1 rounded text-xs font-bold ${STATUS_STYLE[conflict.status]}`}>{conflict.status.toUpperCase()}</div>
        </div>
        {conflict.objective && <div className="text-xs text-zinc-300 italic mb-2">▸ Objective: {conflict.objective}</div>}
        {conflict.summary && <div className="text-xs text-zinc-400 border-l-2 border-amber-600 pl-2 mb-2">{conflict.summary}</div>}
        {((conflict.allies?.length || 0) + (conflict.enemy_allies?.length || 0)) > 0 && (
          <div className="text-[11px] grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-zinc-800">
            <div>
              <div className="uppercase tracking-widest text-zinc-500 text-[9px] mb-1">US-aligned</div>
              <div className="text-blue-300">{(conflict.allies || []).join(", ") || "—"}</div>
            </div>
            <div>
              <div className="uppercase tracking-widest text-zinc-500 text-[9px] mb-1">{conflict.enemy}-aligned</div>
              <div className="text-red-300">{(conflict.enemy_allies || []).join(", ") || "—"}</div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Stat icon={Skull} label="US KIA" value={conflict.us_casualties.toLocaleString()} accent="text-red-400" />
        <Stat icon={Skull} label="Enemy KIA" value={conflict.enemy_casualties.toLocaleString()} accent="text-amber-300" />
        <Stat icon={Skull} label="Civilian KIA" value={conflict.civilian_casualties.toLocaleString()} accent="text-orange-400" />
        <Stat icon={Activity} label="Public Support" value={`${conflict.public_support}%`} accent={conflict.public_support>60?"text-emerald-400":conflict.public_support>30?"text-amber-400":"text-red-400"} />
      </div>
      <Gauge label="Escalation Level" value={conflict.escalation} icon={AlertTriangle} />

      <div className="bg-zinc-900 border border-zinc-800 rounded p-3">
        <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2">// force comparison</div>
        {allKeys.length === 0 ? <p className="text-xs text-zinc-500 italic">No forces deployed yet.</p> : (
          <div className="space-y-2">
            {allKeys.map(k => {
              const u = (us as any)[k] || 0, e = (enemy as any)[k] || 0;
              const total = u + e || 1;
              return (
                <div key={k}>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-0.5">
                    <span className="text-blue-300 font-bold">US {u.toLocaleString()}</span>
                    <span className="uppercase tracking-wider text-zinc-500">{k.replace(/_/g," ")}</span>
                    <span className="text-red-300 font-bold">{conflict.enemy} {e.toLocaleString()}</span>
                  </div>
                  <div className="flex h-2 rounded overflow-hidden bg-zinc-800">
                    <div className="bg-blue-600" style={{ width: `${(u/total)*100}%` }} />
                    <div className="bg-red-600" style={{ width: `${(e/total)*100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {isLive && <DeploymentManager conflict={conflict} mil={mil} onChange={onChange} />}
      {isLive && !!campaign.mods?.strategic_mode && <StrategicLauncher campaign={campaign} conflict={conflict} onChange={onChange} />}


      {isLive && (
        <div className={`bg-zinc-900 border-2 ${isCeasefire ? "border-amber-600/60" : "border-amber-700/40"} rounded p-3 space-y-2`}>
          <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
            {isCeasefire ? "⚠ break ceasefire — resume warfare" : "⚔ plan offensive / response"}
          </div>
          {isCeasefire && (
            <p className="text-[11px] text-amber-300/90 leading-relaxed">
              Ceasefire is in effect. Issuing a strike order will <span className="font-bold">shatter the truce</span> and reignite active hostilities. Allies and the public will react.
            </p>
          )}
          <div className="grid sm:grid-cols-2 gap-2">
            <select value={actionType} onChange={e => setActionType(e.target.value)}
              className="bg-zinc-950 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 font-mono">
              {WAR_ACTION_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
            <Input value={conflict.enemy} disabled
              className="bg-zinc-950 border-zinc-700 text-zinc-300 font-mono text-sm opacity-70" />
          </div>
          <Textarea value={objective} onChange={e=>setObjective(e.target.value)} rows={3}
            placeholder="Objective — target, expected outcome"
            className="bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm" />
          <ForceCommit reqs={reqs} pool={warPool} value={commit} onChange={setCommit}
            poolLabel="from theater deployment" />
          <Button onClick={issue} disabled={busy || !objective.trim() || (reqs.length > 0 && !reqsMet)}
            className="w-full bg-red-700 hover:bg-red-600 text-white font-bold">
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Crosshair className="w-4 h-4 mr-2" />}
            {isCeasefire ? "BREAK CEASEFIRE & ISSUE ORDER" : "ISSUE ORDER (resolves on next week)"}
          </Button>
        </div>
      )}

      {isLive && <NuclearOption conflict={conflict} mil={mil} nukeBusy={nukeBusy} launchNuke={launchNuke} />}
      {strikeReport && <StrikeReportDialog report={strikeReport} target={conflict.enemy} onClose={() => setStrikeReport(null)} />}

      {isLive && (
        <div className="bg-zinc-900 border border-emerald-700/40 rounded p-3 space-y-2">
          <div className="text-[10px] uppercase tracking-widest text-emerald-400 font-bold">
            {isCeasefire ? "☮ deepen ceasefire into lasting peace" : "☮ negotiate ceasefire / peace"}
          </div>
          {isCeasefire && (
            <p className="text-[11px] text-emerald-300/80 leading-relaxed">
              Push the truce toward a full settlement — territorial agreements, normalization, sanctions relief, withdrawal. Success closes the war for good.
            </p>
          )}
          <Textarea value={terms} onChange={e=>setTerms(e.target.value)} rows={2}
            placeholder={isCeasefire ? "Peace terms (recognition, withdrawal, reparations, normalization…)" : "Proposed terms (territorial concessions, prisoner exchange, withdrawal timeline…)"}
            className="bg-zinc-950 border-zinc-700 text-zinc-100 font-sans text-sm" />
          <Button onClick={negotiate} disabled={busy || !terms.trim()}
            className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold">
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Handshake className="w-4 h-4 mr-2" />}
            {isCeasefire ? "PURSUE FINAL PEACE" : "OPEN NEGOTIATIONS"}
          </Button>
        </div>
      )}


      <div>
        <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2 border-b border-zinc-800 pb-1">// war log · {events.length} events</div>
        {events.length === 0 ? <p className="text-xs text-zinc-500 italic">No events recorded yet.</p> : (
          <div className="space-y-2">
            {events.map((e: any) => {
              const tone = e.kind === "player_action" ? "border-blue-600 bg-blue-950/30"
                : e.kind === "enemy_action" ? "border-red-600 bg-red-950/30"
                : e.kind === "diplomacy" ? "border-emerald-600 bg-emerald-950/30"
                : e.kind === "battle" ? "border-amber-600 bg-amber-950/30"
                : "border-zinc-700 bg-zinc-900";
              return (
                <div key={e.id} className={`border-l-4 ${tone} rounded-r p-2`}>
                  <div className="flex items-center justify-between text-[10px] text-zinc-400 mb-1">
                    <span className="uppercase tracking-wider font-bold">{e.kind.replace("_"," ")} · W{e.week}</span>
                    <span className={`px-1.5 py-0.5 rounded ${e.status==="completed"?"bg-emerald-700 text-white":e.status==="failed"?"bg-red-700 text-white":e.status==="ordered"?"bg-amber-600 text-zinc-950":"bg-zinc-700 text-zinc-200"}`}>{e.status}</span>
                  </div>
                  <div className="text-sm font-bold text-zinc-100">{e.title}</div>
                  {e.description && <p className="text-xs text-zinc-300 mt-1 whitespace-pre-line">{e.description}</p>}
                  {(e.us_casualties > 0 || e.enemy_casualties > 0) && (
                    <div className="text-[10px] text-zinc-400 mt-1">
                      {e.us_casualties > 0 && <span className="text-red-400 mr-2">US KIA {e.us_casualties}</span>}
                      {e.enemy_casualties > 0 && <span className="text-amber-300">Enemy KIA {e.enemy_casualties}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function NuclearOption({ conflict, mil, nukeBusy, launchNuke }: any) {
  const { isPremium } = useIsPremium();
  const [lock, setLock] = useState(false);
  const onClick = () => { if (!isPremium) { setLock(true); return; } launchNuke(); };
  return (
    <div className="bg-zinc-950 border-2 border-red-700 rounded p-3 space-y-2 ring-2 ring-red-900/40">
      <div className="text-[10px] uppercase tracking-widest text-red-400 font-bold flex items-center gap-2">
        <Atom className="w-3.5 h-3.5" /> ☢ nuclear option — first-use authorization
        {!isPremium && (
          <span className="ml-auto inline-flex items-center gap-1 text-[9px] font-black px-1.5 py-0.5 rounded bg-gradient-to-r from-[hsl(220_85%_30%)] via-white to-[hsl(0_75%_45%)] text-[hsl(220_85%_15%)] border border-white/40">
            <Lock className="w-2.5 h-2.5" /> PREMIUM
          </span>
        )}
      </div>
      <p className="text-[11px] text-zinc-400 leading-relaxed">
        Authorize a strategic nuclear strike on <span className="text-red-300 font-bold">{conflict.enemy}</span>.
        Warheads available: <span className="text-amber-300 font-bold">{(mil.nuclear_warheads ?? 0).toLocaleString()}</span>.
        Allies will recoil. Retaliation is probable. Approval will crater.
      </p>
      <Button
        onClick={onClick}
        disabled={nukeBusy || (mil.nuclear_warheads ?? 0) <= 0}
        className="w-full bg-red-800 hover:bg-red-700 text-white font-bold tracking-widest"
      >
        {nukeBusy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Atom className="w-4 h-4 mr-2" />}
        {isPremium ? "LAUNCH NUCLEAR STRIKE" : "🔒 LAUNCH NUCLEAR STRIKE (PREMIUM)"}
      </Button>
      {lock && <PremiumLockDialog feature="Nuclear Strike Authorization" onClose={() => setLock(false)} />}
    </div>
  );
}

// ============= DEPLOYMENT MANAGER =============
// Player commits stockpile units to a live theater. Recall pulls them back into the national stockpile.
// Combat ability + damage scale with what's deployed (server-side AI prompt + math).
const DEPLOY_SLOTS: { slot: string; label: string; milKey: string }[] = [
  { slot: "troops", label: "Troops", milKey: "troops_deployed" },
  { slot: "tanks", label: "Tanks", milKey: "tanks" },
  { slot: "aircraft", label: "Combat Aircraft", milKey: "combat_aircraft" },
  { slot: "ships", label: "Warships", milKey: "warships" },
  { slot: "submarines", label: "Submarines", milKey: "submarines" },
];

function DeploymentManager({ conflict, mil, onChange }: any) {
  const [deltas, setDeltas] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const us = conflict.us_deployed || {};
  const setDelta = (slot: string, val: number) => setDeltas(d => ({ ...d, [slot]: val }));

  const commit = async () => {
    const filtered: Record<string, number> = {};
    for (const [k, v] of Object.entries(deltas)) if (v) filtered[k] = v;
    if (!Object.keys(filtered).length) return toast.error("Adjust at least one slot first.");
    setBusy(true);
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "adjust_deployment", campaign_id: conflict.campaign_id, conflict_id: conflict.id, deltas: filtered },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Deployment updated. Combat power recalculated for next week.");
    setDeltas({});
    onChange?.();
  };

  return (
    <div className="bg-zinc-900 border-2 border-blue-700/40 rounded p-3 space-y-2">
      <div className="text-[10px] uppercase tracking-widest text-blue-300 font-bold flex items-center gap-2">
        <Truck className="w-3.5 h-3.5" /> manage deployed units · theater {conflict.theater || "—"}
      </div>
      <p className="text-[11px] text-zinc-400 leading-relaxed">
        Move units between the national stockpile and the front. <span className="text-emerald-400 font-bold">+</span> deploys more (committed from stockpile).{" "}
        <span className="text-amber-400 font-bold">−</span> recalls (returns to stockpile). Deployed levels directly affect what your forces can do — and what they can lose.
      </p>
      <div className="space-y-2">
        {DEPLOY_SLOTS.map(({ slot, label, milKey }) => {
          const deployed = Number((us as any)[slot] || 0);
          const stock = Number((mil as any)[milKey] || 0);
          const d = deltas[slot] || 0;
          const projDep = deployed + d;
          const projStock = stock - d;
          const bad = projStock < 0 || projDep < 0;
          return (
            <div key={slot} className="grid grid-cols-12 items-center gap-2 text-xs">
              <div className="col-span-3 uppercase tracking-wider text-zinc-400 font-mono">{label}</div>
              <div className="col-span-3 text-zinc-500 text-[10px]">
                stockpile <span className={`font-bold ${projStock < 0 ? "text-red-400" : "text-zinc-200"}`}>{projStock.toLocaleString()}</span>
                <span className="text-zinc-600"> / {stock.toLocaleString()}</span>
              </div>
              <div className="col-span-3 text-zinc-500 text-[10px]">
                deployed <span className={`font-bold ${projDep < 0 ? "text-red-400" : "text-blue-300"}`}>{projDep.toLocaleString()}</span>
                <span className="text-zinc-600"> / {deployed.toLocaleString()}</span>
              </div>
              <div className="col-span-3 flex items-center gap-1 justify-end">
                <button onClick={() => setDelta(slot, d - (slot === "troops" ? 1000 : 5))}
                  className="px-2 py-0.5 bg-amber-900/40 hover:bg-amber-800/60 text-amber-200 rounded font-mono">−</button>
                <input value={d} onChange={e => setDelta(slot, parseInt(e.target.value) || 0)}
                  className={`w-20 bg-zinc-950 border ${bad ? "border-red-600" : "border-zinc-700"} rounded px-2 py-0.5 text-zinc-100 text-right font-mono`} />
                <button onClick={() => setDelta(slot, d + (slot === "troops" ? 1000 : 5))}
                  className="px-2 py-0.5 bg-emerald-900/40 hover:bg-emerald-800/60 text-emerald-200 rounded font-mono">+</button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 pt-1">
        <Button onClick={commit} disabled={busy} className="flex-1 bg-blue-700 hover:bg-blue-600 text-white font-bold">
          {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <ArrowUp className="w-4 h-4 mr-2" />}
          COMMIT DEPLOYMENT CHANGES
        </Button>
        {Object.values(deltas).some(v => v) && (
          <Button onClick={() => setDeltas({})} variant="outline" className="bg-zinc-950 border-zinc-700 text-zinc-300">
            Reset
          </Button>
        )}
      </div>
      <p className="text-[10px] text-zinc-500 italic">When the war ends, all surviving deployed units flow back into the national stockpile automatically.</p>
    </div>
  );
}

function StrategicLauncher({ campaign, conflict, onChange }: any) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} className="w-full bg-amber-600 hover:bg-amber-500 text-black font-bold">Open strategic theater map</Button>
      {open && <StrategicWarDialog campaign={campaign} conflict={conflict} onClose={() => { setOpen(false); onChange?.(); }} />}
    </>
  );
}


function StrikeReportDialog({ report, target, onClose }: any) {
  const r = report?.result || {};
  const fmt = (n: any) => Number(n || 0).toLocaleString();
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg bg-zinc-950 border-red-800/60 text-zinc-100">
        <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
          <div className="flex items-center gap-2 text-red-400 font-bold uppercase tracking-widest text-sm"><Atom className="w-4 h-4" /> Nuclear strike on {target}</div>
          <p className="text-sm leading-relaxed">{r.strike_summary}</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-zinc-900 rounded p-2"><div className="text-zinc-500">Enemy casualties</div><div className="font-bold text-red-300">{fmt(r.enemy_casualties)}</div></div>
            <div className="bg-zinc-900 rounded p-2"><div className="text-zinc-500">Civilian casualties</div><div className="font-bold text-red-300">{fmt(r.civilian_casualties)}</div></div>
            <div className="bg-zinc-900 rounded p-2"><div className="text-zinc-500">Target destroyed</div><div className="font-bold">{r.target_destroyed ? "Yes" : "Partly"}</div></div>
            <div className="bg-zinc-900 rounded p-2"><div className="text-zinc-500">Approval change</div><div className="font-bold text-amber-300">{Math.round(Number(r.approval_delta || 0))}</div></div>
          </div>
          {r.retaliation && (
            <div className="bg-zinc-900 border border-red-900/50 rounded p-2 text-xs">
              <div className="uppercase tracking-widest text-[10px] text-red-400 font-bold">Retaliation: {r.retaliation.will_retaliate ? r.retaliation.retaliation_kind : "none expected"}</div>
              <p className="mt-1">{r.retaliation.retaliation_summary}</p>
            </div>
          )}
          {(r.leader_reactions || []).slice(0, 4).map((l: any, i: number) => (
            <div key={i} className="text-xs border-l-2 border-zinc-700 pl-2"><span className="font-bold">{l.country}:</span> <span className="italic text-zinc-400">"{l.quote}"</span></div>
          ))}
          {(r.headlines || []).length > 0 && <ul className="text-xs list-disc pl-4 text-zinc-400">{r.headlines.map((h: string, i: number) => <li key={i}>{h}</li>)}</ul>}
          <Button onClick={onClose} className="w-full">Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
