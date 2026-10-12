import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eye, Globe2, Radio, FileText, ShieldCheck, Loader2, Ban, Crosshair } from "lucide-react";
import { toast } from "sonner";
import { assignedTeams, authorizationIssue, initialIntel, IntelState, OPS, opDef, TEAM_CAPACITY } from "@/lib/intel";
import { inGameDate, turnLabel } from "@/lib/turns";
import { WorldCountryMap } from "./WorldCountryMap";

type Actor = { country: string; name: string; stance: string | null; relation: number | null };
export function IntelDialog({ campaign, onClose }: any) {
  const [intel, setIntel] = useState<IntelState>(() => campaign.mods?.intel || initialIntel());
  const [actors, setActors] = useState<Actor[]>([]);
  const [conflicts, setConflicts] = useState<{ enemy: string; status: string }[]>([]);
  const [target, setTarget] = useState("");
  const [key, setKey] = useState("open_source");
  const [objective, setObjective] = useState("");
  const [finding, setFinding] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("briefing");
  const self = campaign.country === "UK" ? "United Kingdom" : "United States";
  const year = inGameDate(campaign.start_year || 2026, campaign.current_week).year;
  const week = campaign.current_week || 1;
  const agency = campaign.country === "UK" ? "Joint Intelligence Committee" : year < 1947 ? "Executive Intelligence Briefing" : year < 2005 ? "Director of Central Intelligence" : "Office of the Director of National Intelligence";
  const definition = opDef(key);
  const active = intel.ops.filter(o => o.status === "active");
  const used = assignedTeams(intel);
  const actor = actors.find(a => a.country === target);
  const reports = (intel.reports ?? []).filter(r => !target || r.target === target);
  const issue = authorizationIssue(intel, key, target, year, self, finding, objective);
  useEffect(() => {
    let live = true;
    Promise.all([
      supabase.from("world_actors").select("country,name,stance,relation").eq("campaign_id", campaign.id).eq("kind", "country"),
      supabase.from("conflicts").select("enemy,status").eq("campaign_id", campaign.id),
    ]).then(([a, c]) => {
      if (!live) return;
      if (a.error || c.error) { setLoadError("Country briefings could not be loaded. Close and reopen to retry."); return; }
      setActors((a.data || []).filter(a => a.country && a.country !== self) as Actor[]);
      setConflicts(c.data || []);
    }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [campaign.id, self]);

  // Re-read mods before saving to preserve changes in other portfolios. Authorizations
  // are validated again against the saved intelligence state, not just button state.
  const commit = async (mutate: (current: IntelState) => IntelState, message: string) => {
    if (saving) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.from("campaigns").select("mods,current_week,start_year").eq("id", campaign.id).single();
      if (error) throw error;
      if (data.current_week !== week) throw new Error("The turn changed. Reopen Intelligence before issuing orders.");
      const mods = (data.mods ?? {}) as Record<string, any>;
      const next = mutate(mods.intel || initialIntel());
      const { error: saveError } = await supabase.from("campaigns").update({ mods: { ...mods, intel: next } as any }).eq("id", campaign.id);
      if (saveError) throw saveError;
      setIntel(next); toast.success(message);
      return true;
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Order could not be saved."); return false; }
    finally { setSaving(false); }
  };
  const authorize = async () => {
    const saved = await commit(current => {
      const error = authorizationIssue(current, key, target, year, self, finding, objective);
      if (error) throw new Error(error);
      return { ...current, ops: [{ id: crypto.randomUUID(), key, target, started: week, status: "active", objective: objective.trim(), ...(definition?.category === "covert" ? { finding: finding.trim() } : {}) }, ...current.ops] };
    }, "Tasking authorized. Reporting will arrive after the collection cycle.");
    if (saved) { setObjective(""); setFinding(""); setTab("operations"); }
  };
  const investigate = () => commit(current => {
    if (current.investigation) throw new Error("A security review is already underway.");
    if (assignedTeams(current) + 2 > TEAM_CAPACITY) throw new Error("Two teams must be available for the review.");
    return { ...current, investigation: { started: week }, log: [{ week, text: "A compartmented security review was opened. Two teams assigned; findings expected in four weeks.", tone: "neutral" }, ...current.log] };
  }, "Security review opened; findings are not yet known.");

  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="intel-room max-w-6xl h-[90dvh] flex flex-col p-0 overflow-hidden" aria-describedby="intel-description">
      <DialogHeader className="px-5 pt-5 pb-4 border-b border-border">
        <div className="flex items-center gap-2 text-primary text-[10px] font-mono uppercase tracking-widest"><Eye className="h-4 w-4" /> Classified · Executive briefing</div>
        <DialogTitle className="text-2xl text-left">Intelligence Directorate</DialogTitle>
        <DialogDescription id="intel-description" className="text-left">{agency} · {turnLabel(campaign)}</DialogDescription>
      </DialogHeader>
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="grid grid-cols-3 border-b border-border divide-x divide-border">
          {[{ n: active.length, label: "Active missions" }, { n: `${TEAM_CAPACITY - used}/${TEAM_CAPACITY}`, label: "Teams available" }, { n: intel.reports?.length ?? 0, label: "Assessments filed" }].map(s => <div key={s.label} className="p-3 sm:px-5"><div className="font-mono text-xl text-primary">{s.n}</div><div className="text-[11px] text-muted-foreground">{s.label}</div></div>)}
        </div>
        <Tabs value={tab} onValueChange={setTab} className="p-3 sm:p-5">
          <TabsList className="grid grid-cols-3 w-full mb-4"><TabsTrigger value="briefing"><Globe2 className="h-4 w-4 mr-1" />Briefing</TabsTrigger><TabsTrigger value="operations"><Radio className="h-4 w-4 mr-1" />Operations</TabsTrigger><TabsTrigger value="oversight"><ShieldCheck className="h-4 w-4 mr-1" />Oversight</TabsTrigger></TabsList>
          <TabsContent value="briefing">
            <div className="grid lg:grid-cols-[1.6fr_1fr] gap-5">
              <section className="min-w-0">
                <div className="flex justify-between items-center mb-2"><h3 className="text-sm font-semibold">Global intelligence picture</h3><span className="text-xs font-mono text-muted-foreground">{year}</span></div>
                <WorldCountryMap actors={actors.map(a => ({ country: a.country, relation: a.relation ?? 50, stance: a.stance ?? undefined }))} conflicts={conflicts} year={year} flags={campaign.mods} selfCountry={self} variant="intel" selectedCountry={target} onSelect={country => { if (country !== self) setTarget(country); }} />
                <div className="flex gap-4 flex-wrap text-[11px] text-muted-foreground py-2"><span>Blue · diplomatic contact</span><span>Red · hostile / conflict</span><span>Bright blue · selected</span></div>
                <label htmlFor="intel-target" className="text-xs text-muted-foreground">Country desk</label>
                <select id="intel-target" value={target} onChange={e => setTarget(e.target.value)} className="w-full mt-1 h-10 bg-background border border-input rounded px-2 text-sm"><option value="">Select a country</option>{target && !actors.some(a => a.country === target) && <option value={target}>{target}</option>}{actors.slice().sort((a,b) => a.country.localeCompare(b.country)).map(a => <option key={a.country} value={a.country}>{a.country}</option>)}</select>
                {loading && <p className="text-xs text-muted-foreground mt-2">Loading country desks…</p>}{loadError && <p role="alert" className="text-sm text-destructive mt-2">{loadError}</p>}
                <section className="border-t border-border mt-5 pt-4">
                  <h3 className="text-sm font-semibold flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> Assessments {target && `· ${target}`}</h3>
                  {reports.length ? reports.slice(0, 8).map(r => <article key={r.id} className="py-3 border-b border-border"><div className="text-[10px] uppercase font-mono text-primary">{r.discipline} · {r.confidence} confidence · Wk {r.week}</div><p className="text-sm mt-1">{r.text}</p><p className="text-xs text-muted-foreground mt-1">{r.target}</p></article>) : <p className="text-sm text-muted-foreground mt-3">No collection reports filed{target ? " for this country" : ""}. Enemy intentions and force strength are unverified.</p>}
                </section>
              </section>
              <section className="lg:border-l lg:border-border lg:pl-5 space-y-4">
                <div><div className="text-[10px] font-mono text-primary uppercase tracking-widest">Country desk</div><h3 className="text-xl mt-1">{target || "No desk selected"}</h3><p className="text-xs text-muted-foreground mt-1">{actor ? `${actor.name} · ${actor.stance || "No diplomatic assessment"}` : target ? "No current diplomatic reporting on file." : "Awaiting country selection"}</p></div>
                {target && <>
                  <div className="border-y border-border py-3 text-xs space-y-1"><p>Diplomatic relation: {actor ? `${actor.relation ?? 50}/100` : "Unknown"}</p><p>Filed assessments: {reports.length}</p><p>Active missions: {active.filter(o => o.target === target).length}</p></div>
                  <div><label htmlFor="intel-mission" className="text-xs text-muted-foreground">Collection / action proposal</label><select id="intel-mission" value={key} onChange={e => setKey(e.target.value)} className="w-full h-10 mt-1 border border-input bg-background rounded px-2 text-sm">{OPS.filter(o => year >= (o.minYear ?? 0)).map(o => <option key={o.key} value={o.key}>{o.label}</option>)}</select></div>
                  <p className="text-sm text-muted-foreground">{definition?.desc}</p>
                  <div className="flex gap-3 text-xs text-primary font-mono"><span>{definition?.weeks} weeks</span><span>{definition?.teams} teams</span><span>{definition?.discipline}</span></div>
                  <div><label htmlFor="intel-objective" className="text-xs text-muted-foreground">Intelligence objective</label><Textarea id="intel-objective" value={objective} onChange={e => setObjective(e.target.value)} maxLength={600} placeholder="What question should the assessment answer?" className="mt-1 min-h-24" /></div>
                  {definition?.category === "covert" && <div className="border-t border-border pt-3"><label htmlFor="intel-finding" className="text-xs font-semibold text-primary">Executive finding · required</label><Textarea id="intel-finding" value={finding} onChange={e => setFinding(e.target.value)} maxLength={1200} placeholder="State the national-security purpose, limits and acceptable risks." className="mt-2 min-h-28" /><p className="text-xs text-muted-foreground mt-2">Classified legislative notification is recorded with the finding. Exposure can trigger inquiries; outcomes are not guaranteed.</p></div>}
                  {issue && <p className="text-xs text-muted-foreground">{issue}</p>}
                  <Button className="w-full gap-2" onClick={authorize} disabled={saving || !!issue}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}Authorize tasking</Button>
                </>}
              </section>
            </div>
          </TabsContent>
          <TabsContent value="operations" className="space-y-4">
            <div className="flex justify-between gap-2"><h3 className="font-semibold">Mission register</h3><span className="text-xs text-muted-foreground">{used} of {TEAM_CAPACITY} teams assigned</span></div>
            {intel.ops.length ? intel.ops.map(o => <article key={o.id} className="border border-border rounded-md p-4">
              <div className="flex justify-between flex-wrap gap-2"><div><h3 className="font-semibold text-sm">{opDef(o.key)?.label || o.key} · {o.target}</h3><p className="text-xs text-muted-foreground mt-1">Wk {o.started} · {o.status === "active" ? `${Math.max(0, (opDef(o.key)?.weeks ?? 0) - (week - o.started))} weeks until reporting` : o.status === "success" ? "Reporting filed" : o.status === "failed" ? "Objectives not met" : "Recalled"}{o.exposed ? " · Publicly exposed" : " · Classified"}</p></div>{o.status === "active" && <Button variant="outline" size="sm" disabled={saving} onClick={() => commit(current => ({ ...current, ops: current.ops.map(x => x.id === o.id ? { ...x, status: "cancelled", resolved_week: week } : x), log: [{ week, tone: "neutral", text: `${opDef(o.key)?.label} in ${o.target} recalled; assets withdrawn. No new assessment filed.` }, ...current.log] }), "Mission recalled.")}><Ban className="h-4 w-4 mr-1" />Recall</Button>}</div>
              {o.objective && <p className="text-sm mt-3">{o.objective}</p>}{o.finding && <p className="text-xs text-muted-foreground mt-2">Finding / notification record: {o.finding}</p>}
            </article>) : <p className="text-muted-foreground text-sm py-8">No missions authorized.</p>}
          </TabsContent>
          <TabsContent value="oversight" className="space-y-5">
            <section className="border-b border-border pb-5"><h3 className="font-semibold mb-2">Counterintelligence & source security</h3><p className="text-sm text-muted-foreground mb-3">{intel.investigation ? `Security review underway. Findings due in ${Math.max(0, 4 - (week - intel.investigation.started))} weeks; two teams assigned.` : intel.mole_suspected ? "Possible compromise reported. Source reliability is reduced; no individual has been proven responsible." : "No active compromise alert. Routine access and source validation remain in effect."}</p><Button variant="outline" disabled={saving || !!intel.investigation || used + 2 > TEAM_CAPACITY} onClick={investigate}><ShieldCheck className="h-4 w-4 mr-2" />Open security review</Button></section>
            <section><h3 className="font-semibold">Legislative oversight</h3><p className="text-sm text-muted-foreground mt-2">{intel.oversight ?? 0} exposure inquiries recorded. Covert actions require an executive finding and a classified notification record. Collection reports are not public victories.</p></section>
            <section><h3 className="font-semibold mb-3">Directorate record</h3>{intel.log.length ? intel.log.map((l,i) => <p key={`${l.week}-${i}`} className="border-t border-border py-3 text-sm"><span className="font-mono text-xs text-primary mr-2">Wk {l.week}</span>{l.text}</p>) : <p className="text-sm text-muted-foreground">No entries filed.</p>}</section>
          </TabsContent>
        </Tabs>
      </div>
      <div className="border-t border-border px-5 py-2 text-[10px] font-mono text-muted-foreground flex justify-between gap-2"><span>CLASSIFIED // EXECUTIVE ACCESS</span><span>Evidence ≠ certainty</span></div>
    </DialogContent>
  </Dialog>;
}
