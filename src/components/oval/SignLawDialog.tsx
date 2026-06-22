import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Check, X, Gavel } from "lucide-react";
import { toast } from "sonner";
import { LawDocument } from "./LawDocument";

export const SignLawDialog = ({ campaign, onClose, onChange }: any) => {
  const [bill, setBill] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("bills").select("*")
      .eq("campaign_id", campaign.id).eq("status", "pending_signature")
      .order("week_proposed", { ascending: false }).limit(1);
    setBill(data?.[0] || null);
    setLoading(false);
  };
  useEffect(() => { load(); }, [campaign.id]);

  const act = async (sign: boolean) => {
    if (!bill) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: sign ? "congress_sign_bill" : "congress_veto_bill", campaign_id: campaign.id, bill_id: bill.id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (sign) toast.success("Signed into law.");
      else toast[data.status === "overridden" ? "error" : "success"](
        data.status === "overridden"
          ? `Veto OVERRIDDEN — ${data.houseOverride} House / ${data.senateOverride} Senate.`
          : "Veto held."
      );
      onChange?.();
      onClose();
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 bg-[hsl(38,38%,94%)] border-2 border-[hsl(38,18%,75%)]">
        {loading ? (
          <div className="p-12 flex items-center justify-center text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Pulling the bill from your desk…
          </div>
        ) : !bill ? (
          <div className="p-12 text-center space-y-3">
            <Gavel className="w-10 h-10 text-muted-foreground/40 mx-auto" />
            <div className="serif text-xl font-bold">No bill on your desk</div>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {campaign.country === "GB" ? "Parliament has nothing for you to sign this week." : "Congress has not sent up a bill for signature this week."} A new bill arrives every week — advance time to see it.
            </p>
            <Button onClick={onClose} variant="outline">Close</Button>
          </div>
        ) : (
          <LawDocument bill={bill} campaign={campaign} footer={
            <div className="flex gap-3 pt-4">
              <Button onClick={() => act(true)} disabled={busy}
                className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white shadow-lg h-12 text-base"
                style={{ fontFamily: "'Pinyon Script','Brush Script MT',cursive", fontSize: "1.6rem" }}>
                {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-5 h-5 mr-2" />}
                Sign into law
              </Button>
              <Button onClick={() => act(false)} disabled={busy} variant="destructive" className="flex-1 h-12 text-base">
                <X className="w-5 h-5 mr-2" /> Veto
              </Button>
            </div>
          } />
        )}
      </DialogContent>
    </Dialog>
  );
};
