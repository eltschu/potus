import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, AlertTriangle, Info, CheckCircle2, ChevronRight, Newspaper } from "lucide-react";
import { buildBriefing, type BriefingSection, type BriefingTarget } from "@/lib/briefing";
import { turnLabel } from "@/lib/turns";

const TONE = {
  alert: { icon: AlertTriangle, cls: "text-destructive" },
  warn: { icon: AlertTriangle, cls: "text-amber-500" },
  info: { icon: Info, cls: "text-muted-foreground" },
  good: { icon: CheckCircle2, cls: "text-success" },
} as const;

export const BriefingDialog = ({ campaign, queuedDecisions, unreadInbox, electionOpen, onClose, onOpen }: {
  campaign: any; queuedDecisions: number; unreadInbox: number; electionOpen: boolean; onClose: () => void; onOpen: (t: BriefingTarget) => void;
}) => {
  const [sections, setSections] = useState<BriefingSection[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const [bills, wars, last] = await Promise.all([
        supabase.from("bills").select("id", { count: "exact", head: true }).eq("campaign_id", campaign.id).eq("status", "pending_signature"),
        supabase.from("conflicts").select("enemy,status,escalation").eq("campaign_id", campaign.id),
        supabase.from("week_results").select("week,summary,headlines,stat_deltas").eq("campaign_id", campaign.id).order("week", { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (!live) return;
      if (bills.error || wars.error || last.error) { setError("Some records could not be loaded. Close and reopen the briefing to retry."); return; }
      setSections(buildBriefing({
        campaign, queuedDecisions, unreadInbox, electionOpen,
        billsAwaitingSignature: bills.count ?? 0,
        conflicts: (wars.data || []) as any,
        lastResult: (last.data as any) || null,
      }));
    })();
    return () => { live = false; };
  }, [campaign.id, campaign.current_week]);

  return (
    <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="serif flex items-center gap-2"><Newspaper className="w-5 h-5 text-accent" /> Daily Briefing</DialogTitle>
          <DialogDescription>{turnLabel(campaign)} · compiled from your records, not predictions.</DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!sections && !error && <div className="py-10 flex items-center justify-center text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin mr-2" /> Preparing the briefing…</div>}
        {sections?.map(sec => (
          <section key={sec.key}>
            <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{sec.title}</h3>
            <ul className="divide-y divide-border border border-border rounded-md">
              {sec.items.map((it, n) => {
                const T = TONE[it.tone]; const Icon = T.icon;
                const body = (<><Icon className={`w-4 h-4 shrink-0 mt-0.5 ${T.cls}`} /><span className="flex-1 text-sm text-left">{it.text}</span>{it.target && <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />}</>);
                return <li key={n}>{it.target
                  ? <button className="w-full flex gap-2 p-3 hover:bg-secondary/60 transition-colors" onClick={() => onOpen(it.target!)}>{body}</button>
                  : <div className="flex gap-2 p-3">{body}</div>}</li>;
              })}
            </ul>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  );
};
