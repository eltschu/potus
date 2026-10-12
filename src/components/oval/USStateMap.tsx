import { useState } from "react";
import { approvalValue, approvalFill } from "@/lib/approval-map";
import { ApprovalLegend } from "./ApprovalLegend";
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

export const USStateMap = ({ stateApproval, fallbackApproval, onSelect }: { stateApproval: Record<string, number>; fallbackApproval?: number; onSelect?: (abbr: string, name: string, value: number) => void }) => {
  const [selected, setSelected] = useState<{ name: string; value?: number } | null>(null);
  return (
    <div className="w-full bg-card text-card-foreground p-3 rounded-md">
      <div className="flex justify-between gap-2 text-xs min-h-8 text-muted-foreground"><span>{selected?.name || "United States"}</span><span className="font-semibold text-foreground">{selected ? (selected.value === undefined ? "No regional data" : `${selected.value}% approval`) : "Public approval"}</span></div>
      <ComposableMap projection="geoAlbersUsa" projectionConfig={{ scale: 850 }} width={800} height={500} style={{ width: "100%", height: "auto" }}>
        <Geographies geography={GEO_URL}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const name = geo.properties.name as string;
              const abbr = NAME_TO_ABBR[name];
              const val = approvalValue(stateApproval, abbr, name, fallbackApproval);
              const fill = approvalFill(val);
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill={fill}
                  stroke="hsl(var(--card))"
                  strokeWidth={1.6}
                  strokeLinejoin="round"
                  onMouseEnter={() => setSelected({ name, value: val })}
                  onFocus={() => setSelected({ name, value: val })}
                  onClick={() => { setSelected({ name, value: val }); if (abbr && val !== undefined) onSelect?.(abbr, name, val); }}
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
      <ApprovalLegend />
    </div>
  );
};