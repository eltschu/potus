import { Card } from "@/components/ui/card";
import { ClipboardList, Crown } from "lucide-react";

export const SecAgendaCard = ({ campaign }: any) => {
  const a = campaign.weekly_agenda || {};
  const priorities: string[] = Array.isArray(a.priorities) ? a.priorities : [];
  const hasAgenda = a.directive || priorities.length > 0;

  if (!hasAgenda) {
    return (
      <Card className="paper p-5 border-l-4 border-accent/40">
        <div className="flex items-center gap-2 text-sm font-semibold mb-1">
          <ClipboardList className="w-4 h-4 text-accent" /> Awaiting first agenda from the President
        </div>
        <p className="text-xs text-muted-foreground">Advance one week to receive your first directive from the Oval Office.</p>
      </Card>
    );
  }

  return (
    <Card className="paper p-5 border-l-4 border-accent">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Crown className="w-4 h-4 text-accent" /> Weekly Agenda from the President
        </div>
        {a.tone && <span className="text-[10px] uppercase tracking-wider bg-accent/20 text-accent px-2 py-0.5 rounded">{a.tone}</span>}
      </div>
      {a.directive && <p className="text-sm italic mb-3 leading-relaxed">"{a.directive}"</p>}
      {priorities.length > 0 && (
        <ol className="space-y-1 text-sm">
          {priorities.map((p, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-accent font-bold">{i + 1}.</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
};
