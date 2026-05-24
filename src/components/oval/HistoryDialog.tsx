import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

export const HistoryDialog = ({ campaign, onClose }: any) => {
  const [weeks, setWeeks] = useState<any[]>([]);
  useEffect(() => {
    supabase.from("week_results").select("*").eq("campaign_id", campaign.id)
      .order("week", { ascending: false })
      .then(({ data }) => setWeeks(data || []));
  }, [campaign.id]);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="serif text-2xl">Presidential Archive</DialogTitle></DialogHeader>
        {weeks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No completed weeks yet. Make decisions and advance time.</p>
        ) : (
          <div className="space-y-3">
            {weeks.map(w => {
              const grade = w.score >= 85 ? "A" : w.score >= 70 ? "B" : w.score >= 55 ? "C" : w.score >= 40 ? "D" : "F";
              return (
                <Card key={w.id} className="paper p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="serif font-bold">Week {w.week}</span>
                    <span className="serif text-2xl font-black text-accent">{grade} <span className="text-sm text-muted-foreground font-normal">{w.score}</span></span>
                  </div>
                  <p className="text-sm leading-relaxed">{w.summary}</p>
                </Card>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
