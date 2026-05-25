import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, Newspaper, Globe, BookOpen } from "lucide-react";
import { GlobalRankings } from "./GlobalRankings";
import { USStateMap } from "./USStateMap";

const SENTIMENT: Record<string, string> = {
  love: "bg-success text-success-foreground",
  approve: "bg-success/70 text-success-foreground",
  mixed: "bg-muted text-muted-foreground",
  disapprove: "bg-destructive/70 text-destructive-foreground",
  outraged: "bg-destructive text-destructive-foreground",
};
const STANCE: Record<string, string> = {
  supportive: "bg-success text-success-foreground",
  neutral: "bg-muted text-muted-foreground",
  critical: "bg-accent/80 text-accent-foreground",
  alarmed: "bg-destructive/70 text-destructive-foreground",
  hostile: "bg-destructive text-destructive-foreground",
};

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

export const WeekResultDialog = ({ result, week, election, rankings, onClose }: any) => {
  const [step, setStep] = useState(0);
  const score = result.score ?? 0;
  const grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  const stateApproval = result.state_approval || {};

  const steps = [
    { icon: Newspaper, title: "Domestic" },
    { icon: Globe, title: "Foreign" },
    { icon: BookOpen, title: "Recap & Stats" },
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
          {step === 0 && (
            <>
              {(result.headlines?.length ?? 0) > 0 && (
                <div className="space-y-3">
                  {result.headlines.map((h: string, i: number) => {
                    // Real-newspaper / cable mastheads, distinctive looks each
                    const papers = [
                      {
                        key: "nyt",
                        render: (headline: string) => (
                          <article className="bg-white text-black border border-black/20 shadow-md p-5 font-serif">
                            <div className="text-center border-b-4 border-double border-black pb-2 mb-3">
                              <div className="text-3xl sm:text-4xl font-black tracking-tight" style={{ fontFamily: "'Old Standard TT', 'Times New Roman', serif" }}>The New York Times</div>
                              <div className="flex justify-between text-[9px] uppercase tracking-widest mt-1 text-black/70">
                                <span>"All the News That's Fit to Print"</span>
                                <span>Week {week} · Late Edition</span>
                                <span>$3.00</span>
                              </div>
                            </div>
                            <h4 className="text-xl sm:text-2xl font-bold leading-tight">{headline}</h4>
                            <div className="text-[10px] uppercase tracking-widest text-black/60 mt-2">By Our Washington Bureau</div>
                          </article>
                        ),
                      },
                      {
                        key: "cnn",
                        render: (headline: string) => (
                          <article className="bg-white text-black border border-black/10 shadow-md overflow-hidden">
                            <div className="bg-[#cc0000] text-white px-4 py-2 flex items-center justify-between">
                              <div className="font-black text-2xl tracking-tighter italic">CNN</div>
                              <div className="text-[10px] uppercase tracking-widest font-bold animate-pulse">● BREAKING NEWS</div>
                            </div>
                            <div className="bg-black text-white px-4 py-1 text-[10px] uppercase tracking-widest font-bold">
                              LIVE · WEEK {week} · POLITICS
                            </div>
                            <div className="p-4">
                              <h4 className="text-lg sm:text-xl font-extrabold leading-tight uppercase">{headline}</h4>
                              <div className="text-[10px] uppercase tracking-widest text-black/60 mt-2 font-semibold">CNN Politics · Reporting from Washington</div>
                            </div>
                          </article>
                        ),
                      },
                      {
                        key: "wapo",
                        render: (headline: string) => (
                          <article className="bg-[#fafafa] text-black border border-black/20 shadow-md p-5 font-serif">
                            <div className="text-center border-b-2 border-black pb-2 mb-3">
                              <div className="text-3xl sm:text-4xl font-black tracking-tight" style={{ fontFamily: "'Old Standard TT', Georgia, serif" }}>The Washington Post</div>
                              <div className="text-[9px] italic tracking-wider mt-1 text-black/70">"Democracy Dies in Darkness"</div>
                              <div className="flex justify-between text-[9px] uppercase tracking-widest mt-1 text-black/60">
                                <span>Week {week}</span><span>Capitol Edition</span><span>$2.50</span>
                              </div>
                            </div>
                            <h4 className="text-xl sm:text-2xl font-bold leading-tight">{headline}</h4>
                            <div className="text-[10px] uppercase tracking-widest text-black/60 mt-2">By Staff Writer</div>
                          </article>
                        ),
                      },
                      {
                        key: "fox",
                        render: (headline: string) => (
                          <article className="bg-white text-black border border-black/10 shadow-md overflow-hidden">
                            <div className="bg-[#003366] text-white px-4 py-2 flex items-center justify-between">
                              <div className="font-black text-xl italic tracking-tight">FOX <span className="text-[#cc0000]">NEWS</span></div>
                              <div className="text-[10px] uppercase tracking-widest font-bold">ALERT · WEEK {week}</div>
                            </div>
                            <div className="bg-[#cc0000] text-white px-4 py-1 text-[10px] uppercase tracking-widest font-extrabold">
                              FAIR & BALANCED · AMERICA'S NEWSROOM
                            </div>
                            <div className="p-4">
                              <h4 className="text-lg sm:text-xl font-black leading-tight uppercase">{headline}</h4>
                              <div className="text-[10px] uppercase tracking-widest text-black/60 mt-2 font-semibold">Fox News Politics</div>
                            </div>
                          </article>
                        ),
                      },
                      {
                        key: "bbc",
                        render: (headline: string) => (
                          <article className="bg-white text-black border border-black/10 shadow-md overflow-hidden">
                            <div className="bg-black px-4 py-2 flex items-center gap-2">
                              {["B","B","C"].map((l, k) => (
                                <span key={k} className="bg-white text-black font-black text-lg px-2 py-0.5 leading-none">{l}</span>
                              ))}
                              <span className="ml-auto text-white text-[10px] uppercase tracking-widest font-semibold">News · US & Canada</span>
                            </div>
                            <div className="bg-[#bb1919] text-white px-4 py-1 text-[10px] uppercase tracking-widest font-bold">
                              Week {week} · Updated moments ago
                            </div>
                            <div className="p-4">
                              <h4 className="text-lg sm:text-xl font-bold leading-tight" style={{ fontFamily: "Georgia, serif" }}>{headline}</h4>
                              <div className="text-[10px] uppercase tracking-widest text-black/60 mt-2">BBC News, Washington</div>
                            </div>
                          </article>
                        ),
                      },
                    ];
                    // Rotate using a seed of week so it varies but stays consistent
                    const p = papers[(i + week) % papers.length];
                    return <div key={i}>{p.render(h)}</div>;
                  })}
                </div>
              )}

              <section>
                <h3 className="serif font-bold mb-2">Voter blocs sound off</h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {(result.voter_comments || []).map((v: any, i: number) => (
                    <Card key={i} className="paper p-3">
                      <div className="flex items-center justify-between mb-1 gap-2">
                        <span className="text-xs font-semibold truncate">{v.voter_type}</span>
                        <Badge className={SENTIMENT[v.sentiment] + " shrink-0 text-[10px]"}>{v.sentiment}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground italic">"{v.comment}"</p>
                    </Card>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="serif font-bold mb-2">State-by-state approval</h3>
                <USStateMap stateApproval={stateApproval} fallbackApproval={result.stats_after?.approval ?? result.approval_after ?? 50} />
              </section>
            </>
          )}

          {step === 1 && (
            <section>
              <h3 className="serif font-bold mb-2">World leaders & organizations react</h3>
              <p className="text-xs text-muted-foreground mb-3">Only key powers and major orgs are shown here. See Foreign Relations for the full board.</p>
              <div className="space-y-3">
                {(result.global_reactions || []).map((g: any, i: number) => (
                  <Card key={i} className="paper p-4">
                    <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                      <div>
                        <span className="font-bold serif">{g.actor || g.leader}</span>
                        <span className="text-muted-foreground text-sm font-normal"> · {g.country_or_org || g.country}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={STANCE[g.stance] + " text-[10px]"}>{g.stance}</Badge>
                        {typeof g.relation_delta === "number" && (
                          <span className={`text-xs font-bold ${g.relation_delta >= 0 ? "text-success" : "text-destructive"}`}>
                            {g.relation_delta > 0 ? "+" : ""}{g.relation_delta}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-sm italic leading-relaxed">"{g.quote}"</p>
                  </Card>
                ))}
                {(!result.global_reactions || result.global_reactions.length === 0) && (
                  <p className="text-sm text-muted-foreground italic">The world stayed quiet this week.</p>
                )}
              </div>
            </section>
          )}

          {step === 2 && (
            <>
              {result.narrative_recap && (
                <Card className="paper p-4 seal-border">
                  <div className="text-xs uppercase tracking-wider text-accent font-semibold mb-2">The Week in Review</div>
                  <p className="text-sm leading-relaxed serif italic whitespace-pre-line">{result.narrative_recap}</p>
                </Card>
              )}

              <section>
                <h3 className="serif font-bold mb-2">Stat changes</h3>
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
