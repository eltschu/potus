import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BarChart3 } from "lucide-react";
import type { DeptConfig } from "@/lib/departments";

function fmt(k: string, v: any): string {
  if (typeof v !== "number") return String(v);
  if (k.includes("rate") || k.includes("inflation") || k.includes("growth") || k.includes("unemployment")) return `${v.toFixed(2)}%`;
  if (k === "national_debt_trillion") return `$${v.toFixed(2)}T`;
  if (k === "life_expectancy") return `${v.toFixed(1)} yrs`;
  return String(Math.round(v * 100) / 100);
}

const Inner = ({ campaign, dept }: { campaign: any; dept: DeptConfig }) => {
  const dStats: Record<string, any> = campaign.dept_stats || {};
  const budget = campaign.dept_budget || {};
  const national = campaign.stats || {};
  const owned = dept.ownedStats.filter(k => national[k] !== undefined);

  return (
    <>
      <Card className="paper p-5">
        <div className="flex items-center gap-2 text-sm font-semibold mb-3">
          <BarChart3 className="w-4 h-4 text-accent" /> {dept.abbr} Dashboard
        </div>
        {budget.total_billion !== undefined && (
          <div className="mb-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Annual Budget</span>
              <span className="font-semibold">${budget.total_billion}B</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Spent this term</span>
              <span className="font-semibold">${(budget.spent_billion ?? 0).toFixed(1)}B</span>
            </div>
          </div>
        )}
        <dl className="grid sm:grid-cols-2 gap-x-3 gap-y-1 text-xs">
          {Object.entries(dStats).map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-border/30 py-1">
              <dt className="text-muted-foreground capitalize break-words pr-2">{k.replace(/_/g, " ")}</dt>
              <dd className="font-semibold">{fmt(k, v)}</dd>
            </div>
          ))}
          {owned.map(k => (
            <div key={k} className="flex justify-between border-b border-border/30 py-1">
              <dt className="text-muted-foreground capitalize break-words pr-2">{k.replace(/_/g, " ")}</dt>
              <dd className="font-semibold">{fmt(k, national[k])}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
};

export const SecDeptStats: any = Inner;
SecDeptStats.Dialog = ({ campaign, dept, onClose }: any) => (
  <Dialog open onOpenChange={onClose}>
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle className="serif text-2xl">{dept.short} — By the Numbers</DialogTitle></DialogHeader>
      <Inner campaign={campaign} dept={dept} />
    </DialogContent>
  </Dialog>
);
