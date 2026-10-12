import { memo, useEffect, useMemo, useState } from "react";
import { geoArea } from "d3-geo";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { countryAliasesForYear } from "@/lib/eras";

// Modern (default) borders.
const MODERN_GEO = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

// Historical world basemaps from aourednik/historical-basemaps (GeoJSON, properties.NAME).
// We snap the current in-game year to the closest available historical snapshot.
const HIST_YEARS = [1880, 1900, 1914, 1920, 1930, 1938, 1945, 1960, 1994, 2000, 2010];
function historicalGeoUrl(year: number): string {
  if (!year || year >= 2015) return MODERN_GEO;
  let best = HIST_YEARS[0];
  for (const y of HIST_YEARS) if (Math.abs(y - year) < Math.abs(best - year)) best = y;
  return `https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_${best}.geojson`;
}

// Historical basemaps use the opposite ring winding to d3, so some countries
// (e.g. Chile) render as "the whole world except Chile" and swallow clicks on the sea.
// Reverse any polygon whose spherical area exceeds a hemisphere, and drop empties.
function fixWinding(fc: any) {
  const feats = (fc?.features || []).filter((f: any) => f?.geometry && (f.properties?.NAME || f.properties?.name));
  for (const f of feats) {
    const g = f.geometry;
    const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    for (const poly of polys) {
      if (poly[0] && geoArea({ type: "Polygon", coordinates: [poly[0]] } as any) > 2 * Math.PI) {
        for (let i = 0; i < poly.length; i++) poly[i] = [...poly[i]].reverse();
      }
    }
  }
  return { ...fc, features: feats.filter((f: any) => geoArea(f) < 2 * Math.PI) };
}
const geoCache: Record<string, any> = {};

const ALIASES: Record<string, string> = {
  "United States of America": "United States",
  "USA": "United States",
  "Russian Federation": "Russia",
  "South Korea": "South Korea",
  "Korea, Republic of": "South Korea",
  "Korea, Dem. People's Rep.": "North Korea",
  "Dem. Rep. Korea": "North Korea",
  "Czechia": "Czechia",
  "Czech Republic": "Czechia",
  "United Kingdom": "United Kingdom",
  "UK": "United Kingdom",
  "United Arab Emirates": "UAE",
  "Iran (Islamic Republic of)": "Iran",
  "Syrian Arab Republic": "Syria",
  "Viet Nam": "Vietnam",
  "Lao PDR": "Laos",
};
const norm = (n: string) => ALIASES[n] || n;

type Actor = { country: string; relation?: number; stance?: string };
type Conflict = { enemy: string; status: string };

interface Props {
  actors: Actor[];
  conflicts: Conflict[];
  onSelect: (country: string, actor: Actor | undefined) => void;
  year?: number;
  flags?: Record<string, any>;
  selfCountry?: string; // "United States" or "United Kingdom" — the player's own country to highlight
  variant?: "default" | "intel";
  selectedCountry?: string;
}

function tone(actor: Actor | undefined, inWar: boolean, isSelf: boolean): { fill: string; stroke: string } {
  if (isSelf) return { fill: "hsl(212 85% 38%)", stroke: "hsl(45 95% 60%)" };
  if (inWar) return { fill: "hsl(0 70% 38%)", stroke: "hsl(0 90% 60%)" };
  if (!actor) return { fill: "hsl(220 8% 18%)", stroke: "hsl(220 8% 28%)" };
  const r = actor.relation ?? 50;
  if (actor.stance === "hostile" || r < 25) return { fill: "hsl(0 50% 22%)", stroke: "hsl(0 60% 40%)" };
  if (r < 45) return { fill: "hsl(25 55% 24%)", stroke: "hsl(25 70% 42%)" };
  if (r > 70) return { fill: "hsl(150 45% 22%)", stroke: "hsl(150 55% 40%)" };
  return { fill: "hsl(220 8% 22%)", stroke: "hsl(45 80% 50% / 0.4)" };
}

