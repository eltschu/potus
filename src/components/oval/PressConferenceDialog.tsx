import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import { Loader2, Mic, Radio, Clock, MessageSquare, Sparkles } from "lucide-react";
import { toast } from "sonner";

type QA = { reporter_name: string; outlet: string; tone: "friendly"|"neutral"|"pointed"; question: string; answer?: string };
type Reaction = { voter_label: string; sentiment: "positive"|"mixed"|"negative"; quote: string };
type Phase = "loading" | "live" | "wrapping" | "results";

const TIMER_SEC = 30;

export const PressConferenceDialog = ({ campaign, onClose, onSaved }: any) => {
  const [phase, setPhase] = useState<Phase>("loading");
  const [questions, setQuestions] = useState<QA[]>([]);
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(TIMER_SEC);
  const [wrap, setWrap] = useState("");
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [delta, setDelta] = useState(0);
  const tickRef = useRef<any>(null);
  const isUK = campaign.country === "UK";

  // Load questions on mount
  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "press_conference_questions", campaign_id: campaign.id },
      });
      if (error || !data?.questions?.length) {
        toast.error("Press corps couldn't assemble. Try again.");
        onClose();
        return;
      }
      setQuestions(data.questions);
      setPhase("live");
    })();
  }, []);

  // Per-question timer
  useEffect(() => {
    if (phase !== "live") return;
    setTimeLeft(TIMER_SEC);
    setAnswer("");
    clearInterval(tickRef.current);
    tickRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(tickRef.current); submitAnswer(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(tickRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, phase]);

  const submitAnswer = (autoTimeout = false) => {
    clearInterval(tickRef.current);
    const final = autoTimeout && !answer.trim() ? "" : answer.trim();
    setQuestions(qs => qs.map((q, i) => i === idx ? { ...q, answer: final } : q));
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
    } else {
      finalize(questions.map((q, i) => i === idx ? { ...q, answer: final } : q));
    }
  };

  const finalize = async (transcript: QA[]) => {
    setPhase("wrapping");
    const { data, error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "press_conference_react", campaign_id: campaign.id, transcript },
    });
    if (error || !data) {
      toast.error("Reactions failed to come in.");
      onClose();
      return;
    }
    setWrap(data.wrap || "");
    setReactions(data.reactions || []);
    setDelta(data.approval_delta || 0);
    // Persist as a decision so it shows in queue/archive
    await supabase.from("decisions").insert({
      campaign_id: campaign.id, week: campaign.current_week, kind: "press_conference",
      title: `Press Conference — Week ${campaign.current_week}`,
      details: `${transcript.length} questions. Approval ${data.approval_delta >= 0 ? "+" : ""}${data.approval_delta}.`,
      payload: { transcript, wrap: data.wrap, reactions: data.reactions, approval_delta: data.approval_delta },
    });
    setPhase("results");
  };

  const cur = questions[idx];
  const toneColor = (t: string) =>
    t === "friendly" ? "bg-emerald-600" : t === "pointed" ? "bg-rose-600" : "bg-slate-500";
  const sentColor = (s: string) =>
    s === "positive" ? "border-emerald-500/60 bg-emerald-500/5"
    : s === "negative" ? "border-rose-500/60 bg-rose-500/5"
    : "border-amber-500/60 bg-amber-500/5";

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl p-0 bg-[#0c1220] border border-accent/30 overflow-hidden text-slate-100">
        {/* Briefing room header */}
        <div className="relative bg-gradient-to-b from-[#0a0f1c] to-[#111a2e] px-6 py-4 border-b border-accent/20">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent" />
          <div className="flex items-center gap-3">
            <PresidentialSeal className="w-10 h-10" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-rose-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" /> LIVE
                </span>
                <span className="text-[10px] uppercase tracking-widest text-slate-400">
                  {isUK ? "No. 10 · Briefing Room" : "James S. Brady Press Briefing Room"}
                </span>
              </div>
              <h2 className="serif text-xl font-bold text-white">Presidential Press Conference</h2>
            </div>
            {phase === "live" && (
              <div className="text-right shrink-0">
                <div className={`serif text-3xl font-bold ${timeLeft <= 10 ? "text-rose-400 animate-pulse" : "text-accent"}`}>
                  {timeLeft}s
                </div>
                <div className="text-[10px] uppercase tracking-widest text-slate-400">Question {idx+1}/{questions.length}</div>
              </div>
            )}
          </div>
        </div>

        {/* Loading */}
        {phase === "loading" && (
          <div className="p-16 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
            <div className="text-sm">Press corps is filing in…</div>
          </div>
        )}

        {/* Live */}
        {phase === "live" && cur && (
          <div className="p-6 space-y-5 animate-fade-in">
            <Progress value={(timeLeft / TIMER_SEC) * 100} className="h-1.5 bg-slate-800" />

            {/* Answered (mini history) */}
            {idx > 0 && (
              <div className="space-y-1">
                {questions.slice(0, idx).map((q, i) => (
                  <div key={i} className="text-[11px] text-slate-500 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent/60" />
                    <span className="truncate">Q{i+1} · {q.outlet} — answered</span>
                  </div>
                ))}
              </div>
            )}

            {/* Current Q */}
            <div className="paper-dark rounded-lg border border-accent/20 bg-[#0f1828] p-5 shadow-lg animate-scale-in">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-2 h-2 rounded-full ${toneColor(cur.tone)}`} />
                <div className="text-[11px] uppercase tracking-widest text-slate-400">
                  <span className="text-slate-200 font-semibold">{cur.reporter_name}</span> · {cur.outlet} · {cur.tone}
                </div>
              </div>
              <div className="serif text-lg leading-snug text-white flex gap-3">
                <Mic className="w-5 h-5 text-accent shrink-0 mt-1" />
                <p>"{cur.question}"</p>
              </div>
            </div>

            {/* Answer box */}
            <div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-slate-400 mb-2">
                <MessageSquare className="w-3.5 h-3.5" /> Your response — {TIMER_SEC} seconds at the podium
              </div>
              <Textarea
                autoFocus
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Step up to the podium…"
                rows={5}
                className="bg-[#0a1120] border-accent/20 text-slate-100 focus-visible:ring-accent/40 placeholder:text-slate-600"
              />
              <div className="mt-3 flex justify-between items-center">
                <div className="text-[11px] text-slate-500">
                  {answer.length === 0 ? "Silence will be noted as 'no comment.'" : `${answer.length} chars`}
                </div>
                <Button onClick={() => submitAnswer(false)} className="bg-accent text-accent-foreground hover:bg-accent/90">
                  {idx + 1 < questions.length ? "Next question →" : "End conference"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Wrapping */}
        {phase === "wrapping" && (
          <div className="p-12 flex flex-col items-center gap-3 text-slate-400 animate-fade-in">
            <Radio className="w-8 h-8 text-accent animate-pulse" />
            <div className="text-sm">Networks are cutting to analysis…</div>
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        )}

        {/* Results */}
        {phase === "results" && (
          <div className="p-6 space-y-5 animate-fade-in max-h-[70vh] overflow-y-auto">
            {/* Anchor wrap */}
            <div className="bg-[#0f1828] border border-accent/20 rounded-lg p-4">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-400 mb-2">
                <Radio className="w-3.5 h-3.5 text-accent" /> Network Wrap
              </div>
              <p className="serif text-sm leading-relaxed text-slate-200">{wrap}</p>
            </div>

            {/* Approval delta */}
            <div className={`flex items-center justify-between rounded-lg border px-4 py-3 ${
              delta > 0 ? "border-emerald-500/40 bg-emerald-500/5"
              : delta < 0 ? "border-rose-500/40 bg-rose-500/5"
              : "border-slate-600/40 bg-slate-500/5"
            }`}>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                <span className="text-sm font-semibold">Approval impact</span>
              </div>
              <span className={`serif text-2xl font-bold ${delta > 0 ? "text-emerald-400" : delta < 0 ? "text-rose-400" : "text-slate-300"}`}>
                {delta > 0 ? "+" : ""}{delta}%
              </span>
            </div>

            {/* Reactions */}
            <div>
              <div className="text-[10px] uppercase tracking-widest text-slate-400 mb-2">Voter Reactions</div>
              <div className="grid gap-2">
                {reactions.map((r, i) => (
                  <div key={i} className={`rounded-lg border px-4 py-3 ${sentColor(r.sentiment)} animate-fade-in`} style={{ animationDelay: `${i * 80}ms` }}>
                    <div className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold mb-1">{r.voter_label}</div>
                    <p className="text-sm italic text-slate-100">"{r.quote}"</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => { onSaved?.(); onClose(); }} className="bg-accent text-accent-foreground hover:bg-accent/90">
                Leave the briefing room
              </Button>
            </div>
          </div>
        )}

        {phase === "live" && (
          <div className="px-6 pb-4 flex justify-between border-t border-slate-800 pt-3">
            <Button variant="ghost" onClick={onClose} className="text-slate-400 hover:text-slate-200">Walk out</Button>
            <div className="flex items-center gap-2 text-[11px] text-slate-500"><Clock className="w-3 h-3" /> 30s per question · once per week</div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
