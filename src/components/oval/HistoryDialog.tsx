import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, FolderOpen, Lock, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CareerArticleDialog } from "./CareerArticleDialog";

export const HistoryDialog = ({ campaign, onClose }: any) => {
  const [weeks, setWeeks] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [articleOpen, setArticleOpen] = useState(false);
  useEffect(() => {
    supabase.from("week_results").select("*").eq("campaign_id", campaign.id)
      .order("week", { ascending: false })
      .then(({ data }) => setWeeks(data || []));
    if (campaign.mode === "secretary") supabase.from("potus_agendas").select("week,potus_reaction").eq("campaign_id", campaign.id).not("potus_reaction", "is", null).order("week", { ascending: false }).then(({ data }) => setReviews(data || []));
  }, [campaign.id]);

  const L = campaign.country === "UK" || campaign.country === "GB" ? { code: "UK" } : { code: "US" };
  if (articleOpen) return <CareerArticleDialog campaign={campaign} onClose={() => setArticleOpen(false)} />;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto p-0 bg-[hsl(38,22%,90%)] border-2 border-[hsl(38,18%,70%)]">
        {/* Archive Header */}
        <div className="bg-[hsl(220,35%,14%)] text-[hsl(38,28%,92%)] p-5 border-b-4 border-[hsl(42,75%,48%)]">
          <div className="flex flex-wrap items-center gap-3 pr-9">
            <div className="w-12 h-12 rounded bg-[hsl(38,28%,85%)] flex items-center justify-center shrink-0">
              <FolderOpen className="w-6 h-6 text-[hsl(220,35%,14%)]" />
            </div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="serif text-xl text-[hsl(38,28%,92%)]">
                {L.code === "UK" ? "No. 10 Records Archive" : "Presidential Records Archive"}
              </DialogTitle>
              <p className="text-xs text-[hsl(38,28%,92%)]/60 mt-0.5">
                {L.code === "UK" ? "Cabinet Office · Declassified Weekly Records" : "National Archives · Declassified Weekly Records"}
              </p>
            </div>
            <div className="ml-auto text-right shrink-0 w-full sm:w-auto">
              <div className="text-[10px] uppercase tracking-wider text-[hsl(38,28%,92%)]/50">Term</div>
              <div className="serif text-lg font-bold text-[hsl(42,75%,48%)]">{campaign.term_number}</div>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {campaign.game_status !== "active" && <Button variant="outline" onClick={() => setArticleOpen(true)}>Read career biography</Button>}
          {weeks.length === 0 ? (
            <div className="text-center py-10">
              <Lock className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No completed weeks on file. Records are sealed pending action.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {weeks.map((w, idx) => {
                const grade = w.score >= 85 ? "A" : w.score >= 70 ? "B" : w.score >= 55 ? "C" : w.score >= 40 ? "D" : "F";
                const gradeColor = w.score >= 70 ? "text-[hsl(145,45%,32%)]" : w.score >= 40 ? "text-[hsl(42,75%,48%)]" : "text-[hsl(358,70%,42%)]";
                const isLatest = idx === 0;

                return (
                  <div key={w.id} className="relative group">
                    {/* Manila folder tab */}
                    <div className="flex items-end">
                      <div className={`px-4 py-1.5 rounded-t-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isLatest ? "bg-[hsl(220,35%,18%)] text-[hsl(42,75%,48%)]" : "bg-[hsl(38,18%,75%)] text-[hsl(220,35%,14%)]"}`}>
                        <Calendar className="w-3 h-3" />
                        Week {w.week}
                        {isLatest && <span className="ml-1 text-[9px] bg-[hsl(42,75%,48%)] text-[hsl(220,35%,14%)] px-1.5 py-0 rounded">LATEST</span>}
                      </div>
                      <div className="flex-1 border-b border-[hsl(38,18%,75%)]" />
                    </div>

                    {/* Document card inside folder */}
                    <div className="bg-[hsl(38,28%,98%)] border border-[hsl(38,18%,80%)] border-t-0 rounded-b-md rounded-tr-md p-4 shadow-sm relative overflow-hidden">
                      {/* Official stamp watermark */}
                      <div className="absolute top-2 right-3 opacity-[0.07] rotate-[-12deg] pointer-events-none select-none">
                        <div className="border-2 border-[hsl(220,35%,14%)] rounded px-2 py-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-center">Declassified</div>
                          <div className="text-[8px] text-center">Term {campaign.term_number} · Week {w.week}</div>
                        </div>
                      </div>

                      <div className="flex flex-col-reverse sm:flex-row items-start justify-between gap-4 relative">
                        <div className="flex-1 min-w-0">
                          {/* File header */}
                          <div className="flex items-center gap-2 mb-2">
                            <Eye className="w-3.5 h-3.5 text-muted-foreground/50" />
                            <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
                              Weekly Intelligence Brief · Record #{String(w.week).padStart(3, '0')}-T{campaign.term_number}
                            </span>
                          </div>

                          <p className="text-sm leading-relaxed text-foreground">{w.summary}</p>

                          {/* Footer metadata */}
                          <div className="flex flex-wrap items-center gap-3 mt-3 pt-2 border-t border-dashed border-[hsl(38,18%,80%)]">
                            <span className="text-[10px] text-muted-foreground/60">
                              Filed Week {w.week}
                            </span>
                            <span className="text-muted-foreground/30">|</span>
                            <span className="text-[10px] text-muted-foreground/60">
                              Term {campaign.term_number}
                            </span>
                            <span className="text-muted-foreground/30">|</span>
                            <span className="text-[10px] text-muted-foreground/60">
                              Classification: PUBLIC
                            </span>
                          </div>
                        </div>

                        {/* Grade badge */}
                        {campaign.mode !== "secretary" && <div className="shrink-0 text-center bg-[hsl(38,22%,94%)] border border-[hsl(38,18%,80%)] rounded px-3 py-2 min-w-[60px]">
                          <div className={`serif text-2xl font-black ${gradeColor}`}>{grade}</div>
                          <div className="text-[10px] text-muted-foreground">{w.score}/100</div>
                        </div>}
                      </div>
                      {campaign.mode === "secretary" && reviews.find(r => r.week === w.week)?.potus_reaction && <section className="mt-4 border-t pt-3 text-sm text-[hsl(220,35%,14%)]"><h3 className="font-semibold mb-2">Presidential departmental review</h3><p className="whitespace-pre-wrap italic">{reviews.find(r => r.week === w.week).potus_reaction}</p></section>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Archive footer */}
        <div className="bg-[hsl(38,22%,90%)] border-t border-[hsl(38,18%,75%)] px-5 py-3 flex items-center justify-between text-[10px] text-muted-foreground/60">
          <span>{L.code === "UK" ? "Crown Copyright · National Archives" : "National Archives and Records Administration"}</span>
          <span>{weeks.length} record{weeks.length !== 1 ? "s" : ""} on file</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};
