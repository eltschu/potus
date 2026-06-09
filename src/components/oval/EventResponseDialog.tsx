import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Loader2, FileSignature } from "lucide-react";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import { toast } from "sonner";

const SEV_LABEL: Record<string, string> = {
  minor: "Minor", moderate: "Moderate", major: "Major", high: "High", critical: "Critical", crisis: "Crisis",
};
const SEV_COLOR: Record<string, string> = {
  critical: "bg-destructive text-destructive-foreground",
  crisis: "bg-destructive text-destructive-foreground",
  high: "bg-destructive/80 text-destructive-foreground",
  major: "bg-accent text-accent-foreground",
  moderate: "bg-accent/70 text-accent-foreground",
  minor: "bg-muted text-muted-foreground",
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
      <DialogContent className="max-w-2xl p-0 bg-[hsl(38,32%,96%)] border-2 border-[hsl(220,35%,18%)] overflow-hidden">
        <div className="relative p-7 sm:p-9" style={{
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 27px, hsl(220 35% 12% / 0.08) 27px, hsl(220 35% 12% / 0.08) 28px)",
        }}>
          <div className="absolute top-3 left-3 right-3 bottom-3 border border-[hsl(220,55%,18%)]/30 pointer-events-none" />
          <div className="absolute top-4 left-4 right-4 bottom-4 border border-[hsl(220,55%,18%)]/15 pointer-events-none" />

          <div className="relative space-y-5">
            <div className="text-center space-y-1 border-b-2 border-[hsl(220,35%,18%)]/15 pb-3">
              <div className="flex justify-center mb-1"><PresidentialSeal className="w-12 h-12" /></div>
              <div className="text-[10px] uppercase tracking-[0.4em] text-[hsl(220,35%,12%)]/70 font-semibold">
                {campaign.country === "UK" ? "Cabinet Office · COBR Brief" : "Situation Room · Crisis Brief"}
              </div>
              <div className="h-[1px] w-full bg-[hsl(220,35%,18%)]/10 mt-1" />
            </div>

            <div className="bg-[hsl(220,55%,18%)] text-[hsl(38,32%,96%)] text-center py-1.5 -mx-4 sm:-mx-6 flex items-center justify-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="text-[11px] font-bold uppercase tracking-[0.35em]">Active Situation · {SEV_LABEL[event.severity] || event.severity}</span>
            </div>

            <div>
              <h2 className="serif text-2xl text-[hsl(220,35%,12%)]">{event.title}</h2>
              <p className="text-sm text-[hsl(220,35%,12%)]/70 italic border-l-2 border-[hsl(42,75%,48%)] pl-3 mt-2 leading-relaxed">{event.description}</p>
            </div>

            {existing ? (
              <div className="space-y-2 bg-white/40 border border-[hsl(220,35%,12%)]/15 rounded p-3">
                <div className="text-[10px] uppercase tracking-wider text-[hsl(220,35%,12%)]/60 font-semibold">Already drafted · Week {existing.week}</div>
                <div className="text-sm serif leading-relaxed text-[hsl(220,35%,12%)]">{existing.response_text}</div>
                {existing.outcome && (
                  <div className="space-y-1 pt-1">
                    <Badge className={
                      existing.outcome === "positive" ? "bg-success text-success-foreground" :
                      existing.outcome === "escalated" ? "bg-destructive text-destructive-foreground" :
                      "bg-muted text-muted-foreground"
                    }>{existing.outcome}</Badge>
                    {existing.outcome_detail && <p className="text-xs italic text-[hsl(220,35%,12%)]/60">{existing.outcome_detail}</p>}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.25em] text-[hsl(220,35%,12%)]/70 font-semibold mb-1">Draft your response</div>
                  <Textarea rows={6} placeholder="Order federal response, address the public, demand action…" value={text} onChange={e => setText(e.target.value)}
                    className="bg-white/50 border border-[hsl(220,35%,12%)]/15 serif text-base leading-7 focus-visible:ring-1 focus-visible:ring-[hsl(220,55%,18%)]/40" />
                  <p className="text-[11px] text-[hsl(220,35%,12%)]/60 mt-1.5 italic">
                    Resolves when you advance the week — may yield a <span className="text-success font-semibold not-italic">positive</span> result,
                    <span> no impact</span>, or <span className="text-destructive font-semibold not-italic">escalate</span> the crisis.
                  </p>
                </div>
                <div className="flex justify-between items-end gap-3 pt-3 border-t-2 border-[hsl(220,35%,18%)]/10">
                  <div className="text-xs text-[hsl(220,35%,12%)]/60 space-y-0.5">
                    <div className="font-semibold text-[hsl(220,35%,12%)]/80">{campaign.president_name}</div>
                    <div>{campaign.country === "UK" ? "Prime Minister" : "President of the United States"}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={onClose} className="text-[hsl(220,35%,12%)]/70 hover:text-[hsl(220,35%,12%)]">Discard</Button>
                    <Button onClick={submit} disabled={busy || !text.trim()}
                      className="bg-[hsl(220,55%,18%)] text-[hsl(38,32%,96%)] hover:bg-[hsl(220,55%,14%)] shadow-lg px-6">
                      {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileSignature className="w-4 h-4 mr-2" />}
                      File Response
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
