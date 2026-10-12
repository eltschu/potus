import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { CloudLightning, Check, CheckCircle2, XCircle, Circle } from "lucide-react";
import { RESPONSES, KIND_LABEL, SEVERITY_LABEL, agencyName, applyResponse, initialDisasters, projectedDeaths, responseIssue, type DisasterState, type ResponseKey } from "@/lib/disasters";
import { yearOf } from "@/lib/eras";
import { turnLabel } from "@/lib/turns";

export const DisasterDialog = ({ campaign, onClose, onChange }: { campaign: any; onClose: () => void; onChange?: () => void }) => {
  const [state, setState] = useState<DisasterState>(() => campaign.mods?.disasters || initialDisasters());
  const [busy, setBusy] = useState(false);
  const week = campaign.current_week || 1;
  const year = yearOf(campaign.start_year || 2026, week);
  const country = campaign.country === "UK" ? "UK" : "US";

  // Re-read the saved campaign before writing so other mods' changes are never overwritten.
  const respond = async (id: string, key: ResponseKey) => {
    if (busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.from("campaigns").select("mods,approval,stats,current_week").eq("id", campaign.id).single();
      if (error) throw error;
      if (data.current_week !== week) throw new Error("The turn changed. Reopen this screen.");
      const mods = (data.mods ?? {}) as Record<string, any>;
      const stats = (data.stats ?? {}) as Record<string, any>;
      const res = applyResponse(mods.disasters || state, id, key, week, { senateSupport: Number(stats.senate_support ?? 50), year });
      if ("error" in res) throw new Error(res.error);
      const debt = Number(stats.national_debt_trillion ?? 0) + res.debtDeltaB / 1000;
      const { error: saveErr } = await supabase.from("campaigns").update({
        mods: { ...mods, disasters: res.state } as any,
        approval: Math.max(0, Math.min(100, Number(data.approval) + res.approvalDelta)),
        stats: { ...stats, national_debt_trillion: Math.round(debt * 1000) / 1000 } as any,
      }).eq("id", campaign.id);
      if (saveErr) throw saveErr;
      await supabase.from("decisions").insert({ campaign_id: campaign.id, week, kind: "policy", title: RESPONSES.find(r => r.key === key)!.label, details: res.message } as any);
      setState(res.state); toast.success(res.message); onChange?.();
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Order could not be saved."); }
    finally { setBusy(false); }
  };

  return (
    <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="serif flex items-center gap-2"><CloudLightning className="w-5 h-5 text-accent" /> Disaster Response</DialogTitle>
          <DialogDescription>{turnLabel(campaign)} · coordinated with {agencyName(year, country)}. Orders count when the {campaign.mods?.time_scale === "month" ? "month" : "week"} advances.</DialogDescription>
        </DialogHeader>
        {state.active.length === 0 && <p className="text-sm text-muted-foreground py-4">No disaster is active. Storms, quakes and fires strike at their natural times of year; you will be alerted when one hits.</p>}
        {state.active.map(d => (
          <article key={d.id} className="border border-border rounded-md p-4 space-y-3">
            <div className="flex justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-semibold">{KIND_LABEL[d.kind]} · {d.place}</h3>
                <p className="text-xs text-muted-foreground">{SEVERITY_LABEL[d.severity]} · began week {d.started} · ends about week {d.started + d.duration}</p>
              </div>
              <div className="text-right text-xs text-muted-foreground">Projected deaths<div className="text-base font-semibold text-foreground">~{projectedDeaths(d)}</div></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {RESPONSES.filter(r => d.severity >= r.minSeverity).map(r => {
                const done = d.responses.includes(r.key); const issue = responseIssue(d, r.key);
                return (
                  <div key={r.key} className="border border-border rounded p-2.5 flex flex-col gap-1.5">
                    <div className="text-sm font-medium flex items-center gap-1.5">{done && <Check className="w-4 h-4 text-success" />}{r.label}</div>
                    <p className="text-xs text-muted-foreground flex-1">{done && r.key === "supplemental" ? (d.supplemental === "granted" ? "Congress approved the funds." : "Congress stalled.") : r.desc}</p>
                    {!done && <Button size="sm" variant="outline" disabled={busy || !!issue} onClick={() => respond(d.id, r.key)} title={issue}>Order</Button>}
                  </div>
                );
              })}
              {d.severity < 2 && <p className="text-xs text-muted-foreground sm:col-span-2">Local authorities are handling this. No federal action needed.</p>}
            </div>
          </article>
        ))}
        <section>
          <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Record</h3>
          {state.log.length ? (
            <ul className="space-y-1 text-sm">
              {state.log.slice(0, 12).map((l, i) => (
                <li key={i} className="flex gap-2">
                  {l.tone === "good" ? <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" /> : l.tone === "bad" ? <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" /> : <Circle className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />}
                  <span><span className="text-muted-foreground text-xs">Wk {l.week}</span> {l.text}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground italic">Nothing recorded yet.</p>}
        </section>
      </DialogContent>
    </Dialog>
  );
};
