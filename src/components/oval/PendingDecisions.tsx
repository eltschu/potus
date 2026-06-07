import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, FileText, Megaphone, Twitter, Mic } from "lucide-react";

const ICONS: Record<string, any> = { policy: FileText, statement: Megaphone, tweet: Twitter, press_conference: Mic };

export const PendingDecisions = ({ decisions, onChange }: any) => {
  if (!decisions?.length) return null;
  return (
    <Card className="paper p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3 font-semibold">Queued this week</div>
      <ul className="space-y-2">
        {decisions.map((d: any) => {
          const Icon = ICONS[d.kind] || FileText;
          return (
            <li key={d.id} className="flex items-start gap-3 p-3 rounded bg-secondary/40">
              <Icon className="w-4 h-4 mt-1 text-accent shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm">{d.title}</div>
                {d.details && <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{d.details}</div>}
                <div className="text-[10px] uppercase tracking-wider opacity-60 mt-1">{d.kind}</div>
              </div>
              <Button size="icon" variant="ghost" onClick={async () => {
                await supabase.from("decisions").delete().eq("id", d.id);
                onChange();
              }}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};
