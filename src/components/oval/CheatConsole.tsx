import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Sparkles, FastForward, Zap } from "lucide-react";
import { toast } from "sonner";

export const CheatConsole = ({ campaign, isAdmin, onClose, onChange }: any) => {
  const [approval, setApproval] = useState<number>(Math.round(campaign.approval ?? 50));
  const [gdp, setGdp] = useState<string>(String(campaign.stats?.gdp_growth ?? 2));
  const [unemp, setUnemp] = useState<string>(String(campaign.stats?.unemployment ?? 4));
  const [skipWeeks, setSkipWeeks] = useState<string>("1");
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    setBusy(true);
    const newStats = { ...(campaign.stats || {}), gdp_growth: Number(gdp), unemployment: Number(unemp) };
    const { error } = await supabase
      .from("campaigns")
      .update({ approval, stats: newStats })
      .eq("id", campaign.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Reality bent to your will.");
    onChange?.();
  };

  const skip = async () => {
    const n = Math.max(1, Math.min(52, parseInt(skipWeeks, 10) || 1));
    setBusy(true);
    const { error } = await supabase
      .from("campaigns")
      .update({ current_week: (campaign.current_week || 1) + n })
      .eq("id", campaign.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Skipped ${n} week${n === 1 ? "" : "s"}.`);
    onChange?.();
    onClose?.();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent" />
            {isAdmin ? "Admin Console" : "God Mode"}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            {isAdmin ? "Reality is yours to edit." : "You enabled God Mode — break the simulation responsibly."}
          </p>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          <div>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Approval — {approval}%</Label>
            <Slider value={[approval]} onValueChange={(v) => setApproval(v[0])} min={0} max={100} step={1} className="mt-2" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">GDP growth %</Label>
              <Input value={gdp} onChange={(e) => setGdp(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Unemployment %</Label>
              <Input value={unemp} onChange={(e) => setUnemp(e.target.value)} className="mt-1" />
            </div>
          </div>
          <Button onClick={apply} disabled={busy} className="w-full bg-gradient-gold text-accent-foreground">
            <Zap className="w-4 h-4 mr-2" /> Apply changes
          </Button>

          {isAdmin && (
            <div className="pt-4 border-t">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Skip weeks (admin)</Label>
              <div className="flex gap-2 mt-1">
                <Input value={skipWeeks} onChange={(e) => setSkipWeeks(e.target.value)} className="w-24" />
                <Button onClick={skip} disabled={busy} variant="outline" className="flex-1">
                  <FastForward className="w-4 h-4 mr-2" /> Skip without simulating
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
