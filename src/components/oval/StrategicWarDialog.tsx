import { useEffect, useMemo, useState } from "react";
import { geoMercator, geoPath, geoCentroid, geoContains } from "d3-geo";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, Map as MapIcon, Plus, Crosshair } from "lucide-react";
import {
  GROUP_KINDS, GroupKind, OP_TYPES, OpType, Theater, Units, allowedOps, initialTheater, unassigned,
} from "@/lib/strategic";

const ISO: Record<string, string> = {
  "soviet union": "RUS", ussr: "RUS", russia: "RUS", china: "CHN", "people's republic of china": "CHN", "north korea": "PRK", korea: "PRK",
  "south korea": "KOR", iran: "IRN", iraq: "IRQ", afghanistan: "AFG", vietnam: "VNM", "north vietnam": "VNM", "south vietnam": "VNM",
  syria: "SYR", cuba: "CUB", venezuela: "VEN", germany: "DEU", "east germany": "DEU", "west germany": "DEU", japan: "JPN", libya: "LBY",
  serbia: "SRB", yugoslavia: "SRB", mexico: "MEX", canada: "CAN", panama: "PAN", grenada: "GRD", somalia: "SOM", yemen: "YEM",
  pakistan: "PAK", india: "IND", israel: "ISR", egypt: "EGY", "saudi arabia": "SAU", turkey: "TUR", ukraine: "UKR", belarus: "BLR",
  kuwait: "KWT", lebanon: "LBN", nicaragua: "NIC", argentina: "ARG", brazil: "BRA", "united kingdom": "GBR", france: "FRA",
  taiwan: "TWN", cambodia: "KHM", laos: "LAO", "isis": "SYR", "islamic state": "SYR", taliban: "AFG", "al-qaeda": "AFG",
};
/** Era city names. */
const ERA_CITY: { from: string; to: string; until: number }[] = [
  { from: "St. Petersburg", to: "Leningrad", until: 1991 }, { from: "Saint Petersburg", to: "Leningrad", until: 1991 },
  { from: "Volgograd", to: "Stalingrad", until: 1961 }, { from: "Ho Chi Minh City", to: "Saigon", until: 1976 },
  { from: "Beijing", to: "Peking", until: 1979 }, { from: "Yekaterinburg", to: "Sverdlovsk", until: 1991 },
  { from: "Nizhny Novgorod", to: "Gorky", until: 1990 }, { from: "Mumbai", to: "Bombay", until: 1995 },
  { from: "Chennai", to: "Madras", until: 1996 }, { from: "Kolkata", to: "Calcutta", until: 2001 },
  { from: "Kyiv", to: "Kiev", until: 1991 }, { from: "Yangon", to: "Rangoon", until: 1989 },
];
const eraCity = (n: string, y: number) => ERA_CITY.find(c => c.from === n && y < c.until)?.to || n;

