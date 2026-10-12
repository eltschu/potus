import { Button } from "@/components/ui/button";
import { approvalValue, approvalFill } from "@/lib/approval-map";
import { ApprovalLegend } from "./ApprovalLegend";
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

export const UKRegionMap = ({ stateApproval, fallbackApproval, onSelect }: {
  stateApproval: Record<string, number>;
  fallbackApproval?: number;
  onSelect?: (code: string, name: string, value: number) => void;
}) => {
  return (
    <div className="w-full">
      <div className="relative aspect-[5/6] max-w-sm mx-auto bg-secondary/30 rounded-md p-2">
        <div className="grid w-full h-full gap-1" style={{ gridTemplateColumns: "repeat(5, 1fr)", gridTemplateRows: "repeat(6, 1fr)" }}>
          {REGIONS.map(r => {
            const [c, row, cs, rs] = r.grid.split(" ").map(Number);
            const val = approvalValue(stateApproval, r.code, r.name, fallbackApproval);
            return (
              <Button variant="ghost"
                key={r.code}
                onClick={() => { if (val !== undefined) onSelect?.(r.code, r.name, val); }}
                title={`${r.name}: ${val === undefined ? "—" : `${val}%`}`}
                style={{
                  gridColumn: `${c} / span ${cs}`,
                  gridRow: `${row} / span ${rs}`,
                  background: approvalFill(val),
                }}
                className="rounded border border-background/40 hover:brightness-110 transition-all p-1 text-[8px] sm:text-[10px] font-bold text-foreground whitespace-normal flex flex-col items-center justify-center leading-tight"
              >
                <span className="drop-shadow">{r.name}</span>
                <span className="text-[9px] sm:text-xs font-black">{val === undefined ? "—" : `${val}%`}</span>
              </Button>
            );
          })}
        </div>
      </div>
      <ApprovalLegend />
    </div>
  );
};

export { REGIONS as UK_REGIONS_MAP };
