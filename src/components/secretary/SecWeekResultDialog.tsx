import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { DeptConfig } from "@/lib/departments";

export const SecWeekResultDialog = ({ result, week, campaign, dept, onClose }: any) => {
  if (!result) return null;
  const yourImpact = result.your_impact || {};
  const stat = result.stat_deltas || {};
  const presReact = result.potus_reaction;
  const compliance = result.compliance_score;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="serif text-2xl">
            Week {week} — {dept.abbr} Recap
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="you" className="mt-2">
          <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="you">Your Week</TabsTrigger>
            <TabsTrigger value="potus">From the Oval</TabsTrigger>
            <TabsTrigger value="impact">Stat Impact</TabsTrigger>
            <TabsTrigger value="national">National</TabsTrigger>
          </TabsList>

          <TabsContent value="you" className="space-y-3">
            <Card className="paper p-4">
              <h3 className="serif font-bold mb-2">What you did this week</h3>
              <p className="text-sm whitespace-pre-wrap">{yourImpact.summary || result.summary || "A quiet week at the department."}</p>
            </Card>
            {Array.isArray(yourImpact.actions) && yourImpact.actions.length > 0 && (
              <Card className="paper p-4">
                <h3 className="serif font-bold mb-2">Actions logged</h3>
                <ul className="space-y-1 text-sm">
                  {yourImpact.actions.map((a: string, i: number) => <li key={i}>• {a}</li>)}
                </ul>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="potus" className="space-y-3">
            <Card className="paper p-4 border-l-4 border-accent">
              <h3 className="serif font-bold mb-2">President {campaign.president_name}'s reaction</h3>
              <p className="text-sm italic whitespace-pre-wrap">{presReact || "The Oval offered no comment this week."}</p>
              {compliance !== undefined && (
                <div className="mt-3 text-xs flex justify-between border-t pt-2">
                  <span className="text-muted-foreground">Presidential assessment</span>
                  <span className={`font-bold ${compliance >= 70 ? "text-accent" : compliance >= 40 ? "text-foreground" : "text-destructive"}`}>{compliance >= 70 ? "On track" : compliance >= 40 ? "Follow-up required" : "Expectations unmet"}</span>
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="impact" className="space-y-3">
            <Card className="paper p-4">
              <h3 className="serif font-bold mb-2">Your impact on stats this week</h3>
              <p className="text-xs text-muted-foreground mb-3">Only what your department moved. The president's actions are tracked separately.</p>
              {Object.keys(yourImpact.stat_changes || {}).length === 0 ? (
                <p className="text-sm text-muted-foreground">No measurable shifts attributable to your office this week.</p>
              ) : (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  {Object.entries(yourImpact.stat_changes || {}).map(([k, v]: any) => (
                    <div key={k} className="flex justify-between border-b border-border/40 py-1">
                      <dt className="text-muted-foreground capitalize truncate">{k.replace(/_/g, " ")}</dt>
                      <dd className={`font-bold ${v > 0 ? "text-accent" : v < 0 ? "text-destructive" : ""}`}>{v > 0 ? "+" : ""}{Number(v).toFixed(2)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="national" className="space-y-3">
            <Card className="paper p-4">
              <h3 className="serif font-bold mb-2">National recap</h3>
              <p className="text-sm whitespace-pre-wrap">{result.summary || "—"}</p>
              {Array.isArray(result.headlines) && result.headlines.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm border-t pt-3">
                  {result.headlines.map((h: any, i: number) => (
                    <li key={i}>📰 <span className="font-semibold">{h.outlet || h.source || "Press"}:</span> {h.title || h.headline}</li>
                  ))}
                </ul>
              )}
              {Object.keys(stat).length > 0 && (
                <div className="mt-3 border-t pt-3">
                  <div className="text-xs font-semibold mb-1">National stat shifts (POTUS + cabinet combined)</div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    {Object.entries(stat).map(([k, v]: any) => (
                      <div key={k} className="flex justify-between"><dt className="text-muted-foreground">{k}</dt><dd className={v > 0 ? "text-accent" : v < 0 ? "text-destructive" : ""}>{v > 0 ? "+" : ""}{Number(v).toFixed(2)}</dd></div>
                    ))}
                  </dl>
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end mt-4">
          <Button onClick={onClose}>Continue</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
