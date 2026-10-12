import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { FileText, Gavel } from "lucide-react";

export const PolicyChoiceDialog = ({ onPick, onClose, country }: any) => {
  const isUK = country === "UK";
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-xl p-0 overflow-y-auto border-2 border-accent/30">
        <DialogTitle className="sr-only">Issue policy</DialogTitle>
        <div className="bg-gradient-presidential text-primary-foreground px-6 py-4">
          <h2 className="serif text-xl font-bold">Issue Policy</h2>
          <p className="text-xs text-primary-foreground/70 mt-0.5">Sign legislation passed by {isUK ? "Parliament" : "Congress"}, or issue an executive order.</p>
        </div>
        <div className="p-5 grid sm:grid-cols-2 gap-3 bg-background">
          <button
            onClick={() => onPick("sign_laws")}
            className="text-left paper p-5 rounded-md border-2 border-transparent hover:border-accent hover:shadow-presidential transition-all hover:-translate-y-0.5 group"
          >
            <Gavel className="w-8 h-8 text-accent mb-2 group-hover:scale-110 transition-transform" />
            <div className="serif text-lg font-bold mb-1">Sign Laws</div>
            <p className="text-xs text-muted-foreground">
              Review the bill on your desk this week. Sign it into law or veto it.
            </p>
          </button>
          <button
            onClick={() => onPick("issue_order")}
            className="text-left paper p-5 rounded-md border-2 border-transparent hover:border-accent hover:shadow-presidential transition-all hover:-translate-y-0.5 group"
          >
            <FileText className="w-8 h-8 text-accent mb-2 group-hover:scale-110 transition-transform" />
            <div className="serif text-lg font-bold mb-1">Issue Executive Order</div>
            <p className="text-xs text-muted-foreground">
              Act by your own authority. No {isUK ? "Parliament" : "Congress"} required.
            </p>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