async function isoFor(enemy: string): Promise<string | null> {
  const k = enemy.toLowerCase().trim();
  if (ISO[k]) return ISO[k];
  try {
    const r = await fetch(`https://restcountries.com/v3.1/name/${encodeURIComponent(enemy)}?fields=cca3`);
    const j = await r.json();
    return Array.isArray(j) && j[0]?.cca3 ? j[0].cca3 : null;
  } catch { return null; }
}
const cache: Record<string, any> = {};
async function loadRegions(iso: string) {
  if (cache[iso]) return cache[iso];
  const meta = await (await fetch(`https://www.geoboundaries.org/api/current/gbOpen/${iso}/ADM1/`)).json();
  const url = String(meta.simplifiedGeometryGeoJSON || "").replace(/^https:\/\/github\.com\/wmgeolab\/geoBoundaries\/raw\//, "https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/");
  cache[iso] = await (await fetch(url)).json();
  return cache[iso];
}
let citiesPromise: Promise<any> | null = null;
const loadCities = () => (citiesPromise ||= fetch("https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_populated_places_simple.geojson").then(r => r.json()));

async function saveTheater(campaignId: string, conflictId: string, t: Theater) {
  const { data } = await supabase.from("campaigns").select("mods").eq("id", campaignId).single();
  const mods: any = (data?.mods as any) || {};
  const { error } = await supabase.from("campaigns").update({ mods: { ...mods, strategic: { ...(mods.strategic || {}), [conflictId]: t } } }).eq("id", campaignId);
  if (error) throw error;
}

const W = 720, H = 460;
const FILL = { enemy: "hsl(0 55% 30%)", contested: "hsl(35 80% 40%)", us: "hsl(212 75% 40%)" };

export const StrategicWarDialog = ({ campaign, conflict, onClose }: any) => {
  const year = Number(campaign.start_year || 2026) + Math.floor(((campaign.current_week || 1) - 1) / 52);
  const [geo, setGeo] = useState<any>(null);
  const [cities, setCities] = useState<any[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [theater, setTheater] = useState<Theater | null>(campaign.mods?.strategic?.[conflict.id] || null);
  const [sel, setSel] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newKind, setNewKind] = useState<GroupKind>("army");
  const [newName, setNewName] = useState("");
  const [draft, setDraft] = useState<Units>({});
  const [opGroup, setOpGroup] = useState("");
  const [opType, setOpType] = useState<OpType>("assault");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const iso = await isoFor(conflict.enemy);
        if (!iso) throw new Error(`No regional map available for ${conflict.enemy}.`);
        const [fc, pp] = await Promise.all([loadRegions(iso), loadCities()]);
        if (!live) return;
        const feats = (fc.features || []).filter((f: any) => f.geometry);
        const cs = (pp.features || []).filter((c: any) => c.properties.adm0_a3 === iso || c.properties.sov_a3 === iso)
          .sort((a: any, b: any) => b.properties.pop_max - a.properties.pop_max).slice(0, 14);
        setGeo({ ...fc, features: feats }); setCities(cs);
        if (!theater) {
          const capital = cs.find((c: any) => c.properties.adm0cap === 1);
          const capReg = capital ? feats.find((f: any) => geoContains(f, capital.geometry.coordinates))?.properties.shapeName : null;
          const t = initialTheater(feats.map((f: any) => f.properties.shapeName), capReg || null, conflict.id);
          setTheater(t); saveTheater(campaign.id, conflict.id, t).catch(() => {});
        }
      } catch (e: any) { if (live) setErr(e.message || "Map failed to load."); }
    })();
    return () => { live = false; };
  }, [conflict.id]);

  const path = useMemo(() => geo ? geoPath(geoMercator().fitSize([W, H], geo)) : null, [geo]);
  const proj = useMemo(() => geo ? geoMercator().fitSize([W, H], geo) : null, [geo]);
  const pool = theater ? unassigned(conflict.us_deployed || {}, theater.groups) : null;

  const commit = async (t: Theater, msg?: string) => {
    setSaving(true);
    try { await saveTheater(campaign.id, conflict.id, t); setTheater(t); if (msg) toast.success(msg); }
    catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  const formGroup = () => {
    if (!theater || !pool) return;
    const kind = GROUP_KINDS.find(k => k.kind === newKind)!;
    const units: Units = {};
    for (const s of kind.slots) {
      const v = Math.max(0, Math.floor(Number(draft[s] || 0)));
      if (v > pool[s]) return toast.error(`Only ${pool[s]} ${s} unassigned in theater.`);
      if (v) units[s] = v;
    }
    if (!Object.keys(units).length) return toast.error("Assign some units to the formation.");
    const n = theater.groups.filter(g => g.kind === newKind).length + 1;
    const name = newName.trim() || `${n}${["st", "nd", "rd"][n - 1] || "th"} ${kind.label}`;
    commit({ ...theater, groups: [...theater.groups, { id: `${newKind}-${Date.now()}`, name: name.slice(0, 40), kind: newKind, units, region: null }] }, `${name} formed.`);
    setDraft({}); setNewName("");
  };

  const order = () => {
    if (!theater || !sel || !opGroup) return;
    const g = theater.groups.find(x => x.id === opGroup);
    if (!g || !allowedOps(g).includes(opType)) return toast.error("That formation can't run this operation.");
    const ops = [...theater.ops.filter(o => o.group_id !== opGroup), { id: `${opGroup}-${campaign.current_week}-${sel}`, group_id: opGroup, region: sel, type: opType, week: campaign.current_week }];
    commit({ ...theater, ops }, `${OP_TYPES.find(o => o.type === opType)?.label} on ${sel} ordered for this turn.`);
  };

  const region = sel && theater ? theater.regions[sel] : null;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[92dvh] overflow-y-auto bg-zinc-950 text-zinc-100 border-zinc-800">
        <DialogHeader>
          <DialogTitle className="serif flex items-center gap-2"><MapIcon className="w-5 h-5 text-amber-400" /> Strategic theater — {conflict.enemy}, {year}</DialogTitle>
        </DialogHeader>
        {err && <p className="text-sm text-red-400">{err}</p>}
        {!err && !geo && <div className="flex items-center gap-2 text-sm text-zinc-400"><Loader2 className="w-4 h-4 animate-spin" /> Loading regional map…</div>}
        {geo && path && proj && theater && (
          <div className="grid lg:grid-cols-[1fr_300px] gap-4">
            <div>
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto bg-zinc-900 rounded border border-zinc-800">
                {geo.features.map((f: any) => {
                  const n = f.properties.shapeName; const r = theater.regions[n];
                  return (
                    <path key={n} d={path(f) || ""} fill={FILL[r?.control || "enemy"]} fillOpacity={r ? 0.35 + r.strength / 180 : 0.4}
                      stroke={sel === n ? "hsl(45 95% 60%)" : "hsl(0 0% 10%)"} strokeWidth={sel === n ? 2 : 0.6}
                      className="cursor-pointer hover:brightness-125" onClick={() => setSel(n)}>
                      <title>{n} · {r?.control} · defense {r?.strength}{r?.capital ? " · capital" : ""}</title>
                    </path>
                  );
                })}
                {cities.map((c: any) => {
                  const p = proj(c.geometry.coordinates); if (!p) return null;
                  const cap = c.properties.adm0cap === 1;
                  return (
                    <g key={c.properties.name} pointerEvents="none">
                      {cap ? <rect x={p[0] - 4} y={p[1] - 4} width={8} height={8} fill="hsl(45 95% 60%)" transform={`rotate(45 ${p[0]} ${p[1]})`} /> : <circle cx={p[0]} cy={p[1]} r={2.5} fill="white" />}
                      <text x={p[0] + 6} y={p[1] + 3} fontSize={10} fill="white" stroke="black" strokeWidth={0.4}>{eraCity(c.properties.name, year)}</text>
                    </g>
                  );
                })}
                {theater.groups.filter(g => g.region).map((g, i) => {
                  const f = geo.features.find((x: any) => x.properties.shapeName === g.region); if (!f) return null;
                  const p = proj(geoCentroid(f)); if (!p) return null;
                  return <g key={g.id} pointerEvents="none"><rect x={p[0] - 14} y={p[1] - 8 + i * 3} width={28} height={14} rx={2} fill="hsl(212 85% 45%)" stroke="white" /><text x={p[0]} y={p[1] + 3 + i * 3} fontSize={8} textAnchor="middle" fill="white">{GROUP_KINDS.find(k => k.kind === g.kind)?.label.split(" ")[0].slice(0, 5).toUpperCase()}</text></g>;
                })}
              </svg>
              <div className="flex gap-3 text-[10px] text-zinc-400 mt-1 flex-wrap">
                <span><span className="inline-block w-3 h-3 align-middle mr-1" style={{ background: FILL.enemy }} />enemy-held</span>
                <span><span className="inline-block w-3 h-3 align-middle mr-1" style={{ background: FILL.contested }} />contested</span>
                <span><span className="inline-block w-3 h-3 align-middle mr-1" style={{ background: FILL.us }} />US-controlled</span>
                <span>◆ capital · darker = stronger defenses · city names as of {year}; region borders are present-day</span>
              </div>
            </div>
            <div className="space-y-4 text-sm">
              <section className="space-y-2">
                <h3 className="text-xs uppercase tracking-wider text-amber-400">Selected region</h3>
                {region ? (
                  <>
                    <div className="font-semibold">{sel}{region.capital ? " (capital)" : ""}</div>
                    <div className="text-xs text-zinc-400 capitalize">{region.control} · enemy defense {region.strength}/100</div>
                    <select aria-label="Formation" value={opGroup} onChange={e => setOpGroup(e.target.value)} className="w-full h-9 rounded bg-zinc-900 border border-zinc-700 px-2 text-sm">
                      <option value="">Choose a formation…</option>
                      {theater.groups.map(g => <option key={g.id} value={g.id}>{g.name} ({g.region || "staging"})</option>)}
                    </select>
                    <div className="grid grid-cols-2 gap-1">
                      {OP_TYPES.map(o => {
                        const g = theater.groups.find(x => x.id === opGroup);
                        const ok = !g || allowedOps(g).includes(o.type);
                        return <Button key={o.type} size="sm" variant={opType === o.type ? "default" : "outline"} disabled={!ok} onClick={() => setOpType(o.type)} title={o.desc} className="text-xs">{o.label}</Button>;
                      })}
                    </div>
                    <Button onClick={order} disabled={saving || !opGroup} className="w-full"><Crosshair className="w-4 h-4 mr-1" /> Order operation</Button>
                  </>
                ) : <p className="text-xs text-zinc-400">Click a region on the map.</p>}
              </section>
              <section className="space-y-2">
                <h3 className="text-xs uppercase tracking-wider text-amber-400">Form a strike group</h3>
                <p className="text-[11px] text-zinc-400">Unassigned in theater: {pool && Object.entries(pool).map(([k, v]) => `${v.toLocaleString()} ${k}`).join(" · ")}</p>
                <select aria-label="Formation type" value={newKind} onChange={e => { setNewKind(e.target.value as GroupKind); setDraft({}); }} className="w-full h-9 rounded bg-zinc-900 border border-zinc-700 px-2 text-sm">
                  {GROUP_KINDS.map(k => <option key={k.kind} value={k.kind}>{k.label}</option>)}
                </select>
                <Input aria-label="Formation name" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Name (optional)" className="bg-zinc-900 border-zinc-700" maxLength={40} />
                {GROUP_KINDS.find(k => k.kind === newKind)!.slots.map(s => (
                  <Input key={s} aria-label={s} type="number" min={0} value={draft[s] ?? ""} onChange={e => setDraft(d => ({ ...d, [s]: Number(e.target.value) }))} placeholder={`${s} (max ${pool?.[s] ?? 0})`} className="bg-zinc-900 border-zinc-700" />
                ))}
                <Button size="sm" variant="outline" onClick={formGroup} disabled={saving}><Plus className="w-4 h-4 mr-1" /> Form group</Button>
              </section>
              <section className="space-y-1">
                <h3 className="text-xs uppercase tracking-wider text-amber-400">Formations & orders</h3>
                {theater.groups.length === 0 && <p className="text-xs text-zinc-400">None yet. Deploy units to the theater, then form groups.</p>}
                {theater.groups.map(g => {
                  const op = theater.ops.find(o => o.group_id === g.id);
                  return (
                    <div key={g.id} className="text-xs border border-zinc-800 rounded p-2">
                      <div className="font-semibold">{g.name} <span className="text-zinc-500">· {g.region || "staging"}</span></div>
                      <div className="text-zinc-400">{Object.entries(g.units).map(([k, v]) => `${Number(v).toLocaleString()} ${k}`).join(" · ")}</div>
                      {op && <div className="text-amber-300">Ordered: {OP_TYPES.find(o => o.type === op.type)?.label} → {op.region}</div>}
                    </div>
                  );
                })}
                <p className="text-[10px] text-zinc-500">Orders resolve when you advance the turn.</p>
              </section>
              {theater.log.length > 0 && (
                <section>
                  <h3 className="text-xs uppercase tracking-wider text-amber-400 mb-1">Battle log</h3>
                  <ul className="space-y-1 text-xs">{theater.log.slice(0, 10).map((l, i) => <li key={i} className={l.tone === "good" ? "text-emerald-300" : l.tone === "bad" ? "text-red-300" : "text-zinc-300"}>Wk {l.week}: {l.text}</li>)}</ul>
                </section>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
