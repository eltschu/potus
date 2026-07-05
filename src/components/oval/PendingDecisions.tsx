import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, FileText, Megaphone, Twitter, Mic, ListChecks } from "lucide-react";

const META: Record<string, { icon: any; tint: string; label: string }> = {
  policy:           { icon: FileText,   tint: "from-[hsl(220_85%_45%)] to-[hsl(220_85%_25%)]", label: "Policy" },
  statement:        { icon: Megaphone,  tint: "from-[hsl(0_75%_50%)] to-[hsl(0_75%_30%)]",     label: "Statement" },
  tweet:            { icon: Twitter,    tint: "from-[hsl(200_90%_50%)] to-[hsl(200_90%_30%)]", label: "Post" },
  press_conference: { icon: Mic,        tint: "from-[hsl(42_90%_50%)] to-[hsl(42_90%_30%)]",   label: "Press" },
};

export const PendingDecisions = ({ decisions, onChange }: any) => {
  if (!decisions?.length) return null;
  return (
    <Card className="paper p-5 relative overflow-hidden border-accent/30 animate-fade-in">
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent" />
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-accent/15 flex items-center justify-center">
            <ListChecks className="w-4 h-4 text-accent" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-bold leading-none">Queued this week</div>
            <div className="text-sm font-black serif mt-0.5">{decisions.length} action{decisions.length === 1 ? "" : "s"} ready</div>
          </div>
        </div>
        <span className="text-[10px] px-2 py-1 rounded-full bg-accent/10 text-accent font-bold uppercase tracking-wider">Pending</span>
      </div>
      <ul className="space-y-2">
        {decisions.map((d: any, i: number) => {
          const m = META[d.kind] || META.policy;
          const Icon = m.icon;
          return (
            <li
              key={d.id}
              className="group flex items-start gap-3 p-3 rounded-lg bg-secondary/40 hover:bg-secondary/70 border border-border/50 hover:border-accent/40 transition-all animate-fade-in"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <div className={`w-9 h-9 rounded-md bg-gradient-to-br ${m.tint} flex items-center justify-center shadow-sm shrink-0`}>
                <Icon className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground">{m.label}</span>
                  <span className="text-[9px] text-muted-foreground/60">·</span>
                  <span className="text-[9px] text-muted-foreground/80">#{i + 1}</span>
                </div>
                <div className="font-semibold text-sm leading-snug">{d.title}</div>
                {d.details && <div className="text-xs text-muted-foreground line-clamp-2 mt-1">{d.details}</div>}
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 hover:bg-destructive/15 hover:text-destructive"
                onClick={async () => {
                  await supabase.from("decisions").delete().eq("id", d.id);
                  onChange();
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};
