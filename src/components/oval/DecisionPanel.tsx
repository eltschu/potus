import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import { toast } from "sonner";

export const DecisionPanel = ({ campaign, kind, onClose, onSaved }: any) => {
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  const isPolicy = kind === "policy";

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("decisions").insert({
      campaign_id: campaign.id, week: campaign.current_week, kind, title, details, payload: {},
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(isPolicy ? "Order signed and queued" : "Statement queued");
    onSaved();
  };

  if (!isPolicy) {
    // Statement: keep simple modal
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent>
          <h2 className="serif text-2xl mb-2">Public Statement</h2>
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label>Statement headline</Label>
              <Input required value={title} onChange={e => setTitle(e.target.value)} placeholder="Address on the economy" />
            </div>
            <div>
              <Label>What you're saying</Label>
              <Textarea rows={6} required value={details} onChange={e => setDetails(e.target.value)}
                placeholder="Be specific. The AI will react based on what you actually say." />
            </div>
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={busy} className="bg-gradient-presidential text-primary-foreground">
                {busy ? "Saving…" : "Queue for this week"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  // EXECUTIVE ORDER look
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl p-0 bg-[hsl(38,38%,94%)] border-2 border-[hsl(38,18%,75%)] overflow-hidden">
        {/* Document */}
        <div className="relative p-8 sm:p-10" style={{
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 27px, hsl(38 18% 80% / 0.25) 27px, hsl(38 18% 80% / 0.25) 28px)",
        }}>
          {/* Gold trim corners */}
          <div className="absolute top-3 left-3 right-3 bottom-3 border border-[hsl(42,75%,48%)]/40 pointer-events-none" />
          <div className="absolute top-5 left-5 right-5 bottom-5 border border-[hsl(42,75%,48%)]/20 pointer-events-none" />

          <form onSubmit={save} className="relative space-y-6">
            <div className="text-center space-y-2">
              <div className="flex justify-center mb-2">
                <PresidentialSeal className="w-16 h-16" />
              </div>
              <div className="text-[10px] uppercase tracking-[0.5em] text-[hsl(220,35%,12%)]/70">The White House · Washington</div>
              <h1 className="serif text-3xl sm:text-4xl font-black text-[hsl(220,55%,18%)] tracking-wide">
                EXECUTIVE ORDER
              </h1>
              <div className="text-xs text-[hsl(220,35%,12%)]/60 italic">
                By the President of the United States of America
              </div>
              <div className="h-[2px] w-32 mx-auto bg-[hsl(42,75%,48%)]" />
            </div>

            <div className="space-y-4">
              <div>
                <Label className="serif text-sm uppercase tracking-widest text-[hsl(220,35%,12%)]/70">Title of Order</Label>
                <Input required value={title} onChange={e => setTitle(e.target.value)}
                  placeholder="Strengthening the Resilience of the National Grid"
                  className="bg-transparent border-0 border-b-2 border-[hsl(220,35%,12%)]/40 rounded-none px-0 serif text-xl focus-visible:ring-0 focus-visible:border-[hsl(42,75%,48%)]" />
              </div>

              <div>
                <Label className="serif text-sm uppercase tracking-widest text-[hsl(220,35%,12%)]/70">Provisions</Label>
                <p className="text-[11px] italic text-[hsl(220,35%,12%)]/60 mb-1">
                  By the authority vested in me as President by the Constitution and the laws of the United States, it is hereby ordered:
                </p>
                <Textarea required value={details} onChange={e => setDetails(e.target.value)} rows={9}
                  placeholder="Section 1. Purpose. ...
Section 2. Policy. ...
Section 3. Implementation. ..."
                  className="bg-white/40 border border-[hsl(220,35%,12%)]/20 serif text-base leading-7 focus-visible:ring-1 focus-visible:ring-[hsl(42,75%,48%)]" />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pt-6 border-t border-[hsl(220,35%,12%)]/20">
              <div className="text-xs text-[hsl(220,35%,12%)]/60">
                <div>{campaign.president_name}</div>
                <div>THE WHITE HOUSE,</div>
                <div>Week {campaign.current_week}, Term {campaign.term_number}.</div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={onClose}>Discard</Button>
                <Button type="submit" disabled={busy}
                  className="bg-gradient-to-b from-[hsl(220,55%,18%)] to-[hsl(220,55%,12%)] text-[hsl(38,32%,96%)] hover:from-[hsl(220,55%,22%)] shadow-lg px-6"
                  style={{ fontFamily: "'Pinyon Script','Brush Script MT','Lucida Handwriting',cursive", fontSize: "1.6rem", lineHeight: "1.4", letterSpacing: "0.01em" }}>
                  {busy ? "Signing…" : "Sign order"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};
