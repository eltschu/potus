import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plane, Building2, X } from "lucide-react";
import { toast } from "sonner";
import { loadAf1, saveAf1, af1UsedThisWeek } from "@/lib/af1";

/** Choose travel or invite for the picked foreign leader. */
export const Af1EngagementDialog = ({ campaign, actor, onClose, onScheduled }: any) => {
  const [busy, setBusy] = useState<string | null>(null);
  if (!actor) return null;
  const used = af1UsedThisWeek(campaign.id, campaign.current_week);
  const hostile = actor.relation < 30 || actor.stance === "hostile";

  const schedule = async (mode: "visit" | "invite") => {
    if (used) { toast.error("Air Force One has already engaged this week."); return; }
    if (mode === "invite" && hostile) {
      const declineChance = actor.relation < 15 ? 0.95 : actor.relation < 25 ? 0.7 : 0.5;
      if (Math.random() < declineChance) {
        toast.error(`${actor.name} declined the invitation. Relations are too strained.`);
        onClose();
        return;
      }
    }
    setBusy(mode);
    const s = loadAf1(campaign.id);
    saveAf1(campaign.id, { ...s, pending: { actor_id: actor.id, mode, requested_week: campaign.current_week } });
    toast.success(mode === "visit"
      ? `AF1 scheduled — wheels up after the next week advance for ${actor.country}.`
      : `Invitation extended — ${actor.name} arrives next week.`);
    onScheduled();
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="serif text-xl flex items-center justify-between">
            Engage {actor.name}
            <button onClick={onClose}><X className="w-4 h-4" /></button>
          </DialogTitle>
          <p className="text-[11px] text-muted-foreground">{actor.title} · {actor.country} · Relation {actor.relation}/100</p>
        </DialogHeader>
        <div className="p-4 space-y-3">
          {used && <div className="text-xs p-2 rounded bg-destructive/15 text-destructive">Air Force One already used this week. Advance the week to engage another leader.</div>}
          <Button onClick={() => schedule("visit")} disabled={!!busy || used} className="w-full justify-start h-auto py-3">
            <Plane className="w-5 h-5 mr-3" />
            <span className="text-left flex-1">
              <span className="block font-bold">Fly AF1 to {actor.country}</span>
              <span className="block text-[11px] opacity-80">Bilateral meeting next week. Always proceeds.</span>
            </span>
          </Button>
          <Button onClick={() => schedule("invite")} disabled={!!busy || used} variant="outline" className="w-full justify-start h-auto py-3">
            <Building2 className="w-5 h-5 mr-3" />
            <span className="text-left flex-1">
              <span className="block font-bold">Invite to the White House</span>
              <span className="block text-[11px] opacity-80">{hostile ? "Likely to decline — relations are strained." : "They'll probably accept."}</span>
            </span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
