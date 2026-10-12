import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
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
    // OFFICIAL PRESIDENTIAL STATEMENT look
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-3xl p-0 bg-card text-card-foreground border-2 overflow-y-auto">
          <DialogTitle className="sr-only">Official statement</DialogTitle>
          {/* Document */}
          <div className="relative p-5 sm:p-10">
            {/* Blue trim border */}
            <div className="absolute top-3 left-3 right-3 bottom-3 border border-border pointer-events-none" />
            <div className="absolute top-4 left-4 right-4 bottom-4 border border-border pointer-events-none" />

            <form onSubmit={save} className="relative space-y-6">
              {/* Letterhead */}
              <div className="text-center space-y-2 border-b-2 border-border pb-4">
                <div className="flex justify-center mb-2">
                  <PresidentialSeal className="w-14 h-14" />
                </div>
                <div className="text-[10px] uppercase tracking-[0.4em] text-foreground font-semibold">
                  {campaign.country === "UK" ? "10 Downing Street · London" : "The White House · Washington"}
                </div>
                <div className="text-[10px] uppercase tracking-[0.3em] text-foreground">
                  {campaign.country === "UK" ? "Office of the Prime Minister's Official Spokesperson" : "Office of the Press Secretary"}
                </div>
                <div className="h-[1px] w-full bg-[hsl(220,35%,18%)]/10 mt-2" />
              </div>

              {/* FOR IMMEDIATE RELEASE banner */}
              <div className="bg-[hsl(220,55%,18%)] text-foreground text-center py-1.5 px-4 -mx-4 sm:-mx-6">
                <span className="text-[11px] font-bold uppercase tracking-[0.35em]">For Immediate Release</span>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="statement-subject" className="serif text-sm uppercase tracking-widest text-muted-foreground">Statement Subject</Label>
                  <Input id="statement-subject" required value={title} onChange={e => setTitle(e.target.value)}
                    placeholder="Statement by the President on the Economy"
                    className="bg-transparent border-0 border-b-2 border-border rounded-none px-0 serif text-lg focus-visible:ring-0 focus-visible:border-border" />
                </div>

                <div>
                  <Label htmlFor="statement-text" className="serif text-sm uppercase tracking-widest text-muted-foreground">Statement Text</Label>
                  <p className="text-[11px] italic text-foreground mb-1">
                    The following is a statement from {campaign.president_name}, {campaign.country === "UK" ? "Prime Minister" : "President of the United States"}:
                  </p>
                  <Textarea id="statement-text" required value={details} onChange={e => setDetails(e.target.value)} rows={9}
                    placeholder="My fellow citizens, today I want to address..."
                    className="bg-background border border-border serif text-base leading-7 focus-visible:ring-1 focus-visible:ring-[hsl(220,55%,18%)]/40" />
                </div>
              </div>

              {/* Signature block */}
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pt-4 border-t-2 border-border">
                <div className="text-xs text-foreground space-y-0.5">
                  <div className="font-semibold text-foreground">{campaign.president_name}</div>
                  <div>{campaign.country === "UK" ? "Prime Minister of the United Kingdom" : "President of the United States"}</div>
                  <div>Week {campaign.current_week}, Term {campaign.term_number}</div>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="ghost" onClick={onClose} className="text-foreground hover:text-foreground">Discard</Button>
                  <Button type="submit" disabled={busy}
                    className="px-6">
                    {busy ? "Issuing…" : "Issue Statement"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // EXECUTIVE ORDER look
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl p-0 bg-card text-card-foreground border-2 overflow-y-auto">
        <DialogTitle className="sr-only">Executive order</DialogTitle>
        {/* Document */}
        <div className="relative p-5 sm:p-10">
          {/* Gold trim corners */}
          <div className="absolute top-3 left-3 right-3 bottom-3 border border-border pointer-events-none" />
          <div className="absolute top-5 left-5 right-5 bottom-5 border border-border pointer-events-none" />

          <form onSubmit={save} className="relative space-y-6">
            <div className="text-center space-y-2">
              <div className="flex justify-center mb-2">
                <PresidentialSeal className="w-16 h-16" />
              </div>
              <div className="text-[10px] uppercase tracking-[0.5em] text-foreground">The White House · Washington</div>
              <h1 className="serif text-3xl sm:text-4xl font-black text-foreground tracking-wide">
                EXECUTIVE ORDER
              </h1>
              <div className="text-xs text-foreground italic">
                By the President of the United States of America
              </div>
              <div className="h-[2px] w-32 mx-auto bg-[hsl(42,75%,48%)]" />
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="order-title" className="serif text-sm uppercase tracking-widest text-muted-foreground">Title of Order</Label>
                <Input id="order-title" required value={title} onChange={e => setTitle(e.target.value)}
                  placeholder="Strengthening the Resilience of the National Grid"
                  className="bg-transparent border-0 border-b-2 border-border rounded-none px-0 serif text-xl focus-visible:ring-0 focus-visible:border-border" />
              </div>

              <div>
                <Label htmlFor="order-provisions" className="serif text-sm uppercase tracking-widest text-muted-foreground">Provisions</Label>
                <p className="text-[11px] italic text-foreground mb-1">
                  By the authority vested in me as President by the Constitution and the laws of the United States, it is hereby ordered:
                </p>
                <Textarea id="order-provisions" required value={details} onChange={e => setDetails(e.target.value)} rows={9}
                  placeholder="Section 1. Purpose. ...
Section 2. Policy. ...
Section 3. Implementation. ..."
                  className="bg-background border border-border serif text-base leading-7 focus-visible:ring-1 focus-visible:ring-[hsl(42,75%,48%)]" />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pt-6 border-t border-border">
              <div className="text-xs text-foreground">
                <div>{campaign.president_name}</div>
                <div>THE WHITE HOUSE,</div>
                <div>Week {campaign.current_week}, Term {campaign.term_number}.</div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={onClose}>Discard</Button>
                <Button type="submit" disabled={busy}
                  className="px-6">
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
