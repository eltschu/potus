import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Scale, CheckCircle2, XCircle, Circle } from "lucide-react";
import { CourtState, Lean, balance, confirmChance, initialCourt, partyLean } from "@/lib/court";

async function saveMod(campaignId: string, key: string, value: any) {
  const { data } = await supabase.from("campaigns").select("mods").eq("id", campaignId).single();
  const { error } = await supabase.from("campaigns").update({ mods: { ...((data?.mods as any) || {}), [key]: value } }).eq("id", campaignId);
  if (error) throw error;
}

const LogList = ({ log }: { log: { week: number; text: string; tone: string }[] }) => log.length ? (
  <ul className="space-y-1 text-sm">
    {log.slice(0, 12).map((l, i) => (
      <li key={i} className="flex gap-2">
        {l.tone === "good" ? <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" /> : l.tone === "bad" ? <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" /> : <Circle className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />}
        <span><span className="text-muted-foreground text-xs">Wk {l.week}</span> {l.text}</span>
      </li>
    ))}
  </ul>
) : <p className="text-sm text-muted-foreground italic">Nothing recorded yet.</p>;

export const CourtDialog = ({ campaign, onClose }: any) => {
  const year = campaign.start_year || 2026;
  const [court, setCourt] = useState<CourtState>(() => campaign.mods?.court || initialCourt(year, campaign.id));
  const [name, setName] = useState("");
  const [lean, setLean] = useState<Lean>(partyLean(campaign.party || ""));
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (!campaign.mods?.court) saveMod(campaign.id, "court", court).catch(() => {}); }, []);
  const b = balance(court);
  const senate = Number(campaign.stats?.senate_support ?? 50);
  const odds = confirmChance(lean, partyLean(campaign.party || ""), senate);

  const nominate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const next = { ...court, nominee: { name: name.trim().slice(0, 80), lean, week: campaign.current_week } };
    try {
      await saveMod(campaign.id, "court", next);
      await supabase.from("decisions").insert({ campaign_id: campaign.id, week: campaign.current_week, kind: "policy", title: `Supreme Court nomination: ${next.nominee.name}`, details: `The President nominated ${next.nominee.name}, a ${lean} jurist, to the Supreme Court. Senate vote expected in about four weeks.` } as any);
      setCourt(next); setName(""); toast.success("Nomination sent to the Senate.");
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle className="serif flex items-center gap-2"><Scale className="w-5 h-5 text-accent" /> The Supreme Court</DialogTitle></DialogHeader>
        <div className="grid grid-cols-3 gap-2 text-center">
          {(["liberal", "moderate", "conservative"] as const).map(k => (
            <div key={k} className="paper p-2 rounded-md border border-border"><div className="text-2xl font-bold">{b[k]}</div><div className="text-xs capitalize text-muted-foreground">{k}</div></div>
          ))}
        </div>
        <ul className="divide-y divide-border text-sm">
          {court.justices.map(j => (
            <li key={j.id} className="flex justify-between py-1.5"><span>{j.chief ? "Chief Justice " : "Justice "}{j.name}</span><span className="text-muted-foreground text-xs capitalize">{j.lean} · age {Math.floor(j.age)}</span></li>
          ))}
          {Array.from({ length: court.vacancies }).map((_, i) => <li key={`v${i}`} className="py-1.5 italic text-muted-foreground">Vacant seat</li>)}
        </ul>
        {court.nominee ? (
          <p className="text-sm">Pending: <b>{court.nominee.name}</b> ({court.nominee.lean}) — the Senate votes about four weeks after nomination.</p>
        ) : court.vacancies > 0 ? (
          <section className="space-y-2">
            <h3 className="font-semibold text-sm">Nominate a justice</h3>
            <Input aria-label="Nominee name" value={name} onChange={e => setName(e.target.value)} placeholder="Nominee's name" maxLength={80} />
            <div className="flex gap-2 flex-wrap">
              {(["liberal", "moderate", "conservative"] as const).map(l => (
                <Button key={l} size="sm" variant={lean === l ? "default" : "outline"} onClick={() => setLean(l)} className="capitalize">{l}</Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Estimated Senate confirmation odds: {Math.round(odds * 100)}%. Moderates pass more easily.</p>
            <Button onClick={nominate} disabled={saving || !name.trim()}>Send to the Senate</Button>
          </section>
        ) : <p className="text-xs text-muted-foreground">No vacancy. Justices retire or die over time; rulings come roughly twice a year.</p>}
        <h3 className="text-xs uppercase tracking-wider text-muted-foreground">Court record</h3>
        <LogList log={court.log} />
      </DialogContent>
    </Dialog>
  );
};

export { IntelDialog } from "./IntelDialog";
