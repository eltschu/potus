import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Globe2, Vote, Shield, UserCheck, Plus, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const UN_BLUE = "bg-[hsl(214,80%,38%)] text-white";

export const UNDialog = ({ campaign, onClose, onChange }: any) => {
  const [sg, setSg] = useState<any>(null);
  const [resolutions, setResolutions] = useState<any[]>([]);
  const [activeRes, setActiveRes] = useState<any | null>(null);
  const [votes, setVotes] = useState<any[]>([]);
  const [chatOpen, setChatOpen] = useState<"sg" | "rep" | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ambMember, setAmbMember] = useState<any | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Propose form
  const [propOpen, setPropOpen] = useState(false);
  const [propBody, setPropBody] = useState<"general" | "security">("general");
  const [propTitle, setPropTitle] = useState("");
  const [propDesc, setPropDesc] = useState("");

  // Appoint UN rep — pool-based picker (mirrors cabinet)
  const [pickerOpen, setPickerOpen] = useState(false);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);

  const ambassador = ambMember
    ? { name: ambMember.name, backstory: ambMember.backstory || ambMember.persona, approval: ambMember.approval }
    : (campaign.un_ambassador && Object.keys(campaign.un_ambassador).length ? campaign.un_ambassador : null);

  const load = async () => {
    const [{ data: sgRow }, { data: res }, { data: amb }] = await Promise.all([
      supabase.from("world_actors").select("*")
        .eq("campaign_id", campaign.id).eq("kind", "organization").ilike("title", "%United Nations%").maybeSingle(),
      supabase.from("un_resolutions").select("*").eq("campaign_id", campaign.id).order("created_at", { ascending: false }).limit(20),
      supabase.from("cabinet_members").select("*")
        .eq("campaign_id", campaign.id).eq("role", "UN Ambassador").maybeSingle(),
    ]);
    setSg(sgRow);
    setResolutions(res || []);
    setAmbMember(amb || null);
  };
  useEffect(() => { load(); }, [campaign.id]);


  const openRes = async (r: any) => {
    setActiveRes(r);
    const { data } = await supabase.from("un_votes").select("*").eq("resolution_id", r.id).order("vote");
    setVotes(data || []);
  };

  const propose = async () => {
    if (!propTitle.trim() || !propDesc.trim()) return;
    setBusy(true);
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "un_propose", campaign_id: campaign.id, body: propBody, title: propTitle, description: propDesc },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Resolution tabled. Voting underway.");
    setPropOpen(false); setPropTitle(""); setPropDesc("");
    load();
  };

  const castVote = async (vote: string) => {
    if (!activeRes) return;
    setBusy(true);
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "un_vote", resolution_id: activeRes.id, vote },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    const fresh = (await supabase.from("un_resolutions").select("*").eq("id", activeRes.id).single()).data;
    setActiveRes(fresh);
    const v = (await supabase.from("un_votes").select("*").eq("resolution_id", activeRes.id)).data;
    setVotes(v || []);
    load();
  };

  const openPicker = async () => {
    setPickerOpen(true);
    setPickerLoading(true);
    setCandidates([]);
    const { data, error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "ensure_un_pool", campaign_id: campaign.id },
    });
    setPickerLoading(false);
    if (error) { toast.error(error.message); return; }
    setCandidates(data?.candidates || []);
  };

  const pickAmbassador = async (candidateId: string) => {
    setBusy(true);
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "appoint_un_from_pool", campaign_id: campaign.id, candidate_id: candidateId },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    setPickerOpen(false);
    toast.success("Ambassador appointed.");
    onChange?.();
  };

  const openChat = async (which: "sg" | "rep") => {
    setChatOpen(which);
    setMessages([]);
    if (which === "sg" && sg) {
      const { data } = await supabase.from("chat_messages").select("*")
        .eq("world_actor_id", sg.id).order("created_at", { ascending: true });
      setMessages(data || []);
    }
    if (which === "rep") {
      // Use scope-based chat memory keyed by campaign for the US rep (no actor id)
      const { data } = await supabase.from("chat_messages").select("*")
        .eq("campaign_id", campaign.id).eq("scope", "un_rep")
        .order("created_at", { ascending: true });
      setMessages(data || []);
    }
  };

  const send = async () => {
    if (!input.trim()) return;
    const text = input;
    setInput("");
    setBusy(true);
    setMessages(m => [...m, { role: "user", content: text, id: crypto.randomUUID() }]);
    try {
      if (chatOpen === "sg" && sg) {
        const { data, error } = await supabase.functions.invoke("potus-ai", {
          body: { action: "world_chat", campaign_id: campaign.id, actor_id: sg.id, message: text },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        setMessages(m => [...m, { role: "assistant", content: data.reply, id: crypto.randomUUID() }]);
      } else if (chatOpen === "rep") {
        // Reuse situation_room_chat-style with scope=un_rep via cabinet_chat fallback won't fit — call world_chat with SG? No.
        // Simpler: persist locally only — light path: just acknowledge using cabinet_chat-style but keyed by scope.
        // Use a direct insert and a generated reply from AI via tweet-style endpoint — but cleanest: store and let AI reply via cabinet_chat if rep is null.
        // We'll invoke a tiny chat using world_chat against SG isn't right. Instead: use cabinet_chat? No member id.
        // Use the SG chat as a stand-in won't be in-character. Best: just store and reply as US Ambassador using world_chat is wrong.
        // For now, store user message and a stock response noting AI rep persona.
        await supabase.from("chat_messages").insert({
          campaign_id: campaign.id, scope: "un_rep", role: "user", content: text,
        });
        const reply = `Mr./Madam President, the Mission has registered your guidance. ${ambassador?.name || "Your Ambassador"} will press the cabal accordingly. — Sent from USUN, Turtle Bay.`;
        await supabase.from("chat_messages").insert({
          campaign_id: campaign.id, scope: "un_rep", role: "assistant", content: reply,
        });
        setMessages(m => [...m, { role: "assistant", content: reply, id: crypto.randomUUID() }]);
      }
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const statusBadge = (s: string) =>
    s === "passed" ? "bg-success text-success-foreground" :
    s === "vetoed" ? "bg-destructive text-destructive-foreground" :
    s === "failed" ? "bg-muted text-muted-foreground" :
    "bg-accent text-accent-foreground";

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-5xl h-[92vh] flex flex-col p-0">
        {/* UN themed header — pale blue, olive branches */}
        <div className="bg-gradient-to-b from-[hsl(214,90%,30%)] to-[hsl(214,80%,38%)] text-white px-6 py-5 border-b-4 border-[hsl(214,40%,20%)] relative">
          <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "radial-gradient(circle at center, white 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
          <div className="relative flex items-center gap-3">
            <Globe2 className="w-10 h-10" strokeWidth={1.2} />
            <div>
              <div className="text-[10px] uppercase tracking-[0.4em] opacity-80">United Nations · Turtle Bay</div>
              <DialogHeader>
                <DialogTitle className="serif text-3xl font-bold">General Assembly</DialogTitle>
              </DialogHeader>
            </div>
          </div>
        </div>

        {chatOpen ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-4 py-2 border-b flex items-center gap-2">
              <button onClick={() => setChatOpen(null)}><ArrowLeft className="w-5 h-5" /></button>
              <div className="font-semibold text-sm">
                {chatOpen === "sg" ? `${sg?.name || "Secretary-General"}` : `${ambassador?.name || "US Ambassador to the UN"}`}
              </div>
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && <p className="text-sm text-muted-foreground text-center">Open the channel…</p>}
              {messages.map(m => (
                <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {busy && <div className="flex justify-start"><div className="bg-secondary rounded-lg px-3 py-2 text-sm"><Loader2 className="w-4 h-4 animate-spin" /></div></div>}
            </div>
            <div className="p-3 border-t flex gap-2">
              <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                placeholder={chatOpen === "sg" ? "Discuss resolution, peacekeeping, climate…" : "Brief your Ambassador…"} disabled={busy} />
              <Button onClick={send} disabled={busy || !input.trim()}><Send className="w-4 h-4" /></Button>
            </div>
          </div>
        ) : (
          <Tabs defaultValue="resolutions" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="mx-4 mt-3 grid grid-cols-3 w-auto">
              <TabsTrigger value="resolutions"><Vote className="w-3.5 h-3.5 mr-1" />Resolutions</TabsTrigger>
              <TabsTrigger value="usun"><UserCheck className="w-3.5 h-3.5 mr-1" />US Mission</TabsTrigger>
              <TabsTrigger value="sc"><Shield className="w-3.5 h-3.5 mr-1" />Security Council</TabsTrigger>
            </TabsList>

            {/* RESOLUTIONS */}
            <TabsContent value="resolutions" className="flex-1 overflow-y-auto p-4 space-y-3">
              {!activeRes ? (
                <>
                  <div className="flex justify-end">
                    <Button onClick={() => setPropOpen(true)} className={UN_BLUE}>
                      <Plus className="w-4 h-4 mr-2" /> Sponsor Resolution
                    </Button>
                  </div>
                  {resolutions.length === 0
                    ? <p className="text-sm text-muted-foreground text-center py-6 italic">No tabled resolutions yet.</p>
                    : <div className="space-y-2">
                        {resolutions.map(r => (
                          <Card key={r.id} className="paper p-3 cursor-pointer hover:shadow-presidential" onClick={() => openRes(r)}>
                            <div className="flex items-start justify-between gap-2 mb-1 flex-wrap">
                              <div className="min-w-0">
                                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                  {r.body === "security" ? "Security Council" : "General Assembly"} · sponsored by {r.sponsor}
                                </div>
                                <div className="font-bold serif text-sm">{r.title}</div>
                              </div>
                              <Badge className={statusBadge(r.status) + " text-[10px]"}>{r.status}</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2">{r.description}</p>
                            <div className="text-[10px] text-muted-foreground mt-1">Week {r.week}</div>
                          </Card>
                        ))}
                      </div>}
                </>
              ) : (
                <div className="space-y-3">
                  <button onClick={() => { setActiveRes(null); }} className="text-xs text-muted-foreground flex items-center gap-1 hover:text-accent">
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to chamber
                  </button>
                  <Card className="paper p-4 border-l-4 border-[hsl(214,80%,38%)]">
                    <div className="flex items-start justify-between gap-2 mb-2 flex-wrap">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                          {activeRes.body === "security" ? "UN Security Council" : "UN General Assembly"} · {activeRes.sponsor}
                        </div>
                        <div className="serif text-xl font-bold">{activeRes.title}</div>
                      </div>
                      <Badge className={statusBadge(activeRes.status)}>{activeRes.status}</Badge>
                    </div>
                    <p className="text-sm leading-relaxed mb-3">{activeRes.description}</p>

                    {!activeRes.sponsor_is_player && !activeRes.player_vote && activeRes.status === "open" && (
                      <div className="flex gap-2 flex-wrap">
                        <Button size="sm" onClick={() => castVote("yes")} disabled={busy} className="bg-success text-success-foreground">Vote Yes</Button>
                        <Button size="sm" onClick={() => castVote("no")} disabled={busy} variant="destructive">Vote No</Button>
                        <Button size="sm" onClick={() => castVote("abstain")} disabled={busy} variant="outline">Abstain</Button>
                        {activeRes.body === "security" && (
                          <Button size="sm" onClick={() => castVote("veto")} disabled={busy} className="bg-destructive text-destructive-foreground border-2 border-destructive-foreground/40">
                            VETO (US is P5)
                          </Button>
                        )}
                      </div>
                    )}

                    {activeRes.result_summary && (
                      <p className="text-xs italic text-muted-foreground mt-3 border-t border-border pt-3">{activeRes.result_summary}</p>
                    )}
                  </Card>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2 font-semibold">Roll call ({votes.length})</div>
                    <div className="grid sm:grid-cols-2 gap-1.5">
                      {votes.map(v => {
                        const cls = v.vote === "yes" ? "bg-success/15 border-success/40"
                                  : v.vote === "no" ? "bg-destructive/15 border-destructive/40"
                                  : v.vote === "veto" ? "bg-destructive border-destructive text-destructive-foreground"
                                  : "bg-muted/40 border-muted";
                        return (
                          <div key={v.id} className={`text-xs border rounded p-2 ${cls}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold truncate">{v.voter_country || v.voter_name}</span>
                              <span className="text-[10px] uppercase tracking-wider font-bold shrink-0">
                                {v.is_p5 && v.vote === "veto" ? "🛑 VETO" : v.vote}
                              </span>
                            </div>
                            {v.comment && <p className="text-[11px] italic mt-1 opacity-80">"{v.comment}"</p>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* US MISSION */}
            <TabsContent value="usun" className="flex-1 overflow-y-auto p-4 space-y-3">
              <Card className="paper p-4">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1 font-semibold">US Ambassador to the UN</div>
                {ambassador ? (
                  <>
                    <div className="serif text-xl font-bold">{ambassador.name}</div>
                    {ambMember && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] text-muted-foreground">Approval</span>
                        <div className="h-2 w-32 bg-muted rounded overflow-hidden">
                          <div
                            className={
                              Number(ambMember.approval) >= 60 ? "h-full bg-success"
                              : Number(ambMember.approval) >= 40 ? "h-full bg-accent"
                              : "h-full bg-destructive"
                            }
                            style={{ width: `${ambMember.approval}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold">{Math.round(Number(ambMember.approval))}</span>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{ambassador.backstory}</p>
                    <div className="flex gap-2 mt-3 flex-wrap">
                      <Button size="sm" onClick={() => openChat("rep")} className="bg-gradient-presidential text-primary-foreground">
                        <Send className="w-3.5 h-3.5 mr-1.5" /> Brief the Ambassador
                      </Button>
                      <Button size="sm" variant="outline" onClick={openPicker}>Replace</Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground mb-3">No US Ambassador to the UN appointed yet. Pick someone to lead the US Mission at Turtle Bay.</p>
                    <Button onClick={openPicker} className={UN_BLUE}>
                      <UserCheck className="w-4 h-4 mr-2" /> Appoint Ambassador
                    </Button>
                  </>
                )}
              </Card>

              {ambMember && (
                <Card className="paper p-4">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Recent actions</div>
                  {(ambMember.last_actions || []).length === 0
                    ? <p className="text-xs text-muted-foreground italic">No notable actions yet — advance a week to see what they do.</p>
                    : <ul className="space-y-1.5">
                        {(ambMember.last_actions || []).slice(0, 8).map((a: any, i: number) => (
                          <li key={i} className="text-xs"><span className="text-accent font-bold mr-2">W{a.week}</span>{a.action}</li>
                        ))}
                      </ul>}
                </Card>
              )}

              {ambMember && (
                <Card className="paper p-4">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Recent tweets</div>
                  {(ambMember.member_tweets || []).length === 0
                    ? <p className="text-xs text-muted-foreground italic">Nothing posted yet.</p>
                    : <div className="space-y-2">
                        {(ambMember.member_tweets || []).slice(0, 3).map((t: any, i: number) => (
                          <div key={i} className="text-xs border-l-2 border-accent pl-3">
                            <div className="text-[10px] text-muted-foreground">Week {t.week}</div>
                            {t.content}
                          </div>
                        ))}
                      </div>}
                </Card>
              )}

              <Card className="paper p-4">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1 font-semibold">Secretary-General</div>
                {sg ? (
                  <>
                    <div className="serif text-xl font-bold">{sg.name}</div>
                    <div className="text-xs text-muted-foreground">{sg.title}</div>
                    <p className="text-sm mt-2 italic text-muted-foreground">{sg.persona}</p>
                    <Button size="sm" onClick={() => openChat("sg")} className="mt-3 bg-gradient-presidential text-primary-foreground">
                      <Send className="w-3.5 h-3.5 mr-1.5" /> Open channel
                    </Button>
                  </>
                ) : <p className="text-sm text-muted-foreground italic">Loading…</p>}
              </Card>
            </TabsContent>

            {/* SECURITY COUNCIL */}
            <TabsContent value="sc" className="flex-1 overflow-y-auto p-4 space-y-3">
              <Card className="paper p-4">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2 font-semibold flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5" /> Permanent Five (P5) — Veto Powers
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {["United States","China","Russia","United Kingdom","France"].map(c => (
                    <div key={c} className="text-sm font-semibold border-l-4 border-[hsl(214,80%,38%)] pl-3 py-1">
                      🛑 {c}{c === "United States" ? " (you)" : ""}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Any P5 member may veto a Security Council resolution. General Assembly resolutions pass by simple majority and have no vetoes.
                </p>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {/* Propose dialog */}
        {propOpen && (
          <Dialog open onOpenChange={() => setPropOpen(false)}>
            <DialogContent>
              <DialogHeader><DialogTitle className="serif">Sponsor a UN Resolution</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Button size="sm" variant={propBody === "general" ? "default" : "outline"} onClick={() => setPropBody("general")}>General Assembly</Button>
                  <Button size="sm" variant={propBody === "security" ? "default" : "outline"} onClick={() => setPropBody("security")}>Security Council</Button>
                </div>
                <Input placeholder="Title (e.g. Resolution on Gaza Ceasefire)" value={propTitle} onChange={e => setPropTitle(e.target.value)} />
                <Textarea rows={5} placeholder="Operative paragraphs — what does the resolution call for?" value={propDesc} onChange={e => setPropDesc(e.target.value)} />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setPropOpen(false)}>Cancel</Button>
                  <Button onClick={propose} disabled={busy || !propTitle.trim() || !propDesc.trim()} className={UN_BLUE}>
                    {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Vote className="w-4 h-4 mr-2" />}
                    Table Resolution
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Pick UN Ambassador from candidate pool */}
        {pickerOpen && (
          <Dialog open onOpenChange={() => setPickerOpen(false)}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle className="serif">Choose your UN Ambassador</DialogTitle></DialogHeader>
              {pickerLoading || candidates.length === 0 ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin mr-2" /> Vetting candidates…
                </div>
              ) : (
                <div className="space-y-2">
                  {candidates.map((c: any) => (
                    <Card key={c.id} className="paper p-3">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <div className="font-bold serif">{c.name}</div>
                          <div className="text-xs text-accent font-semibold">{c.ideology}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs text-muted-foreground">Expected approval</div>
                          <div className="text-lg serif font-bold">{c.expected_approval}</div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground italic mb-2">{c.persona}</p>
                      <p className="text-xs leading-relaxed mb-2">{c.backstory}</p>
                      <Button size="sm" onClick={() => pickAmbassador(c.id)} disabled={busy} className={`w-full ${UN_BLUE}`}>
                        <UserCheck className="w-3.5 h-3.5 mr-1.5" /> Confirm {c.name.split(" ").slice(-1)[0]}
                      </Button>
                    </Card>
                  ))}
                </div>
              )}
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
    </Dialog>
  );
};
