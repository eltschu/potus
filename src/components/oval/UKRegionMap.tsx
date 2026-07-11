// Stylized UK region "map" — 12 NUTS1 regions rendered as a hand-arranged
// grid on a UK silhouette. Colored by approval, matching USStateMap buckets.
// Not a true cartographic map, but reads clearly and is fully self-contained.

const REGIONS: { code: string; name: string; grid: string }[] = [
  // grid: "col row col-span row-span" (col 1-5, row 1-6)
  { code: "SCT", name: "Scotland",              grid: "2 1 3 1" },
  { code: "NIR", name: "Northern Ireland",      grid: "1 2 1 1" },
  { code: "NE",  name: "North East",            grid: "3 2 2 1" },
  { code: "NW",  name: "North West",            grid: "2 3 1 1" },
  { code: "YH",  name: "Yorkshire & Humber",    grid: "3 3 2 1" },
  { code: "WM",  name: "West Midlands",         grid: "2 4 1 1" },
  { code: "EM",  name: "East Midlands",         grid: "3 4 1 1" },
  { code: "EE",  name: "East of England",       grid: "4 4 1 1" },
  { code: "WAL", name: "Wales",                 grid: "1 5 1 1" },
  { code: "SW",  name: "South West",            grid: "2 5 1 1" },
  { code: "SE",  name: "South East",            grid: "3 5 1 1" },
  { code: "LDN", name: "London",                grid: "4 5 1 1" },
];

const NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  REGIONS.flatMap(r => [[r.name, r.code], [r.code, r.code]])
);

function fillFor(v: number | undefined): string {
  if (v === undefined || v === null || Number.isNaN(v)) return "hsl(var(--muted))";
  if (v >= 85) return "hsl(var(--success) / 1)";
  if (v >= 75) return "hsl(var(--success) / 0.85)";
  if (v >= 60) return "hsl(var(--success) / 0.7)";
  if (v >= 50) return "hsl(var(--accent) / 0.9)";
  if (v >= 45) return "hsl(var(--accent) / 0.7)";
  if (v >= 35) return "hsl(var(--destructive) / 0.6)";
  if (v >= 25) return "hsl(var(--destructive) / 0.8)";
  return "hsl(var(--destructive) / 1)";
}

export const UKRegionMap = ({ stateApproval, fallbackApproval, onSelect }: {
  stateApproval: Record<string, number>;
  fallbackApproval?: number;
  onSelect?: (code: string, name: string, value: number) => void;
}) => {
  const data: Record<string, number> = { ...(stateApproval || {}) };
  const base = Number.isFinite(fallbackApproval as number) ? (fallbackApproval as number) : 50;
  for (const r of REGIONS) {
    // Accept name-keyed or code-keyed data
    let v = Number(data[r.code]);
    if (!Number.isFinite(v)) v = Number(data[r.name]);
    if (!Number.isFinite(v)) {
      const h = (r.code.charCodeAt(0) * 31 + r.code.charCodeAt(1) * 97) % 40;
      v = Math.max(2, Math.min(98, Math.round(base + (h - 20))));
    }
    data[r.code] = v;
  }

  return (
    <div className="w-full">
      <div className="relative aspect-[5/6] max-w-sm mx-auto bg-gradient-to-b from-sky-950/40 to-sky-900/20 rounded-md border border-accent/20 p-2">
        <div className="grid w-full h-full gap-1" style={{ gridTemplateColumns: "repeat(5, 1fr)", gridTemplateRows: "repeat(6, 1fr)" }}>
          {REGIONS.map(r => {
            const [c, row, cs, rs] = r.grid.split(" ").map(Number);
            const val = data[r.code];
            return (
              <button
                key={r.code}
                onClick={() => onSelect?.(r.code, r.name, val)}
                title={`${r.name}: ${val}%`}
                style={{
                  gridColumn: `${c} / span ${cs}`,
                  gridRow: `${row} / span ${rs}`,
                  background: fillFor(val),
                }}
                className="rounded border border-background/40 hover:brightness-110 transition-all p-1 text-[8px] sm:text-[10px] font-bold text-background/90 uppercase tracking-tight flex flex-col items-center justify-center leading-tight"
              >
                <span className="drop-shadow">{r.name}</span>
                <span className="text-[9px] sm:text-xs font-black">{val}%</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-center gap-3 mt-2 text-[10px] text-muted-foreground flex-wrap">
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--success))" }} /> 60+</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--accent))" }} /> 45–59</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--destructive) / 0.6)" }} /> 30–44</span>
        <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(var(--destructive))" }} /> &lt;30</span>
      </div>
    </div>
  );
};

export { REGIONS as UK_REGIONS_MAP };
