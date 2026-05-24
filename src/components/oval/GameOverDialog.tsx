import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";

const COPY: Record<string, { title: string; tag: string; body: string }> = {
  impeached: { title: "IMPEACHED", tag: "Removed from office", body: "The House voted articles of impeachment. The Senate convicted. Your presidency ends in disgrace." },
  defeated: { title: "DEFEATED", tag: "Lost re-election", body: "The voters spoke. Your opponent gives the victory speech tonight. You return home to write your memoirs." },
  term_limited: { title: "TWO TERMS COMPLETE", tag: "Maximum service", body: "The 22nd Amendment ends your run. You depart with a legacy — for better or worse — for history to judge." },
  reelected: { title: "RE-ELECTED", tag: "Four more years", body: "The country gave you another mandate. The work continues." },
};

export const GameOverDialog = ({ status, election }: { status: string; election?: any }) => {
  const nav = useNavigate();
  const c = COPY[status] || COPY.defeated;
  return (
    <Dialog open>
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        <div className="presidential-bg p-6 text-primary-foreground text-center">
          <div className="text-xs uppercase tracking-[0.3em] text-accent">{c.tag}</div>
          <h1 className="serif text-5xl font-black mt-2">{c.title}</h1>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm leading-relaxed">{c.body}</p>
          {election && (
            <Card className="paper p-3 text-xs space-y-1">
              {typeof election.popular_vote_pct === "number" && <div>Popular vote: <span className="font-bold">{election.popular_vote_pct}%</span></div>}
              {typeof election.electoral_votes === "number" && <div>Electoral votes: <span className="font-bold">{election.electoral_votes}/538</span></div>}
              {election.opponent_name && <div>Opponent: {election.opponent_name} ({election.opponent_party})</div>}
              {election.summary && <p className="italic mt-2 text-muted-foreground">{election.summary}</p>}
            </Card>
          )}
          <Button onClick={() => nav("/")} className="w-full bg-gradient-gold text-accent-foreground">
            Return to Campaigns
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
