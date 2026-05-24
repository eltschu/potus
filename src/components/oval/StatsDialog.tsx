import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";

export const StatsDialog = ({ campaign, onClose }: any) => {
  const s = campaign.stats || {};
  const c = campaign.congress || {};
  const groups = [
    { title: "Economy", items: [
      ["GDP growth", `${(s.gdp_growth ?? 2.1).toFixed(2)}%`],
      ["Unemployment", `${(s.unemployment ?? 4).toFixed(2)}%`],
      ["Inflation (CPI)", `${(s.inflation ?? 3).toFixed(2)}%`],
      ["National debt", `$${(s.national_debt_trillion ?? 34.5).toFixed(2)}T`],
      ["Consumer confidence", Math.round(s.consumer_confidence ?? 65)],
      ["Markets (cumulative)", `${(s.market_index ?? 0) >= 0 ? "+" : ""}${(s.market_index ?? 0).toFixed(2)}%`],
    ]},
    { title: "Politics", items: [
      ["Approval rating", `${Math.round(campaign.approval)}%`],
      ["Party stability", `${Math.round(campaign.party_stability ?? 70)}%`],
      ["House support", `${Math.round(s.house_support ?? 215)} / 435`],
      ["Senate support", `${Math.round(s.senate_support ?? 50)} / 100`],
    ]},
    { title: "Congress (baseline)", items: Object.entries(c).map(([k, v]) => [k.replace(/_/g, " "), v as any]) },
  ];

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="serif text-2xl">By the Numbers</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {groups.map(g => (
            <Card key={g.title} className="paper p-4">
              <h3 className="serif font-bold mb-3">{g.title}</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {g.items.map(([k, v]) => (
                  <div key={k as string} className="flex justify-between border-b border-border/50 py-1">
                    <dt className="text-muted-foreground capitalize">{k as string}</dt>
                    <dd className="font-semibold">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};
