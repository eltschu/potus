import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Loader2, FileSignature } from "lucide-react";
import { toast } from "sonner";

const SEV_LABEL: Record<string, string> = {
  minor: "Minor", moderate: "Moderate", major: "Major", crisis: "Crisis",
};

export const EventResponseDialog = ({ campaign, event, onClose }: any) => {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [existing, setExisting] = useState<any>(null);

  useEffect(() => {
    supabase.from("event_responses").select("*")
      .eq("campaign_id", campaign.id)
      .eq("event_title", event.title)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data }) => setExisting(data?.[0] || null));
  }, [campaign.id, event.title]);

  const submit = async () => {
    if (!text.trim()) return;
    setBusy(true);
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "event_response", campaign_id: campaign.id, event_title: event.title, response_text: text },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Response drafted. Outcome resolves next week.");
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <AlertTriangle className="w-3.5 h-3.5 text-accent" /> Active situation · {SEV_LABEL[event.severity] || event.severity}
          </div>
          <DialogTitle className="serif text-2xl">{event.title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground border-l-2 border-accent pl-3 italic">{event.description}</p>

        {existing ? (
          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Already drafted (week {existing.week})</div>
            <div className="bg-secondary/40 border border-border rounded p-3 text-sm">{existing.response_text}</div>
            {existing.outcome && (
              <div className="space-y-1">
                <Badge className={
                  existing.outcome === "positive" ? "bg-success text-success-foreground" :
                  existing.outcome === "escalated" ? "bg-destructive text-destructive-foreground" :
                  "bg-muted text-muted-foreground"
                }>{existing.outcome}</Badge>
                {existing.outcome_detail && <p className="text-xs italic text-muted-foreground">{existing.outcome_detail}</p>}
              </div>
            )}
          </div>
        ) : (
          <>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Draft your response</div>
              <Textarea rows={6} placeholder="Order federal response, address the public, demand action…" value={text} onChange={e => setText(e.target.value)} />
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Outcome resolves when you advance the week. May produce a <span className="text-success font-semibold">positive</span> result,
                <span className="text-muted-foreground"> no impact</span>, or <span className="text-destructive font-semibold">escalate</span> the crisis.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button onClick={submit} disabled={busy || !text.trim()} className="bg-gradient-presidential text-primary-foreground">
                {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileSignature className="w-4 h-4 mr-2" />}
                File Response
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
