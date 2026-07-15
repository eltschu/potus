import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Landmark, Volume2, Zap, Feather, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// UK-EXCLUSIVE feature: Prime Minister's Questions.
// Weekly, up-close parliamentary theatre. Player picks 1 of 3 responses per
// question. Answers apply live effects to approval, commons support and
// party stability.

interface PMQOption {
  kind: "statesman" | "attack" | "deflect";
  text: string;
  approval_delta: number;
  commons_support_delta: number;
  party_stability_delta: number;
}
interface PMQuestion {
  asker: string;
  role: string;
  question: string;
  options: PMQOption[];
}

export function PMQsDialog({ campaign, onClose, onChange }: { campaign: any; onClose: () => void; onChange?: () => void }) {
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<PMQuestion[]>([]);
  const [picked, setPicked] = useState<(PMQOption | null)[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<null | { approval_delta: number; commons_delta: number; party_delta: number }>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke("potus-ai", {
          body: { action: "uk_pmqs", campaign_id: campaign.id },
        });
        if (error) throw error;
        const qs: PMQuestion[] = data?.session?.questions || [];
        setQuestions(qs);
        setPicked(qs.map(() => null));
      } catch (e: any) {
        toast.error("The Speaker suspended the session", { description: e?.message || "Couldn't load PMQs." });
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.id]);

  const allPicked = picked.length > 0 && picked.every((p) => !!p);

  async function submit() {
    if (!allPicked) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "uk_pmqs_answer", campaign_id: campaign.id, answers: picked },
      });
      if (error) throw error;
      setDone({
        approval_delta: data?.approval_delta || 0,
        commons_delta: data?.commons_delta || 0,
        party_delta: data?.party_delta || 0,
      });
      onChange?.();
    } catch (e: any) {
      toast.error("Answer refused by the Chair", { description: e?.message || "Try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 gap-0 border border-accent/30">
        <div className="relative overflow-hidden px-6 pt-6 pb-5 bg-gradient-to-br from-[hsl(0_65%_22%)] via-[hsl(30_55%_28%)] to-[hsl(40_60%_35%)]">
          <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_20%_30%,hsl(var(--accent)/0.5),transparent_55%)]" />
          <DialogHeader className="relative">
            <DialogTitle className="serif text-2xl flex items-center gap-3 text-white">
              <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-accent shadow-[0_0_20px_hsl(var(--accent)/0.7)]">
                <Landmark className="w-6 h-6 text-accent-foreground" />
              </div>
              <div>
                <div className="leading-tight">Prime Minister's Questions</div>
                <div className="text-[11px] font-normal uppercase tracking-[0.25em] text-white/70 mt-1 not-italic">
                  House of Commons · Wednesday · Order! Order!
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>
          <div className="relative flex flex-wrap gap-2 mt-4 text-[10px] uppercase tracking-widest text-white/80">
            <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/20">UK Exclusive</span>
            <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/20">Commons {campaign.house_support ?? 320}/650</span>
            <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/20">Approval {Math.round(campaign.approval || 50)}%</span>
          </div>
        </div>

        <div className="px-6 pb-6 pt-4 space-y-4">
          {loading ? (
            <div className="py-16 text-center text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
              Whips assembling MPs, Speaker taking the Chair…
            </div>
          ) : done ? (
            <div className="paper p-5 rounded-md border border-border animate-fade-in">
              <div className="serif text-xl font-bold mb-2">Session concluded</div>
              <p className="text-sm text-muted-foreground mb-4">
                The Speaker has called order. The Government's benches have thinned. Fleet Street is drafting its verdict.
              </p>
              <div className="grid grid-cols-3 gap-3 text-center">
                <Stat label="Approval" v={done.approval_delta} suffix="pp" />
                <Stat label="Commons" v={done.commons_delta} suffix=" MPs" />
                <Stat label="Party" v={done.party_delta} suffix="pp" />
              </div>
              <Button onClick={onClose} className="w-full mt-4">Leave the Chamber</Button>
            </div>
          ) : (
            <>
              {questions.map((q, i) => (
                <div key={i} className="paper p-4 rounded-md border border-border">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Badge variant="secondary" className="text-[10px]">Q{i + 1}</Badge>
                    <div className="font-semibold text-sm">{q.asker}</div>
                    <div className="text-[11px] text-muted-foreground italic">{q.role}</div>
                  </div>
                  <p className="text-sm mb-3 leading-relaxed serif">
                    <Volume2 className="w-3.5 h-3.5 inline mr-1 text-muted-foreground" />
                    "{q.question}"
                  </p>
                  <div className="grid gap-2">
                    {q.options.map((opt, j) => {
                      const isPicked = picked[i]?.text === opt.text;
                      const Icon = opt.kind === "statesman" ? Shield : opt.kind === "attack" ? Zap : Feather;
                      const tone =
                        opt.kind === "statesman"
                          ? "border-sky-500/40 hover:border-sky-500"
                          : opt.kind === "attack"
                          ? "border-rose-500/40 hover:border-rose-500"
                          : "border-amber-500/40 hover:border-amber-500";
                      return (
                        <button
                          key={j}
                          onClick={() => {
                            const next = [...picked];
                            next[i] = opt;
                            setPicked(next);
                          }}
                          className={`text-left rounded-md border-2 p-3 transition-all ${tone} ${
                            isPicked ? "bg-accent/10 border-accent" : "bg-transparent"
                          }`}
                        >
                          <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-1">
                            <Icon className="w-3 h-3" /> {opt.kind}
                          </div>
                          <div className="text-sm">{opt.text}</div>
                          <div className="mt-2 flex gap-3 text-[10px] tabular-nums">
                            <span className={opt.approval_delta >= 0 ? "text-emerald-500" : "text-rose-500"}>
                              Appr {opt.approval_delta >= 0 ? "+" : ""}{opt.approval_delta}
                            </span>
                            <span className={opt.commons_support_delta >= 0 ? "text-emerald-500" : "text-rose-500"}>
                              Commons {opt.commons_support_delta >= 0 ? "+" : ""}{opt.commons_support_delta}
                            </span>
                            <span className={opt.party_stability_delta >= 0 ? "text-emerald-500" : "text-rose-500"}>
                              Party {opt.party_stability_delta >= 0 ? "+" : ""}{opt.party_stability_delta}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <Button disabled={!allPicked || submitting} onClick={submit} className="w-full">
                {submitting ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Recording answers…</>
                ) : allPicked ? "Sit down and let the Speaker call the next question" : "Pick a response for each question"}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, v, suffix }: { label: string; v: number; suffix?: string }) {
  const good = v > 0;
  const bad = v < 0;
  return (
    <div className="rounded-md border border-border p-2">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={`serif font-black text-2xl tabular-nums ${good ? "text-emerald-500" : bad ? "text-rose-500" : ""}`}>
        {v > 0 ? "+" : ""}{v}{suffix || ""}
      </div>
    </div>
  );
}
