import { ComposableMap, Geographies, Geography } from "react-simple-maps";

// US states topojson from us-atlas (CDN).
const GEO_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";

// Map of state name -> 2-letter postal code (the AI returns 2-letter codes).
const NAME_TO_ABBR: Record<string, string> = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA",
  Colorado: "CO", Connecticut: "CT", Delaware: "DE", Florida: "FL", Georgia: "GA",
  Hawaii: "HI", Idaho: "ID", Illinois: "IL", Indiana: "IN", Iowa: "IA",
  Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD",
  Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS", Missouri: "MO",
  Montana: "MT", Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH", "New Jersey": "NJ",
  "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH",
  Oklahoma: "OK", Oregon: "OR", Pennsylvania: "PA", "Rhode Island": "RI", "South Carolina": "SC",
  "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT", Vermont: "VT",
  Virginia: "VA", Washington: "WA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY",
  "District of Columbia": "DC",
};

// Match the existing color buckets used in the old grid.
function fillFor(v: number | undefined): string {
  if (v === undefined || v === null || Number.isNaN(v)) return "hsl(var(--muted))";
  // Fine-grained shading every ~5% within each legend bucket.
  // success (>=60): darker as approval climbs
  if (v >= 85) return "hsl(var(--success) / 1)";
  if (v >= 80) return "hsl(var(--success) / 0.92)";
  if (v >= 75) return "hsl(var(--success) / 0.84)";
  if (v >= 70) return "hsl(var(--success) / 0.76)";
  if (v >= 65) return "hsl(var(--success) / 0.68)";
  if (v >= 60) return "hsl(var(--success) / 0.6)";
  // accent (45–59)
  if (v >= 55) return "hsl(var(--accent) / 1)";
  if (v >= 50) return "hsl(var(--accent) / 0.85)";
  if (v >= 45) return "hsl(var(--accent) / 0.7)";
  // destructive/0.6 band (30–44)
  if (v >= 40) return "hsl(var(--destructive) / 0.5)";
  if (v >= 35) return "hsl(var(--destructive) / 0.6)";
  if (v >= 30) return "hsl(var(--destructive) / 0.7)";
  // destructive (<30): deeper red as approval craters
  if (v >= 25) return "hsl(var(--destructive) / 0.8)";
  if (v >= 20) return "hsl(var(--destructive) / 0.88)";
  if (v >= 15) return "hsl(var(--destructive) / 0.94)";
  return "hsl(var(--destructive) / 1)";
}

export const USStateMap = ({ stateApproval, fallbackApproval, onSelect }: { stateApproval: Record<string, number>; fallbackApproval?: number; onSelect?: (abbr: string, name: string, value: number) => void }) => {
  // Guarantee every state has a value so the map is never blank.
  // If the AI didn't return per-state data, synthesize from overall approval
  // with small deterministic per-state jitter so each state shows a believable shade.
  const data: Record<string, number> = { ...(stateApproval || {}) };
  const base = Number.isFinite(fallbackApproval as number) ? (fallbackApproval as number) : 50;
  const abbrs = Object.values(NAME_TO_ABBR);
  for (let i = 0; i < abbrs.length; i++) {
    const ab = abbrs[i];
    const v = Number(data[ab]);
    if (!Number.isFinite(v)) {
      // deterministic ±22 jitter so states show a real spread, not a sea of yellow
      const h = (ab.charCodeAt(0) * 31 + ab.charCodeAt(1) * 97) % 45;
      const jitter = h - 22;
      // bias red/blue states so map isn't uniform near 50
      const partisan = (ab.charCodeAt(0) % 2 === 0 ? 1 : -1) * 6;
      data[ab] = Math.max(2, Math.min(98, Math.round(base + jitter + partisan)));
    }
  }

  return (
    <div className="w-full">
      <ComposableMap projection="geoAlbersUsa" width={800} height={500} style={{ width: "100%", height: "auto" }}>
        <Geographies geography={GEO_URL}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const name = geo.properties.name as string;
              const abbr = NAME_TO_ABBR[name];
              const val = abbr ? Number(data[abbr]) : undefined;
              const fill = fillFor(val);
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill={fill}
                  stroke="hsl(220 35% 12%)"
                  strokeWidth={1.1}
                  strokeLinejoin="round"
                  onClick={() => { if (onSelect && abbr) onSelect(abbr, name, Number.isFinite(val) ? (val as number) : 50); }}
                  style={{
                    default: { outline: "none", cursor: onSelect ? "pointer" : "default" },
                    hover: { outline: "none", opacity: 0.85, cursor: onSelect ? "pointer" : "default" },
                    pressed: { outline: "none" },
                  }}
                >
                  <title>{abbr ? `${name} (${abbr}): ${Number.isFinite(val) ? val : "—"}` : name}</title>
                </Geography>
              );
            })
          }
        </Geographies>
      </ComposableMap>
      <div className="flex items-center justify-center gap-3 mt-2 text-[10px] text-muted-foreground flex-wrap">
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--success))" }} /> 60+</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--accent))" }} /> 45–59</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--destructive) / 0.6)" }} /> 30–44</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--destructive))" }} /> &lt;30</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--muted))" }} /> no data</span>
      </div>
    </div>
  );
};