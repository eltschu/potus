import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Plane } from "lucide-react";
import { Garrisons, defaultGarrisons, garrisonTotal, moveGarrison } from "@/lib/garrisons";

/** Peacetime overseas bases: see approximate forces per country and bring them home or send more. */
export function GarrisonPanel({ campaign, mil: milProp, onChange, country }: any) {
  const [mil, setMil] = useState<any>(milProp);
  const year = Number(campaign.start_year || 2026) + Math.floor(((campaign.current_week || 1) - 1) / 52);
  const garrisons: Garrisons = mil.garrisons || defaultGarrisons(Number(campaign.start_year || 2026), campaign.country);
  const [sel, setSel] = useState<string>(country || "");
  const [newCountry, setNewCountry] = useState("");
  const [amt, setAmt] = useState({ troops: 0, aircraft: 0, ships: 0 });
  const [busy, setBusy] = useState(false);
  const total = garrisonTotal(garrisons);

  const move = async (country: string, sign: 1 | -1) => {
    if (!country) return toast.error("Pick a country.");
    const res = moveGarrison(mil, garrisons, country, { troops: sign * amt.troops, aircraft: sign * amt.aircraft, ships: sign * amt.ships });
    if ("error" in res) return toast.error(res.error);
    setBusy(true);
    const { error } = await supabase.from("campaigns").update({ military_stats: res.mil }).eq("id", campaign.id);
    if (!error) await supabase.from("decisions").insert({ campaign_id: campaign.id, week: campaign.current_week, kind: "military", title: sign > 0 ? `Forces sent to ${country}` : `Forces withdrawn from ${country}`, details: `${amt.troops.toLocaleString()} troops, ${amt.aircraft} aircraft, ${amt.ships} ships ${sign > 0 ? "deployed to" : "brought home from"} ${country}.` } as any);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(sign > 0 ? `Units on their way to ${country}.` : `Units coming home from ${country}.`);
    setMil(res.mil); setAmt({ troops: 0, aircraft: 0, ships: 0 }); onChange?.();
  };

  const target = sel || newCountry.trim();
  if (country) {
    const g = garrisons[country] || { troops: 0, aircraft: 0, ships: 0 };
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded p-3 space-y-2">
        <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2"><Plane className="w-3.5 h-3.5" /> our forces in {country}</div>
        <p className="text-xs">{g.troops + g.aircraft + g.ships === 0 ? "No forces stationed here." : `~${g.troops.toLocaleString()} troops · ${g.aircraft} aircraft · ${g.ships} ships`}</p>
        <p className="text-[10px] text-zinc-500">At home: {Number(mil.troops_deployed ?? 0).toLocaleString()} troops · {Number(mil.combat_aircraft ?? 0)} aircraft · {Number(mil.warships ?? 0)} ships</p>
        <div className="grid grid-cols-3 gap-2">
          {(["troops", "aircraft", "ships"] as const).map(k => (
            <Input key={k} aria-label={k} type="number" min={0} value={amt[k] || ""} onChange={e => setAmt(a => ({ ...a, [k]: Math.max(0, Math.floor(Number(e.target.value) || 0)) }))} placeholder={k} className="bg-zinc-950 border-zinc-700 h-8 text-xs" />
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button size="sm" disabled={busy} onClick={() => move(country, 1)}>Send more</Button>
          <Button size="sm" variant="outline" disabled={busy || g.troops + g.aircraft + g.ships === 0} onClick={() => move(country, -1)}>Withdraw home</Button>
          {g.troops + g.aircraft + g.ships > 0 && <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAmt({ ...g })}>All</Button>}
        </div>
      </div>
    );
  }
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded p-3 space-y-2">
      <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2"><Plane className="w-3.5 h-3.5" /> overseas bases · {year}</div>
      <p className="text-[11px] text-zinc-400">Approximately {total.troops.toLocaleString()} troops, {total.aircraft} aircraft and {total.ships} ships are stationed abroad. Home: {Number(mil.troops_deployed ?? 0).toLocaleString()} troops, {Number(mil.combat_aircraft ?? 0)} aircraft, {Number(mil.warships ?? 0)} ships.</p>
      <ul className="divide-y divide-zinc-800 text-xs">
        {Object.entries(garrisons).sort((a, b) => b[1].troops - a[1].troops).map(([c, g]) => (
          <li key={c}>
            <button type="button" onClick={() => { setSel(c); setNewCountry(""); }} className={`w-full flex justify-between py-1.5 px-1 text-left rounded ${sel === c ? "bg-amber-600/20" : "hover:bg-zinc-800"}`}>
              <span className="font-semibold">{c}</span>
              <span className="text-zinc-400">~{g.troops.toLocaleString()} troops · {g.aircraft} aircraft · {g.ships} ships</span>
            </button>
          </li>
        ))}
      </ul>
      <Input aria-label="New base country" value={newCountry} onChange={e => { setNewCountry(e.target.value); setSel(""); }} placeholder="Or type a new country to base forces in" className="bg-zinc-950 border-zinc-700 h-8 text-xs" maxLength={60} />
      <div className="grid grid-cols-3 gap-2">
        {(["troops", "aircraft", "ships"] as const).map(k => (
          <Input key={k} aria-label={k} type="number" min={0} value={amt[k] || ""} onChange={e => setAmt(a => ({ ...a, [k]: Math.max(0, Math.floor(Number(e.target.value) || 0)) }))} placeholder={k} className="bg-zinc-950 border-zinc-700 h-8 text-xs" />
        ))}
      </div>
      <div className="flex gap-2 flex-wrap">
        <Button size="sm" variant="outline" disabled={busy || !target} onClick={() => move(target, -1)}>Bring home from {target || "…"}</Button>
        <Button size="sm" disabled={busy || !target} onClick={() => move(target, 1)}>Send to {target || "…"}</Button>
        {sel && <Button size="sm" variant="ghost" disabled={busy} onClick={() => { setAmt({ ...garrisons[sel] }); }}>Select all in {sel}</Button>}
      </div>
    </div>
  );
}
