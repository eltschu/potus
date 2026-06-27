import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, Newspaper, BookOpen } from "lucide-react";
import { GlobalRankings } from "./GlobalRankings";
import { USStateMap } from "./USStateMap";

const STAT_LABELS: Record<string, string> = {
  approval: "Approval",
  party_stability: "Party stability",
  gdp_growth: "GDP growth",
  unemployment: "Unemployment",
  inflation: "Inflation",
  national_debt_trillion: "National debt ($T)",
  consumer_confidence: "Consumer confidence",
  market_index: "Market index %",
  house_support: "House support",
  senate_support: "Senate support",
};

// Three partisan in-game papers: liberal (blue), centrist (gray), right-wing (red).
type PaperRender = (headline: string, body: string, week: number) => JSX.Element;
type Paper = { key: "liberal" | "center" | "right"; name: string; render: PaperRender };

const PAPERS: Paper[] = [
  {
    key: "liberal",
    name: "Liberty Tribune",
    render: (headline, body, week) => (
      <article className="bg-white text-black border border-blue-900/30 shadow-md p-5 font-serif">
        <div className="text-center border-b-4 border-double border-blue-900 pb-3 mb-3">
          <div className="text-4xl sm:text-5xl font-black tracking-tight text-blue-900" style={{ fontFamily: "'Old English Text MT', 'UnifrakturMaguntia', Georgia, serif" }}>
            Liberty Tribune
          </div>
          <div className="flex justify-between text-[10px] uppercase tracking-widest mt-3 text-blue-900/70">
            <span>"Progress · Justice · The Common Good"</span>
            <span>Week {week} · Morning Edition</span>
            <span>$2.00</span>
          </div>
        </div>
        <h4 className="text-xl sm:text-2xl font-bold leading-tight">{headline}</h4>
        {body && <p className="text-sm leading-relaxed mt-2 text-black/80">{body}</p>}
        <div className="text-[10px] uppercase tracking-widest text-blue-900/60 mt-2">By the Tribune Editorial Desk</div>
      </article>
    ),
  },
  {
    key: "center",
    name: "The National Register",
    render: (headline, body, week) => (
      <article className="bg-[#fafafa] text-black border border-zinc-400 shadow-md p-5 font-serif">
        <div className="text-center border-b-2 border-zinc-700 pb-3 mb-3">
          <div className="text-3xl sm:text-4xl font-black tracking-tight text-zinc-800" style={{ fontFamily: "'Bodoni 72', 'Didot', Georgia, serif" }}>
            The National Register
          </div>
          <div className="text-[10px] italic tracking-wider mt-2 text-zinc-600">"The Record of Record"</div>
          <div className="flex justify-between text-[10px] uppercase tracking-widest mt-1 text-zinc-600">
            <span>Week {week}</span><span>National Edition</span><span>$2.50</span>
          </div>
        </div>
        <h4 className="text-xl sm:text-2xl font-bold leading-tight">{headline}</h4>
        {body && <p className="text-sm leading-relaxed mt-2 text-black/80">{body}</p>}
        <div className="text-[10px] uppercase tracking-widest text-zinc-600 mt-2">Staff Correspondent · Washington</div>
      </article>
    ),
  },
  {
    key: "right",
    name: "The Patriot Post",
    render: (headline, body, week) => (
      <article className="bg-white text-black border border-red-800/30 shadow-md overflow-hidden">
        <div className="bg-red-800 text-white px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-3xl sm:text-4xl font-black italic tracking-tight" style={{ fontFamily: "'Impact', 'Helvetica Neue', sans-serif" }}>
            THE PATRIOT POST
          </div>
          <div className="text-xs uppercase tracking-widest font-bold">★ Week {week} ★</div>
        </div>
        <div className="bg-blue-900 text-white px-4 py-1 text-[10px] uppercase tracking-widest font-extrabold">
          God · Country · Liberty
        </div>
        <div className="p-4">
          <h4 className="text-lg sm:text-xl font-black leading-tight uppercase">{headline}</h4>
          {body && <p className="text-sm leading-relaxed mt-2 text-black/80 normal-case font-serif">{body}</p>}
          <div className="text-[10px] uppercase tracking-widest text-red-800/70 mt-2 font-semibold">Patriot Post · Editorial Desk</div>
        </div>
      </article>
    ),
  },
];

