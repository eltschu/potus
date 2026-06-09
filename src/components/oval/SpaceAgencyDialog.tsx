import { useEffect, useState, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Rocket, Satellite, Radio, Send, Loader2, Sparkles, Orbit, Telescope, Atom, UserCog, FlaskConical, CheckCircle2, Clock, Plus, X, DollarSign, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { UltimateTag } from "@/components/UltimateTag";
import { yearOf, defaultSpaceBudgetBillions } from "@/lib/eras";
import { Slider } from "@/components/ui/slider";
import { spaceBudgetImpact, SPACE_BUDGET_SETUP_KEY } from "@/lib/spaceBudget";

type Project = {
  id: string;
  key: string;
  label: string;
  desc: string;
  started_week: number;
  total_weeks: number;
  weeks_done: number;
  budget_billions: number;
  status: "active" | "complete" | "failed";
  notes?: string;
};

type AdminPick = { name: string; bio: string } | null;

const PROJECT_TEMPLATES = [
  { key: "spy_sat", label: "Spy Satellite Constellation", desc: "Boost ISR coverage. Quick win.", weeks: 4, budget: 8, icon: Satellite },
  { key: "lunar_module", label: "Lunar Module Program", desc: "Crewed landing-capable module. Multi-stage.", weeks: 18, budget: 45, icon: Orbit },
  { key: "moon_base", label: "Permanent Lunar Base", desc: "Habitat, power, ISRU. Decade-defining.", weeks: 52, budget: 180, icon: Orbit },
  { key: "mars_crewed", label: "Crewed Mars Mission", desc: "8-year design + transit. Highest prestige.", weeks: 96, budget: 420, icon: Rocket },
  { key: "deep_telescope", label: "Deep-Space Telescope", desc: "Next-gen observatory. Pure science.", weeks: 30, budget: 22, icon: Telescope },
  { key: "asat", label: "Anti-Satellite System", desc: "Kinetic kill demonstrator. Provokes rivals.", weeks: 8, budget: 12, icon: Atom },
  { key: "fusion_drive", label: "Fusion Drive R&D", desc: "Long-shot propulsion breakthrough.", weeks: 78, budget: 95, icon: FlaskConical },
  { key: "private_megacontract", label: "Private Mega-Contract", desc: "$40B award to private launch giant.", weeks: 6, budget: 40, icon: Sparkles },
];

const ADMIN_CANDIDATES = [
  { name: "Dr. Amelia Carrera", bio: "Ex-JPL chief engineer. Mars-program veteran. Detail obsessive." },
  { name: "Gen. Marcus Hale (USSF, ret.)", bio: "Space Force four-star. Procurement hawk, hates delays." },
  { name: "Dr. Yuki Tanaka", bio: "Astrophysicist, two-time Nobel. Science-first philosophy." },
  { name: "Eli Voss", bio: "Private-sector billionaire. Move-fast culture, congressional baggage." },
  { name: "Adm. Rita Okafor", bio: "Navy logistics legend. Best ops manager in govt." },
];

const projectsKey = (cid: string) => `space_projects_${cid}`;
const adminKey = (cid: string) => `space_admin_${cid}`;
const budgetKey = (cid: string) => `space_budget_${cid}`;
const pendingBudgetKey = (cid: string) => `space_pending_budget_${cid}`;

function loadProjects(cid: string): Project[] {
  try { return JSON.parse(localStorage.getItem(projectsKey(cid)) || "[]"); } catch { return []; }
}
function saveProjects(cid: string, p: Project[]) {
  localStorage.setItem(projectsKey(cid), JSON.stringify(p));
}
function loadAdmin(cid: string): AdminPick {
  try { return JSON.parse(localStorage.getItem(adminKey(cid)) || "null"); } catch { return null; }
}
function saveAdmin(cid: string, a: AdminPick) {
  localStorage.setItem(adminKey(cid), JSON.stringify(a));
}
function loadBudget(cid: string, fallback: number): number {
  const v = Number(localStorage.getItem(budgetKey(cid)));
  return Number.isFinite(v) && v > 0 ? v : fallback;
}
function saveBudget(cid: string, b: number) { localStorage.setItem(budgetKey(cid), String(b)); }
function loadPendingBudget(cid: string): { amount: number; effectiveYear: number } | null {
  try { return JSON.parse(localStorage.getItem(pendingBudgetKey(cid)) || "null"); } catch { return null; }
}
function savePendingBudget(cid: string, p: { amount: number; effectiveYear: number } | null) {
  if (!p) localStorage.removeItem(pendingBudgetKey(cid));
  else localStorage.setItem(pendingBudgetKey(cid), JSON.stringify(p));
}

export const SpaceAgencyDialog = ({ campaign, onClose }: any) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [chat, setChat] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const currentYear = useMemo(() => yearOf(campaign.start_year || 2026, campaign.current_week), [campaign.start_year, campaign.current_week]);
  const defaultBudget = useMemo(() => defaultSpaceBudgetBillions(currentYear), [currentYear]);

  const [projects, setProjects] = useState<Project[]>(() => loadProjects(campaign.id));
  const [admin, setAdmin] = useState<AdminPick>(() => loadAdmin(campaign.id));
  const [budget, setBudget] = useState<number>(() => loadBudget(campaign.id, defaultBudget));
  const [pendingBudget, setPendingBudget] = useState<{ amount: number; effectiveYear: number } | null>(() => loadPendingBudget(campaign.id));
  const [budgetDraft, setBudgetDraft] = useState<string>(String(budget));
  const [showAdminPicker, setShowAdminPicker] = useState(false);
  const [setupDone, setSetupDone] = useState<boolean>(() => !!localStorage.getItem(SPACE_BUDGET_SETUP_KEY(campaign.id)));
  const [setupBudget, setSetupBudget] = useState<number>(defaultBudget || 5);
  const setupImpact = useMemo(() => spaceBudgetImpact(setupBudget, currentYear), [setupBudget, currentYear]);

  const confirmInitialBudget = async () => {
    setBudget(setupBudget);
    saveBudget(campaign.id, setupBudget);
    setBudgetDraft(String(setupBudget));
    localStorage.setItem(SPACE_BUDGET_SETUP_KEY(campaign.id), "1");
    setSetupDone(true);

    if (setupImpact.approvalDelta !== 0 || setupImpact.debtDelta !== 0 || setupImpact.headline) {
      try {
        const newApproval = Math.max(0, Math.min(100, Number(campaign.approval) + setupImpact.approvalDelta));
        const newDebt = Number(campaign.stats?.national_debt_trillion || 34.5) + setupImpact.debtDelta / 1000;
        const updates: any = { approval: newApproval };
        if (setupImpact.debtDelta) updates.stats = { ...(campaign.stats || {}), national_debt_trillion: Number(newDebt.toFixed(2)) };
        await supabase.from("campaigns").update(updates).eq("id", campaign.id);
        if (setupImpact.headline) {
          await supabase.from("decisions").insert({
            campaign_id: campaign.id, week: campaign.current_week, kind: "policy",
            title: setupImpact.headline,
            body: `Initial space program budget set at $${setupBudget}B for FY${currentYear}. ${setupImpact.flavor}`,
            category: "Space",
          } as any);
        }
        toast.success(`Budget locked at $${setupBudget}B${setupImpact.approvalDelta ? ` · approval ${setupImpact.approvalDelta > 0 ? "+" : ""}${setupImpact.approvalDelta}` : ""}${setupImpact.debtDelta ? ` · debt +$${setupImpact.debtDelta}B/yr` : ""}`);
      } catch (e: any) { console.error(e); }
    } else {
      toast.success(`Budget locked at $${setupBudget}B — realistic, no political fallout.`);
    }
  };

  // Auto-advance project progress + apply pending budget on Jan 1 of effective year.
  useEffect(() => {
    setProjects(prev => {
      const updated = prev.map(p => {
        if (p.status !== "active") return p;
        const elapsed = Math.max(0, campaign.current_week - p.started_week);
        const done = Math.min(p.total_weeks, elapsed);
        return done >= p.total_weeks ? { ...p, weeks_done: p.total_weeks, status: "complete" as const } : { ...p, weeks_done: done };
      });
      saveProjects(campaign.id, updated);
      return updated;
    });
    if (pendingBudget && currentYear >= pendingBudget.effectiveYear) {
      setBudget(pendingBudget.amount);
      saveBudget(campaign.id, pendingBudget.amount);
      setBudgetDraft(String(pendingBudget.amount));
      savePendingBudget(campaign.id, null);
      setPendingBudget(null);
      toast.success(`Space budget for ${currentYear} set to $${pendingBudget.amount}B`);
    }
  }, [campaign.current_week, campaign.id, currentYear, pendingBudget]);

  useEffect(() => {
    supabase.from("chat_messages").select("*")
      .eq("campaign_id", campaign.id).eq("scope", "space_agency")
      .order("created_at", { ascending: true })
      .then(({ data }: any) => setChat(data || []));
  }, [campaign.id]);

  // Annual program cost commitment vs available budget
  const annualCommitted = useMemo(() => {
    return projects.filter(p => p.status === "active")
      .reduce((sum, p) => sum + (p.budget_billions / Math.max(1, p.total_weeks / 52)), 0);
  }, [projects]);

  const setNextYearBudget = () => {
    const amt = Math.max(0, Number(budgetDraft) || 0);
    const next = { amount: amt, effectiveYear: currentYear + 1 };
    savePendingBudget(campaign.id, next);
    setPendingBudget(next);
    toast.success(`$${amt}B queued for FY${currentYear + 1}. Takes effect Jan 1.`);
  };

  const startProject = (tpl: typeof PROJECT_TEMPLATES[number]) => {
    if (!admin) { toast.error("Appoint a NASA Administrator first."); return; }
    const annualCost = tpl.budget / Math.max(1, tpl.weeks / 52);
    if (annualCommitted + annualCost > budget) {
      toast.error(`Insufficient budget. ${tpl.label} needs ~$${annualCost.toFixed(1)}B/yr; you have $${(budget - annualCommitted).toFixed(1)}B free.`);
      return;
    }
    setBusy(tpl.key);
    const newProject: Project = {
      id: crypto.randomUUID(),
      key: tpl.key,
      label: tpl.label,
      desc: tpl.desc,
      started_week: campaign.current_week,
      total_weeks: tpl.weeks,
      weeks_done: 0,
      budget_billions: tpl.budget,
      status: "active",
    };
    const next = [...projects, newProject];
    setProjects(next);
    saveProjects(campaign.id, next);
    supabase.from("decisions").insert({
      campaign_id: campaign.id,
      week: campaign.current_week,
      kind: "policy",
      title: `Space Program: Initiate ${tpl.label}`,
      body: `${tpl.desc} Director: ${admin.name}. Est ${tpl.weeks} weeks, $${tpl.budget}B total (~$${annualCost.toFixed(1)}B/yr).`,
      category: "Space",
    } as any).then(() => {
      toast.success(`${tpl.label} initiated — ${tpl.weeks}wk program begun`);
      setBusy(null);
    });
  };

  const cancelProject = (id: string) => {
    const next = projects.filter(p => p.id !== id);
    setProjects(next); saveProjects(campaign.id, next);
    toast.info("Program cancelled.");
  };

  const appointAdmin = (a: typeof ADMIN_CANDIDATES[number]) => {
    setAdmin(a); saveAdmin(campaign.id, a);
    setShowAdminPicker(false);
    toast.success(`${a.name} confirmed as NASA Administrator.`);
  };

  const send = async () => {
    if (!input.trim()) return;
    const text = input; setInput(""); setChatBusy(true);
    setChat(m => [...m, { role: "user", content: text, id: crypto.randomUUID() }]);
    try {
      const ctx = `[SPACE AGENCY] Admin: ${admin?.name || "(vacant)"}. Active programs: ${projects.filter(p=>p.status==="active").map(p=>`${p.label} ${p.weeks_done}/${p.total_weeks}wk`).join("; ") || "none"}. Question: ${text}`;
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "situation_room_chat", campaign_id: campaign.id, message: ctx },
      });
      if (error) throw error;
      const replies = Array.isArray(data?.replies) ? data.replies : [{ name: admin?.name || "NASA Director", role: "Administrator", content: data?.reply || "Acknowledged, Mr. President." }];
      setChat(m => [...m, ...replies.map((r: any) => ({ role: "assistant", content: r.content, sender_name: r.name, id: crypto.randomUUID() }))]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setChatBusy(false); }
  };

  const activeProjects = projects.filter(p => p.status === "active");
  const completedProjects = projects.filter(p => p.status === "complete");

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-5xl h-[92vh] flex flex-col p-0 bg-[hsl(260_50%_8%)] text-zinc-100 border-[hsl(270_60%_30%)] font-mono">
        <div className="bg-gradient-to-r from-[hsl(270_60%_18%)] via-[hsl(250_70%_22%)] to-[hsl(220_70%_22%)] border-b-2 border-[hsl(270_80%_55%)]/60 px-5 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Rocket className="w-7 h-7 text-[hsl(280_90%_75%)]" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-[hsl(290_100%_70%)] rounded-full animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <div className="text-[10px] uppercase tracking-[0.3em] text-[hsl(270_50%_70%)]">// classified · level 5</div>
                <UltimateTag />
              </div>
              <h2 className="text-lg font-bold tracking-wider bg-gradient-to-r from-[hsl(280_90%_80%)] via-white to-[hsl(220_90%_75%)] bg-clip-text text-transparent">SPACE AGENCY COMMAND</h2>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded ring-1 ring-[hsl(270_60%_45%)] bg-[hsl(260_40%_14%)]">
              <div className="text-[9px] uppercase tracking-widest text-[hsl(270_50%_70%)]">FY{currentYear} Budget</div>
              <div className="text-xs font-bold text-[hsl(280_100%_88%)]">${budget}B <span className="text-[9px] text-zinc-400">· ${(budget - annualCommitted).toFixed(1)}B free</span></div>
            </div>
            <div className="px-3 py-1.5 rounded ring-1 ring-[hsl(270_60%_45%)] bg-[hsl(260_40%_14%)]">
              <div className="text-[9px] uppercase tracking-widest text-[hsl(270_50%_70%)]">Admin</div>
              <div className="text-xs font-bold text-[hsl(280_100%_88%)]">{admin?.name || "— VACANT —"}</div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setShowAdminPicker(true)} className="border-[hsl(270_60%_45%)] bg-transparent text-[hsl(280_100%_88%)] hover:bg-[hsl(270_60%_25%)]">
              <UserCog className="w-3 h-3 mr-1" />{admin ? "Replace" : "Appoint"}
            </Button>
          </div>
        </div>

        {/* Budget control bar */}
        <div className="mx-4 mt-2 p-2 rounded border border-[hsl(270_50%_25%)] bg-[hsl(260_40%_11%)] flex items-center gap-2 flex-wrap text-xs">
          <DollarSign className="w-3 h-3 text-[hsl(280_90%_75%)]" />
          <span className="text-[10px] uppercase tracking-widest text-[hsl(270_50%_70%)]">FY{currentYear + 1} budget request ($B):</span>
          <Input value={budgetDraft} onChange={e => setBudgetDraft(e.target.value)}
            className="w-24 h-7 bg-[hsl(260_40%_14%)] border-[hsl(270_50%_30%)] text-zinc-100" />
          <Button size="sm" onClick={setNextYearBudget} className="h-7 bg-gradient-to-br from-[hsl(270_70%_45%)] to-[hsl(220_80%_45%)] text-white">
            Queue for FY{currentYear + 1}
          </Button>
          {pendingBudget && (
            <span className="text-[10px] text-[hsl(280_90%_75%)]">⏱ ${pendingBudget.amount}B queued · effective {pendingBudget.effectiveYear}</span>
          )}
          <span className="ml-auto text-[10px] text-zinc-500 italic">Budget can only change for next fiscal year.</span>
        </div>

        <Tabs defaultValue="programs" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="mx-4 mt-3 grid grid-cols-3 bg-[hsl(260_40%_14%)] border border-[hsl(270_50%_30%)]">
            <TabsTrigger value="programs" className="data-[state=active]:bg-[hsl(270_60%_30%)] data-[state=active]:text-[hsl(280_100%_85%)] text-xs">
              <Clock className="w-3 h-3 mr-1" /> Active Programs ({activeProjects.length})
            </TabsTrigger>
            <TabsTrigger value="new" className="data-[state=active]:bg-[hsl(270_60%_30%)] data-[state=active]:text-[hsl(280_100%_85%)] text-xs">
              <Plus className="w-3 h-3 mr-1" /> Initiate
            </TabsTrigger>
            <TabsTrigger value="brief" className="data-[state=active]:bg-[hsl(270_60%_30%)] data-[state=active]:text-[hsl(280_100%_85%)] text-xs">
              <Radio className="w-3 h-3 mr-1" /> Admin Brief
            </TabsTrigger>
          </TabsList>

          <TabsContent value="programs" className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="text-[10px] uppercase tracking-widest text-[hsl(270_50%_70%)] border-b border-[hsl(270_50%_25%)] pb-1">
              // programs advance each week · derived from campaign timeline
            </div>
            {activeProjects.length === 0 && completedProjects.length === 0 && (
              <p className="text-xs text-[hsl(270_40%_60%)] italic text-center mt-6">No active programs. Initiate one to begin.</p>
            )}
            {activeProjects.map(p => {
              const pct = Math.round((p.weeks_done / p.total_weeks) * 100);
              const weeksLeft = p.total_weeks - p.weeks_done;
              return (
                <div key={p.id} className="p-3 rounded border-2 border-[hsl(270_50%_30%)] bg-gradient-to-br from-[hsl(260_50%_14%)] to-[hsl(230_55%_16%)]">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="font-bold text-sm text-[hsl(280_100%_88%)]">{p.label}</div>
                      <div className="text-[10px] text-zinc-400">${p.budget_billions}B · {weeksLeft}wk remaining · started wk {p.started_week}</div>
                    </div>
                    <button onClick={() => cancelProject(p.id)} className="text-zinc-500 hover:text-red-400"><X className="w-4 h-4" /></button>
                  </div>
                  <div className="h-2 rounded-full bg-[hsl(260_40%_10%)] overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-[hsl(270_80%_55%)] to-[hsl(220_80%_55%)] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-[10px] mt-1 text-[hsl(270_50%_75%)]">{pct}% complete</div>
                </div>
              );
            })}
            {completedProjects.length > 0 && (
              <>
                <div className="text-[10px] uppercase tracking-widest text-[hsl(150_50%_60%)] border-b border-[hsl(150_30%_25%)] pb-1 mt-4">// completed</div>
                {completedProjects.map(p => (
                  <div key={p.id} className="p-2 rounded border border-[hsl(150_40%_30%)] bg-[hsl(150_30%_12%)] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[hsl(150_70%_55%)]" />
                      <div>
                        <div className="text-xs font-bold text-[hsl(150_70%_75%)]">{p.label}</div>
                        <div className="text-[10px] text-zinc-500">${p.budget_billions}B · {p.total_weeks}wk</div>
                      </div>
                    </div>
                    <button onClick={() => cancelProject(p.id)} className="text-zinc-600 hover:text-red-400"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </>
            )}
          </TabsContent>

          <TabsContent value="new" className="flex-1 overflow-y-auto p-4 space-y-3">
            {!admin && (
              <div className="p-3 rounded border-2 border-[hsl(0_70%_50%)] bg-[hsl(0_60%_15%)] text-[hsl(0_90%_85%)] text-xs">
                ⚠ NASA Administrator vacant. Appoint one before initiating programs.
              </div>
            )}
            <div className="text-[10px] uppercase tracking-widest text-[hsl(270_50%_70%)] border-b border-[hsl(270_50%_25%)] pb-1">
              // available programs · long-duration commitments
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {PROJECT_TEMPLATES.map(tpl => (
                <button
                  key={tpl.key}
                  disabled={busy === tpl.key || !admin}
                  onClick={() => startProject(tpl)}
                  className="text-left p-4 rounded bg-gradient-to-br from-[hsl(260_50%_16%)] to-[hsl(230_55%_18%)] border-2 border-[hsl(270_50%_30%)] hover:border-[hsl(280_90%_65%)] hover:shadow-[0_0_24px_-4px_hsl(270_80%_50%/0.6)] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <tpl.icon className="w-6 h-6 text-[hsl(280_90%_75%)] mb-2" />
                  <div className="font-bold text-sm text-[hsl(280_100%_88%)]">{tpl.label}</div>
                  <div className="text-xs text-zinc-400 mt-1">{tpl.desc}</div>
                  <div className="text-[10px] mt-2 text-[hsl(270_60%_70%)]">⏱ {tpl.weeks}wk · 💵 ${tpl.budget}B</div>
                  {busy === tpl.key && <div className="text-[10px] mt-1 text-[hsl(280_100%_75%)]"><Loader2 className="w-3 h-3 inline animate-spin mr-1" />Initiating…</div>}
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="brief" className="flex-1 overflow-hidden flex flex-col p-0">
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
              {chat.length === 0 && <p className="text-xs text-[hsl(270_40%_60%)] italic text-center mt-6">Open a secure channel to {admin?.name || "the NASA Administrator"}…</p>}
              {chat.map(m => (
                <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] px-3 py-2 text-[13px] rounded-2xl ${m.role === "user" ? "bg-[hsl(270_60%_40%)] text-white" : "bg-[hsl(230_40%_18%)] text-zinc-200 border border-[hsl(270_40%_30%)]"}`}>
                    {m.sender_name && <div className="text-[10px] uppercase tracking-wider text-[hsl(280_80%_75%)] mb-0.5">{m.sender_name}</div>}
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3 border-t border-[hsl(270_50%_25%)] flex gap-2 bg-[hsl(260_50%_10%)]">
              <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                placeholder="Brief the Administrator…" disabled={chatBusy}
                className="rounded-full bg-[hsl(260_40%_14%)] border-[hsl(270_50%_30%)] text-zinc-100 placeholder:text-[hsl(270_30%_55%)]" />
              <Button onClick={send} disabled={chatBusy || !input.trim()} size="icon" className="rounded-full shrink-0 bg-gradient-to-br from-[hsl(270_70%_55%)] to-[hsl(220_80%_55%)]">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {showAdminPicker && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50 p-6">
            <div className="bg-[hsl(260_50%_10%)] border-2 border-[hsl(270_60%_40%)] rounded-lg max-w-xl w-full p-5 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-[hsl(280_100%_88%)] tracking-wider">APPOINT NASA ADMINISTRATOR</h3>
                <button onClick={() => setShowAdminPicker(false)} className="text-zinc-400 hover:text-white"><X className="w-4 h-4" /></button>
              </div>
              <div className="space-y-2">
                {ADMIN_CANDIDATES.map(c => (
                  <button key={c.name} onClick={() => appointAdmin(c)} className="w-full text-left p-3 rounded border border-[hsl(270_40%_30%)] hover:border-[hsl(280_90%_65%)] hover:bg-[hsl(270_40%_18%)] transition-all">
                    <div className="font-bold text-sm text-[hsl(280_100%_88%)]">{c.name}</div>
                    <div className="text-xs text-zinc-400 mt-1">{c.bio}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {!setupDone && (
          <div className="absolute inset-0 bg-black/85 z-50 flex items-center justify-center p-6 backdrop-blur-sm">
            <div className="bg-gradient-to-br from-[hsl(260_50%_12%)] to-[hsl(230_55%_14%)] border-2 border-[hsl(280_90%_55%)] rounded-lg max-w-lg w-full p-6 shadow-[0_0_40px_-4px_hsl(270_80%_50%/0.7)]">
              <div className="flex items-center gap-2 mb-2">
                <Rocket className="w-5 h-5 text-[hsl(280_90%_75%)]" />
                <h3 className="text-base font-bold text-[hsl(280_100%_88%)] tracking-wider uppercase">Set Annual Space Budget</h3>
              </div>
              <p className="text-xs text-zinc-400 mb-5">First fiscal year. Choose wisely — Congress, the markets, and the public are watching. Realistic for {currentYear}: <span className="text-[hsl(280_90%_75%)] font-bold">~${defaultBudget}B</span>.</p>
              <div className="text-center mb-2">
                <div className="text-4xl font-black text-[hsl(280_100%_88%)]">${setupBudget}B</div>
                <div className="text-[10px] uppercase tracking-widest text-zinc-500 mt-1">FY{currentYear} annual outlay</div>
              </div>
              <Slider value={[setupBudget]} onValueChange={(v) => setSetupBudget(v[0])} min={1} max={300} step={1} className="my-4" />
              <div className="flex justify-between text-[10px] text-zinc-500 mb-4"><span>$1B</span><span>$150B</span><span>$300B</span></div>
              <div className={`p-3 rounded border text-xs mb-4 ${
                setupImpact.band === "realistic" ? "border-[hsl(150_50%_40%)] bg-[hsl(150_30%_12%)] text-[hsl(150_70%_80%)]" :
                setupImpact.band === "boondoggle" ? "border-[hsl(0_70%_50%)] bg-[hsl(0_60%_12%)] text-[hsl(0_90%_85%)]" :
                "border-[hsl(40_70%_50%)] bg-[hsl(40_60%_12%)] text-[hsl(40_90%_85%)]"
              }`}>
                <div className="flex items-center gap-1.5 font-bold mb-1 uppercase tracking-wider text-[10px]">
                  {setupImpact.band === "realistic" ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                  {setupImpact.band}
                </div>
                <p>{setupImpact.flavor}</p>
                {(setupImpact.approvalDelta !== 0 || setupImpact.debtDelta !== 0) && (
                  <div className="mt-2 flex gap-3 text-[10px]">
                    {setupImpact.approvalDelta !== 0 && <span>Approval {setupImpact.approvalDelta > 0 ? "+" : ""}{setupImpact.approvalDelta}</span>}
                    {setupImpact.debtDelta !== 0 && <span>Debt +${setupImpact.debtDelta}B/yr</span>}
                  </div>
                )}
              </div>
              <Button onClick={confirmInitialBudget} className="w-full bg-gradient-to-br from-[hsl(270_70%_45%)] to-[hsl(220_80%_45%)] text-white font-bold">
                Confirm budget · ${setupBudget}B
              </Button>
              <p className="text-[10px] text-center text-zinc-500 mt-2 italic">You can request next-year changes later. This sets the current FY.</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
