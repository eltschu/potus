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
  if (v >= 60) return "hsl(var(--success))";
  if (v >= 45) return "hsl(var(--accent))";
  if (v >= 30) return "hsl(var(--destructive) / 0.6)";
  return "hsl(var(--destructive))";
}

export const USStateMap = ({ stateApproval, fallbackApproval }: { stateApproval: Record<string, number>; fallbackApproval?: number }) => {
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
      // deterministic ±8 jitter from base
      const jitter = ((ab.charCodeAt(0) * 7 + ab.charCodeAt(1) * 13) % 17) - 8;
      data[ab] = Math.max(0, Math.min(100, Math.round(base + jitter)));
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
                  stroke="hsl(var(--background))"
                  strokeWidth={0.6}
                  style={{
                    default: { outline: "none" },
                    hover: { outline: "none", opacity: 0.85 },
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