const WorldCountryMapImpl = ({ actors, conflicts, onSelect, year, flags, selfCountry = "United States", variant = "default", selectedCountry }: Props) => {
  const selfKey = selfCountry.toLowerCase();
  const actorByCountry = useMemo(() => {
    const out: Record<string, Actor> = {};
    for (const a of actors) out[(a.country || "").toLowerCase()] = a;
    return out;
  }, [actors]);
  const warSet = useMemo(() => new Set(
    conflicts
      .filter((c) => c.status === "active" || c.status === "escalated")
      .map((c) => (c.enemy || "").toLowerCase())
  ), [conflicts]);

  const eraAlias = useMemo(() => (year ? countryAliasesForYear(year, flags || {}) : {}), [year, flags]);
  const geoUrl = useMemo(() => historicalGeoUrl(year ?? 0), [year]);
  const isHist = geoUrl !== MODERN_GEO;
  const [histGeo, setHistGeo] = useState<any>(geoCache[geoUrl] || null);
  useEffect(() => {
    if (!isHist) return;
    if (geoCache[geoUrl]) { setHistGeo(geoCache[geoUrl]); return; }
    let live = true;
    fetch(geoUrl).then(r => r.json()).then(j => { geoCache[geoUrl] = fixWinding(j); if (live) setHistGeo(geoCache[geoUrl]); }).catch(() => {});
    return () => { live = false; };
  }, [geoUrl, isHist]);
  const geography = isHist ? histGeo : geoUrl;

  return (
    <div className={variant === "intel" ? "intel-map w-full rounded p-2" : "w-full bg-zinc-950 border border-zinc-800 rounded p-2"}>
      {year && (
        <div className="flex items-center justify-between gap-2 mb-2 px-2 py-1 rounded bg-amber-900/20 border border-amber-700/30 text-[10px] text-amber-300">
          <span className="font-bold tracking-wider">▸ INTEL MAP · {year}</span>
          <span className="text-amber-400/70 italic">Historical borders approximated</span>
        </div>
      )}
      <ComposableMap
        projection="geoEqualEarth"
        width={900}
        height={440}
        style={{ width: "100%", height: "auto" }}
      >
        {geography && <Geographies geography={geography}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const raw = (geo.properties.name || geo.properties.NAME || geo.properties.name_en || "") as string;
              const modern = norm(raw);
              const country = eraAlias[modern] || modern;
              const key = country.toLowerCase();
              const actor = actorByCountry[key] || actorByCountry[modern.toLowerCase()];
              const inWar = warSet.has(key) || warSet.has(modern.toLowerCase());
              const isSelf = key === selfKey;
              const { fill, stroke } = tone(actor, inWar, isSelf);
              return (
                <Geography
                  key={geo.rsmKey}
                  className={variant === "intel" ? `intel-geography ${isSelf ? "intel-self" : country === selectedCountry ? "intel-selected" : inWar ? "intel-war" : actor?.stance === "hostile" || (actor?.relation ?? 50) < 25 ? "intel-hostile" : actor ? "intel-known" : ""}` : undefined}
                  geography={geo}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={0.9}
                  onClick={() => onSelect(country, actor)}
                  style={{
                    default: { outline: "none", cursor: "pointer" },
                    hover: { outline: "none", opacity: 0.85, fill: "hsl(45 80% 50% / 0.5)" },
                    pressed: { outline: "none" },
                  }}
                >
                  <title>
                    {country}
                    {actor ? ` · rel ${actor.relation ?? 50} · ${actor.stance || "neutral"}` : ""}
                    {inWar ? " · AT WAR" : ""}
                  </title>
                </Geography>
              );
            })
          }
        </Geographies>}
      </ComposableMap>
      <div className="flex items-center justify-center gap-3 mt-2 text-[10px] text-zinc-500 flex-wrap">
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(212 85% 38%)", border: "1px solid hsl(45 95% 60%)" }} /> {selfCountry}</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(0 70% 38%)" }} /> at war</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(0 50% 22%)" }} /> hostile</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(25 55% 24%)" }} /> tense</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(220 8% 22%)" }} /> neutral</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(150 45% 22%)" }} /> friendly</span>
      </div>
    </div>
  );
};

export const WorldCountryMap = memo(WorldCountryMapImpl);
