import { useEffect, useMemo, useRef, useState } from "react";
import { invokeAI } from '@/lib/aiClient';
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Rocket, Loader2, Send, UserCog, CheckCircle2, XCircle, Lock } from "lucide-react";
import { toast } from "sonner";
import { UltimateTag } from "@/components/UltimateTag";
import { yearOf, defaultSpaceBudgetBillions } from "@/lib/eras";
import { spaceBudgetImpact } from "@/lib/spaceBudget";
import {
  ADMINISTRATORS, MISSIONS, RIVAL_FIRSTS, rivalFor, fundsB, annualCost, availability, committedB, fundingRatio, initialSpaceState,
  missionDef, successChance, type SpaceState,
} from "@/lib/spaceProgram";

/** Persist the program into the campaign record, merging with the latest mods. */
async function saveSpace(campaignId: string, space: SpaceState) {
  const { data } = await supabase.from("campaigns").select("mods").eq("id", campaignId).single();
  const mods = { ...((data?.mods as any) || {}), space };
  const { error } = await supabase.from("campaigns").update({ mods }).eq("id", campaignId);
  if (error) throw error;
}

export const SpaceAgencyDialog = ({ campaign, onClose }: any) => {
  const year = useMemo(() => yearOf(campaign.start_year || 2026, campaign.current_week), [campaign.start_year, campaign.current_week]);
  const realistic = defaultSpaceBudgetBillions(year);
  const [space, setSpace] = useState<SpaceState>(() => campaign.mods?.space || initialSpaceState(year, realistic));
  const [saving, setSaving] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(space.budget_b));
  const [adminName, setAdminName] = useState("");
  const [chat, setChat] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.from("chat_messages").select("*").eq("campaign_id", campaign.id).eq("scope", "space_agency")
      .order("created_at", { ascending: true }).then(({ data }: any) => setChat(data || []));
  }, [campaign.id]);

  const commit = async (next: SpaceState, msg?: string) => {
    setSaving(true);
    try { await saveSpace(campaign.id, next); setSpace(next); if (msg) toast.success(msg); }
    catch (e: any) { toast.error(e.message || "Could not save the space program."); }
    finally { setSaving(false); }
  };

  const committed = committedB(space);
  const coverage = fundingRatio(space);
  const active = space.missions.filter(m => m.status === "active");
  const finished = space.missions.filter(m => m.status !== "active");
  const budgetImpact = spaceBudgetImpact(Number(budgetDraft) || 0, year);

  const setBudget = async () => {
    const amt = Math.max(0, Math.round((Number(budgetDraft) || 0) * 10) / 10);
    await commit({ ...space, budget_b: amt }, `Budget request of $${amt}B sent to Congress.`);
    if (budgetImpact.headline) {
      await supabase.from("decisions").insert({ campaign_id: campaign.id, week: campaign.current_week, kind: "policy", title: budgetImpact.headline, details: `Space budget request: $${amt}B for FY${year + 1}. ${budgetImpact.flavor}` } as any);
    }
  };

  const appoint = async (key: string) => {
    const name = adminName.trim();
    if (!name) { toast.error("Enter the nominee's name."); return; }
    await commit({ ...space, administrator: { key, name } }, `${name} nominated as Administrator.`);
    setAdminName("");
  };

  const start = async (key: string) => {
    const def = missionDef(key)!;
    if (!space.administrator) { toast.error("Appoint an Administrator first."); return; }
    const next: SpaceState = { ...space, missions: [...space.missions, { id: crypto.randomUUID(), key, started_week: campaign.current_week, progress_weeks: 0, test_done: false, setbacks: 0, status: "active" }] };
    await commit(next, `${def.label} approved.`);
    await supabase.from("decisions").insert({ campaign_id: campaign.id, week: campaign.current_week, kind: "policy", title: `Space program: ${def.label}`, details: `${def.desc} Estimated $${def.costB}B over ~${Math.round(def.weeks / 52 * 10) / 10} years.` } as any);
  };

  const cancel = async (id: string) => {
    if (!confirm("Cancel this program? Money already spent is lost, and contractors will lobby against you.")) return;
    await commit({ ...space, missions: space.missions.map(m => m.id === id ? { ...m, status: "cancelled" as const } : m) }, "Program cancelled.");
  };

  const send = async () => {
    if (!input.trim()) return;
    const text = input; setInput(""); setChatBusy(true);
    setChat(m => [...m, { role: "user", content: text, id: crypto.randomUUID() }]);
    try {
      const ctx = `[SPACE AGENCY ${year}] Administrator: ${space.administrator?.name || "(vacant)"}. Budget $${space.budget_b}B, funding coverage ${Math.round(coverage * 100)}%. Programs: ${active.map(m => `${missionDef(m.key)?.label} ${Math.round(m.progress_weeks / missionDef(m.key)!.weeks * 100)}%`).join("; ") || "none"}. Answer realistically for ${year}. Question: ${text}`;
      const { data, error } = await invokeAI({ action: "situation_room_chat", campaign_id: campaign.id, message: ctx });
      if (error) throw error;
      const replies = Array.isArray(data?.replies) ? data.replies : [{ name: space.administrator?.name || "Administrator", content: data?.reply || "Understood, Mr. President." }];
      setChat(m => [...m, ...replies.map((r: any) => ({ role: "assistant", content: r.content, sender_name: r.name, id: crypto.randomUUID() }))]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999 }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setChatBusy(false); }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[92vh] flex flex-col p-0 gap-0">
        <div className="border-b border-border px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Rocket className="w-6 h-6 text-accent shrink-0" />
            <div className="min-w-0">
              <DialogTitle className="serif text-lg flex items-center gap-2">Space Agency <UltimateTag /></DialogTitle>
              <DialogDescription className="text-xs">FY{year} · {space.administrator ? `Administrator ${space.administrator.name}` : "Administrator vacant"}</DialogDescription>
            </div>
          </div>
          <div className="flex gap-4 text-right text-xs">
            <div><div className="font-bold text-base">${space.budget_b}B</div><div className="text-muted-foreground">annual budget</div></div>
            <div><div className={`font-bold text-base ${coverage < 0.6 ? "text-destructive" : coverage < 1 ? "text-accent" : ""}`}>{Math.round(coverage * 100)}%</div><div className="text-muted-foreground">programs funded</div></div>
          </div>
        </div>

        <Tabs defaultValue="programs" className="flex-1 min-h-0 flex flex-col">
          <TabsList className="mx-4 mt-3 grid grid-cols-4">
            <TabsTrigger value="programs" className="text-xs">Programs ({active.length})</TabsTrigger>
            <TabsTrigger value="new" className="text-xs">New mission</TabsTrigger>
            <TabsTrigger value="budget" className="text-xs">Budget & staff</TabsTrigger>
            <TabsTrigger value="brief" className="text-xs">Briefing</TabsTrigger>
          </TabsList>

          <TabsContent value="programs" className="flex-1 overflow-y-auto p-4 space-y-3 mt-0">
            <p className="text-xs text-muted-foreground">Programs progress each turn in proportion to funding. Test flights happen at the halfway mark and can fail; the final mission is never guaranteed. Results also make the news.</p>
            {active.length === 0 && <p className="text-sm text-muted-foreground italic text-center py-6">No programs under way.</p>}
            {active.map(m => {
              const d = missionDef(m.key)!;
              const pct = Math.round((m.progress_weeks / d.weeks) * 100);
              const yearsLeft = coverage > 0 ? ((d.weeks - m.progress_weeks) / 52 / Math.max(0.1, coverage)) : Infinity;
              return (
                <div key={m.id} className="paper p-3 rounded-md border border-border">
                  <div className="flex justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm">{d.label}</div>
                      <div className="text-xs text-muted-foreground">${(annualCost(d) * (m.overrun ?? 1)).toFixed(1)}B/yr{(m.overrun ?? 1) > 1 ? ` (+${Math.round(((m.overrun ?? 1) - 1) * 100)}% overrun)` : ""} · {m.test_done ? "test flight passed" : "test flight pending"} · {m.setbacks} setback{m.setbacks === 1 ? "" : "s"} · ~{Number.isFinite(yearsLeft) ? yearsLeft.toFixed(1) : "∞"} yrs left</div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => cancel(m.id)} disabled={saving}>Cancel</Button>
                  </div>
                  <div className="h-2 mt-2 rounded bg-muted overflow-hidden"><div className="h-full bg-accent" style={{ width: `${pct}%` }} /></div>
                  <div className="text-[11px] mt-1 text-muted-foreground">{pct}% · estimated success odds {Math.round(successChance(d, space, m) * 100)}%</div>
                </div>
              );
            })}
            {(() => {
              const race = RIVAL_FIRSTS.filter(r => r.rival === rivalFor(year) && r.year >= (campaign.start_year || year) - 0);
              if (!race.length) return null;
              const claimed = space.rival_claimed || [];
              return (
                <div className="p-3 rounded-md border border-border">
                  <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Space race vs. {rivalFor(year)}</h3>
                  <ul className="space-y-1 text-xs">
                    {race.map(r => {
                      const ours = space.achievements.includes(r.key) && claimed.includes(r.key);
                      const theirs = claimed.includes(r.key) && !ours;
                      return <li key={r.key} className="flex justify-between gap-2"><span>{missionDef(r.key)?.label}</span><span className={ours ? "text-success" : theirs ? "text-destructive" : "text-muted-foreground"}>{ours ? "We got there first" : theirs ? `${r.rival} first` : `Rival expected ~${r.year}`}</span></li>;
                    })}
                  </ul>
                </div>
              );
            })()}
            {space.log.length > 0 && (
              <div className="pt-2">
                <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Mission record</h3>
                <ul className="space-y-1 text-sm">
                  {space.log.slice(0, 12).map((l, i) => (
                    <li key={i} className="flex gap-2">{l.tone === "good" ? <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />}<span><span className="text-muted-foreground text-xs">Wk {l.week}</span> {l.text}</span></li>
                  ))}
                </ul>
              </div>
            )}
            {finished.length > 0 && <p className="text-xs text-muted-foreground">Closed programs: {finished.map(m => `${missionDef(m.key)?.label} (${m.status})`).join(", ")}</p>}
          </TabsContent>

          <TabsContent value="new" className="flex-1 overflow-y-auto p-4 space-y-2 mt-0">
            <p className="text-xs text-muted-foreground">Missions follow real technical history: each needs the capabilities before it and must be feasible in {year}. Costs are in then-year dollars. Free budget: ${(fundsB(space) * 0.7 - committed).toFixed(1)}B/yr after base operations.</p>
            {MISSIONS.filter(d => year >= d.minYear - 4).map(d => {
              const av = availability(d, space, year);
              const done = space.achievements.includes(d.key);
              return (
                <div key={d.key} className={`p-3 rounded-md border border-border flex flex-wrap items-center gap-3 ${av.ok ? "" : "opacity-70"}`}>
                  <div className="flex-1 min-w-[12rem]">
                    <div className="font-semibold text-sm flex items-center gap-1.5">{done ? <CheckCircle2 className="w-4 h-4 text-success" /> : !av.ok && <Lock className="w-3.5 h-3.5" />}{d.label}{d.crewed && <span className="text-[10px] uppercase text-accent">crewed</span>}</div>
                    <div className="text-xs text-muted-foreground">{d.desc}</div>
                    <div className="text-xs mt-1">${d.costB}B total · ~{(d.weeks / 52).toFixed(1)} yrs at full funding · ${annualCost(d).toFixed(1)}B/yr{!av.ok && <span className="text-muted-foreground"> · {av.reason}</span>}</div>
                  </div>
                  {av.ok && <Button size="sm" onClick={() => start(d.key)} disabled={saving}>Approve</Button>}
                </div>
              );
            })}
          </TabsContent>

          <TabsContent value="budget" className="flex-1 overflow-y-auto p-4 space-y-6 mt-0">
            <section className="space-y-2">
              <h3 className="font-semibold text-sm">Budget request</h3>
              <p className="text-xs text-muted-foreground">A realistic {year} budget is about ${realistic}B. Programs currently need ${committed.toFixed(1)}B/yr; 30% of the budget goes to base operations and staff.</p>
              <div className="flex flex-wrap gap-2 items-center">
                <Input aria-label="Annual budget in billions" type="number" min={0} step={0.1} value={budgetDraft} onChange={e => setBudgetDraft(e.target.value)} className="w-32" />
                <Button onClick={setBudget} disabled={saving}>{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Submit to Congress</Button>
              </div>
              <p className="text-xs text-muted-foreground">{budgetImpact.flavor}</p>
              {space.appropriated_b != null && <p className="text-xs">Congress appropriated <b>${space.appropriated_b}B</b> for FY{space.fiscal_year}. Congress usually trims requests; a new request takes effect next fiscal year.</p>}
            </section>
            <section className="space-y-2">
              <h3 className="font-semibold text-sm flex items-center gap-2"><UserCog className="w-4 h-4" /> Administrator</h3>
              <p className="text-xs text-muted-foreground">Without an Administrator programs move at half speed. Their background affects schedule and reliability.</p>
              <Input aria-label="Nominee name" value={adminName} onChange={e => setAdminName(e.target.value)} placeholder="Nominee's name" className="max-w-xs" maxLength={80} />
              <div className="grid sm:grid-cols-2 gap-2">
                {ADMINISTRATORS.map(a => (
                  <button key={a.key} type="button" onClick={() => appoint(a.key)} disabled={saving}
                    className={`text-left p-3 rounded-md border transition-colors ${space.administrator?.key === a.key ? "border-accent bg-accent/10" : "border-border hover:border-accent/50"}`}>
                    <div className="font-semibold text-sm">{a.label}</div>
                    <div className="text-xs text-muted-foreground">{a.desc}</div>
                  </button>
                ))}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="brief" className="flex-1 min-h-0 flex flex-col mt-0">
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
              {chat.length === 0 && <p className="text-sm text-muted-foreground italic text-center py-6">Ask your Administrator about schedules, risks or rivals.</p>}
              {chat.map(m => (
                <div key={m.id} className={`text-sm p-2.5 rounded-md max-w-[85%] ${m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted"}`}>
                  {m.sender_name && <div className="text-[10px] font-bold uppercase mb-0.5">{m.sender_name}</div>}
                  {m.content}
                </div>
              ))}
            </div>
            <form onSubmit={e => { e.preventDefault(); send(); }} className="border-t border-border p-3 flex gap-2">
              <Input aria-label="Message the Administrator" value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about a launch, the budget, rivals…" />
              <Button type="submit" disabled={chatBusy || !input.trim()}>{chatBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}</Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