export const WeekResultDialog = ({ result, week, election, rankings, onClose }: any) => {
  const [step, setStep] = useState(0);
  const score = result.score ?? 0;
  const grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  const stateApproval = result.state_approval || {};

  const { topStates, bottomStates } = useMemo(() => {
    const entries = Object.entries(stateApproval) as [string, number][];
    const sorted = [...entries].sort((a, b) => Number(b[1]) - Number(a[1]));
    return {
      topStates: sorted.slice(0, 3),
      bottomStates: sorted.slice(-3).reverse(),
    };
  }, [stateApproval]);

  const steps = [
    { icon: Newspaper, title: "Headlines" },
    { icon: BookOpen, title: "Recap, Map & Stats" },
  ];

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-5 border-b">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <DialogTitle className="serif text-2xl">Week {week} — Report Card</DialogTitle>
              <div className="flex items-center gap-2 mt-2">
                {steps.map((s, i) => (
                  <div key={i} className={`flex items-center gap-1.5 text-xs ${i === step ? "text-accent font-bold" : i < step ? "text-muted-foreground" : "text-muted-foreground/50"}`}>
                    <s.icon className="w-3.5 h-3.5" /> {s.title}
                    {i < steps.length - 1 && <span className="mx-1">→</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="text-right">
              <div className="text-5xl serif font-black text-accent">{grade}</div>
              <div className="text-xs text-muted-foreground">{score}/100</div>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {step === 0 && (() => {
            const raw: string[] = result.headlines || [];
            // AI may return papers_brief: [{slant, headline, body}] for the 3 partisan papers.
            const briefs: Array<{ slant?: string; headline?: string; body?: string }> = Array.isArray(result.papers_brief) ? result.papers_brief : [];
            const findBrief = (slant: Paper["key"]) => briefs.find(b => (b.slant || "").toLowerCase().startsWith(slant.slice(0, 3)));

            const padFillers = [
              `Week ${week} in Washington: White House navigates a packed agenda`,
              `Analysis: Where the administration stands heading into week ${week + 1}`,
              `On the Hill: lawmakers react to the President's latest moves`,
            ];
            // Fallback body: derive a short summary from narrative_recap / summary so every paper shows article text.
            const recapSource: string = String(result.narrative_recap || result.summary || "").trim();
            const recapSentences = recapSource.split(/(?<=[.!?])\s+/).filter(Boolean);
            const fallbackBody = (i: number) => {
              if (!recapSentences.length) return `The White House moved through week ${week} with a mix of policy decisions and political maneuvering.`;
              // Give each paper a different slice so they don't read identically.
              const start = (i * 2) % Math.max(1, recapSentences.length);
              return recapSentences.slice(start, start + 2).join(" ") || recapSentences.slice(0, 2).join(" ");
            };
            const ordered: Paper["key"][] = ["liberal", "center", "right"];
            const articles = ordered.map((slant, i) => {
              const b = findBrief(slant);
              const headline = b?.headline || raw[i] || padFillers[i];
              const body = (b?.body && b.body.trim()) ? b.body : fallbackBody(i);
              const paper = PAPERS.find(p => p.key === slant)!;
              return { paper, headline, body };
            });
            return (
              <div className="space-y-3">
                {articles.map((a, i) => (
                  <div key={i}>{a.paper.render(a.headline, a.body, week)}</div>
                ))}
                {/* Any extra raw headlines beyond 3 still get shown as small ticker items */}
                {raw.length > 3 && (
                  <Card className="paper p-3">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Also in the press</div>
                    <ul className="space-y-1 text-sm list-disc pl-5">
                      {raw.slice(3).map((h, i) => <li key={i}>{h}</li>)}
                    </ul>
                  </Card>
                )}
              </div>
            );
          })()}

          {step === 1 && (
            <>
              {result.narrative_recap && (
                <Card className="paper p-4 seal-border">
                  <div className="text-xs uppercase tracking-wider text-accent font-semibold mb-2">The Week in Review</div>
                  <p className="text-sm leading-relaxed serif italic whitespace-pre-line">{result.narrative_recap}</p>
                </Card>
              )}

              <section>
                <h3 className="serif font-bold mb-2">State-by-state approval</h3>
                <USStateMap stateApproval={stateApproval} fallbackApproval={result.stats_after?.approval ?? result.approval_after ?? 50} />
                {(topStates.length > 0 || bottomStates.length > 0) && (
                  <div className="grid sm:grid-cols-2 gap-3 mt-3">
                    <Card className="paper p-3">
                      <div className="text-xs uppercase tracking-wider text-success font-semibold mb-2">Top 3 Approving</div>
                      <ul className="space-y-1 text-sm">
                        {topStates.map(([s, v]) => (
                          <li key={s} className="flex justify-between"><span>{s}</span><span className="font-bold text-success">{Math.round(Number(v))}%</span></li>
                        ))}
                      </ul>
                    </Card>
                    <Card className="paper p-3">
                      <div className="text-xs uppercase tracking-wider text-destructive font-semibold mb-2">Bottom 3 Approving</div>
                      <ul className="space-y-1 text-sm">
                        {bottomStates.map(([s, v]) => (
                          <li key={s} className="flex justify-between"><span>{s}</span><span className="font-bold text-destructive">{Math.round(Number(v))}%</span></li>
                        ))}
                      </ul>
                    </Card>
                  </div>
                )}
              </section>

              <section>
                <h3 className="serif font-bold mb-2">Stat changes</h3>
                {Object.keys(result.stat_deltas || {}).length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No measurable shifts this week.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {Object.entries(result.stat_deltas || {}).map(([k, v]: any) => {
                      const num = Number(v);
                      if (num === 0) return null;
                      const good = (k === "unemployment" || k === "inflation" || k === "national_debt_trillion") ? num < 0 : num > 0;
                      return (
                        <Card key={k} className="paper p-3 flex items-center justify-between">
                          <span className="text-xs font-semibold">{STAT_LABELS[k] || k}</span>
                          <span className={`text-sm font-bold ${good ? "text-success" : "text-destructive"}`}>
                            {num > 0 ? "+" : ""}{num}
                          </span>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>

              {rankings && Object.keys(rankings).length > 0 && (
                <GlobalRankings rankings={rankings} />
              )}

              {result.events?.length > 0 && (
                <section>
                  <h3 className="serif font-bold mb-2">New developments</h3>
                  <div className="space-y-2">
                    {result.events.map((e: any, i: number) => (
                      <Card key={i} className="paper p-3">
                        <div className="flex items-center justify-between mb-1 gap-2">
                          <span className="font-semibold text-sm">{e.title}</span>
                          <Badge variant="outline" className="text-[10px]">{e.severity}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{e.description}</p>
                      </Card>
                    ))}
                  </div>
                </section>
              )}

              {result.military_outcomes?.length > 0 && (
                <section>
                  <h3 className="serif font-bold mb-2">Military outcomes</h3>
                  <div className="space-y-2">
                    {result.military_outcomes.map((o: string, i: number) => (
                      <Card key={i} className="paper p-3 text-xs italic">{o}</Card>
                    ))}
                  </div>
                </section>
              )}

              {election && (
                <Card className="paper p-4 seal-border">
                  <div className="text-xs uppercase tracking-wider text-accent font-semibold mb-1">{election.kind === "presidential" ? "Presidential Election" : "Midterm Election"} Results</div>
                  {election.kind === "presidential"
                    ? <>
                        <div className="text-2xl serif font-bold mb-1">{election.potus_won ? "VICTORY" : "DEFEAT"}</div>
                        <div className="text-sm">Popular vote: <b>{election.popular_vote_pct}%</b> · Electoral: <b>{election.electoral_votes}/538</b></div>
                        <p className="text-xs italic mt-2">{election.summary}</p>
                      </>
                    : <>
                        <div className="text-sm">House: D <b>{election.house_seats?.dem}</b> / R <b>{election.house_seats?.rep}</b></div>
                        <div className="text-sm">Senate: D <b>{election.senate_seats?.dem}</b> / R <b>{election.senate_seats?.rep}</b></div>
                        <p className="text-xs italic mt-2">{election.summary}</p>
                      </>}
                </Card>
              )}
            </>
          )}
        </div>

        <div className="border-t p-3 flex justify-between gap-2">
          <Button variant="ghost" onClick={() => setStep(s => s - 1)} disabled={step === 0}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          {step < steps.length - 1 ? (
            <Button onClick={() => setStep(s => s + 1)} className="bg-gradient-gold text-accent-foreground">
              Next <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button onClick={onClose} className="bg-gradient-gold text-accent-foreground">Close</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
