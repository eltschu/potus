import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Megaphone, Mic } from "lucide-react";

export const StatementChoiceDialog = ({ onPick, onClose, country }: any) => {
  const isUK = country === "UK";
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-xl p-0 overflow-y-auto border-2 border-accent/30">
        <DialogTitle className="sr-only">Speak to the nation</DialogTitle>
        <div className="bg-gradient-presidential text-primary-foreground px-6 py-4">
          <h2 className="serif text-xl font-bold">Speak to the Nation</h2>
          <p className="text-xs text-primary-foreground/70 mt-0.5">Choose how you want to deliver your message.</p>
        </div>
        <div className="p-5 grid sm:grid-cols-2 gap-3 bg-background">
          <button
            onClick={() => onPick("statement")}
            className="text-left paper p-5 rounded-md border-2 border-transparent hover:border-accent hover:shadow-presidential transition-all hover:-translate-y-0.5 group"
          >
            <Megaphone className="w-8 h-8 text-accent mb-2 group-hover:scale-110 transition-transform" />
            <div className="serif text-lg font-bold mb-1">Official Statement</div>
            <p className="text-xs text-muted-foreground">
              A written {isUK ? "Downing Street" : "White House"} release. Controlled, on-message, no questions.
            </p>
          </button>
          <button
            onClick={() => onPick("press_conference")}
            className="text-left paper p-5 rounded-md border-2 border-transparent hover:border-accent hover:shadow-presidential transition-all hover:-translate-y-0.5 group relative"
          >
            <span className="absolute top-2 right-2 text-[9px] font-bold uppercase tracking-widest bg-rose-500/90 text-white px-1.5 py-0.5 rounded">LIVE</span>
            <Mic className="w-8 h-8 text-accent mb-2 group-hover:scale-110 transition-transform" />
            <div className="serif text-lg font-bold mb-1">Press Conference</div>
            <p className="text-xs text-muted-foreground">
              Step to the podium. 3 questions from the press corps. 30 seconds each. High risk, high reward.
            </p>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
