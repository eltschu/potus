import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, FileCheck, Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { validWorkAllocation, type CabinetWork } from "@/lib/cabinet-work";
import type { DeptConfig } from "@/lib/departments";

export function CabinetWorkDialog({ campaign, dept, work, onClose, onChange }: { campaign: any; dept: DeptConfig; work: CabinetWork; onClose: () => void; onChange: () => void }) {
  const [allocation, setAllocation] = useState([34, 33, 33]);
  const [memo, setMemo] = useState("");
  const [target, setTarget] = useState("");
  const [actors, setActors] = useState<any[]>([]);
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [record, setRecord] = useState<any>(null);
  const [error, setError] = useState("");
  const needsTarget = dept.key === "SECSTATE" && work.id === "strategy";
  useEffect(() => {
    let live = true;
    Promise.all([
      supabase.from("world_actors").select("id,name,country,relation").eq("campaign_id", campaign.id).eq("kind", "country").order("relation").limit(60),
      supabase.from("conflicts").select("enemy,theater,status").eq("campaign_id", campaign.id).in("status", ["active", "escalated"]),
      supabase.from("dept_actions").select("*").eq("campaign_id", campaign.id).eq("week", campaign.current_week).eq("action_type", `cabinet_work:${work.id}`).maybeSingle(),
    ]).then(([a, c, r]) => {
      if (!live) return;
      if (a.error || c.error || r.error) setError("The briefing could not be loaded. Close and reopen to retry.");
      setActors(a.data || []); setConflicts(c.data || []); setRecord(r.data); setLoading(false);
    }).catch(() => { if (live) { setError("The briefing could not be loaded. Close and reopen to retry."); setLoading(false); } });
    return () => { live = false; };
  }, [campaign.id, campaign.current_week, work.id]);
  const submit = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const { data, error: err } = await supabase.rpc("submit_cabinet_work", { _campaign_id: campaign.id, _week: campaign.current_week, _work_id: work.id, _allocation: allocation, _memo: memo.trim(), _target_id: target || undefined });
      if (err) throw err;
      setRecord(data); onChange(); toast.success(work.id === "strategy" ? "Recommendation submitted for presidential review." : "Departmental directive filed.");
    } catch (e: any) { setError(e.message || "Could not file the directive. Your draft is preserved."); }
    finally { setBusy(false); }
  };
  const total = allocation.reduce((a, b) => a + b, 0);
  const year = (campaign.start_year || 2026) + Math.floor(((campaign.current_week || 1) - 1) / 52);
  return <Dialog open onOpenChange={() => { if (!busy) onClose(); }}>
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle className="serif text-xl sm:text-2xl leading-tight">{work.name}</DialogTitle>
        <DialogDescription>{dept.abbr} · Week {campaign.current_week} · {year}</DialogDescription>
      </DialogHeader>
      {loading ? <Loader2 className="mx-auto my-8 animate-spin" /> : record ? <div className="space-y-4">
        <Badge variant="outline"><FileCheck className="w-4 h-4 mr-2" />{record.payload?.status === "pending" ? "Awaiting presidential review" : record.payload?.status === "approved" ? "Endorsed for further planning" : record.payload?.status === "declined" ? "Not endorsed" : "Directive filed"}</Badge>
        <p className="text-sm">{record.outcome}</p>
        <dl className="space-y-2 text-sm">{(record.payload?.workstreams || work.streams).map((s: string, i: number) => <div key={s} className="flex justify-between gap-4 border-b pb-2"><dt>{s}</dt><dd className="font-mono shrink-0">{record.payload?.allocation?.[i]}%</dd></div>)}</dl>
        {record.payload?.target && <p className="text-sm">Counterpart: {record.payload.target}</p>}
        <p className="whitespace-pre-wrap text-sm border-l-2 border-accent pl-3">{record.details}</p>
        {record.payload?.presidential_response && <p className="text-sm text-muted-foreground">President: {record.payload.presidential_response}</p>}
        <Button onClick={onClose} className="w-full">Close briefing</Button>
      </div> : <div className="space-y-5">
        <Badge variant="outline">{work.id === "strategy" && <Crown className="w-3 h-3 mr-1" />}{work.authority}</Badge>
        <p className="text-sm">{work.brief}</p>
        <section className="space-y-2 border-y py-3 text-sm">
          <h3 className="font-semibold">Current brief</h3>
          <p>{campaign.weekly_agenda?.directive || "No presidential directive on file. Keep recommendations within the department's legal remit."}</p>
          {conflicts.length > 0 && <p className="text-muted-foreground">Active conflicts: {conflicts.map(c => `${c.enemy}${c.theater ? ` — ${c.theater}` : ""}`).join("; ")}</p>}
          {dept.key === "SECTREAS" && <p className="text-muted-foreground">Growth: {campaign.stats?.gdp_growth ?? "Not reported"}% · Inflation: {campaign.stats?.inflation ?? "Not reported"}% · Debt: {campaign.stats?.national_debt_trillion ?? "Not reported"}T</p>}
          <ul className="list-disc pl-5 text-muted-foreground space-y-1">{work.constraints.map(s => <li key={s}>{s}</li>)}</ul>
        </section>
        {needsTarget && <div className="space-y-2"><label className="text-sm font-semibold" htmlFor="counterpart">Counterpart</label><Select value={target} onValueChange={setTarget}><SelectTrigger id="counterpart"><SelectValue placeholder="Select counterpart" /></SelectTrigger><SelectContent>{actors.map(a => <SelectItem value={a.id} key={a.id}>{a.country || a.name} · Relation {a.relation}</SelectItem>)}</SelectContent></Select>{actors.length === 0 && <p className="text-xs text-destructive">No counterpart is available in this career yet.</p>}</div>}
        <div className="space-y-4"><h3 className="text-sm font-semibold">Available staff effort <span className={total !== 100 ? "text-destructive" : "text-muted-foreground"}>{total}/100%</span></h3>
          {work.streams.map((s, i) => <div key={s} className="space-y-2"><div className="flex justify-between gap-2 text-sm"><label htmlFor={`effort-${i}`}>{s}</label><span className="font-mono">{allocation[i]}%</span></div><Slider id={`effort-${i}`} aria-label={s} value={[allocation[i]]} max={100} step={1} onValueChange={([v]) => setAllocation(a => a.map((x, j) => i === j ? v : x))} /></div>)}
        </div>
        <div className="space-y-2"><label htmlFor="cabinet-memo" className="text-sm font-semibold">Decision memorandum</label><Textarea id="cabinet-memo" rows={6} maxLength={2400} value={memo} onChange={e => setMemo(e.target.value)} placeholder="Objective and recommendation…\nPrincipal risk and affected parties…\nLegal authority, contingency and review date…" /><div className="text-xs text-muted-foreground">{memo.trim().length}/2400</div></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button disabled={busy || loading || Boolean(error && !memo) || !validWorkAllocation(allocation) || memo.trim().length < 40 || (needsTarget && !target)} onClick={submit} className="w-full">{busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileCheck className="w-4 h-4 mr-2" />}{work.id === "strategy" ? "Submit for presidential review" : "Issue departmental directive"}</Button>
      </div>}
    </DialogContent>
  </Dialog>;
}