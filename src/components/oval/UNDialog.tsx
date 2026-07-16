import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Globe2, Vote, Shield, UserCheck, Plus, ArrowLeft, Clock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { unscP5, unscE10 } from "@/lib/orgs";
import { yearOf } from "@/lib/eras";

// UN colors: signature pale blue, white, olive
const UN_BLUE = "bg-[hsl(207,85%,42%)] hover:bg-[hsl(207,85%,38%)] text-white";
const UN_PALE = "bg-[hsl(207,80%,96%)]";
const UN_TINT = "bg-[hsl(207,60%,92%)]";

const hoursLeft = (createdAt: string) => {
  const diff = 24 - (Date.now() - new Date(createdAt).getTime()) / 36e5;
  return Math.max(0, diff);
};

export const UNDialog = ({ campaign, onClose, onChange }: any) => {
  const year = yearOf(campaign.start_year || 2026, campaign.current_week || 1);
  const P5 = unscP5(year);
  const E10 = unscE10(year);
  const isUK = campaign.country === "UK";
  const selfCountry = isUK ? "United Kingdom" : "United States";
  const leaderAddress = isUK ? "Prime Minister" : "Mr./Madam President";
  const missionLabel = isUK ? "UKMIS New York" : "USUN, Turtle Bay";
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

  const [propOpen, setPropOpen] = useState(false);
  const [propBody, setPropBody] = useState<"general" | "security">("general");
  const [propTitle, setPropTitle] = useState("");
  const [propDesc, setPropDesc] = useState("");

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
    setPickerOpen(true); setPickerLoading(true); setCandidates([]);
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
      const { data } = await supabase.from("chat_messages").select("*")
        .eq("campaign_id", campaign.id).eq("scope", "un_rep")
        .order("created_at", { ascending: true });
      setMessages(data || []);
    }
  };

  const send = async () => {
    if (!input.trim()) return;
    const text = input;
    setInput(""); setBusy(true);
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
        await supabase.from("chat_messages").insert({
          campaign_id: campaign.id, scope: "un_rep", role: "user", content: text,
        });
        const reply = `Mr./Madam President, the Mission has registered your guidance. ${ambassador?.name || "Your Ambassador"} will press the chamber accordingly. — Sent from USUN, Turtle Bay.`;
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
    s === "passed" ? "bg-[hsl(140_60%_42%)] text-white" :
    s === "vetoed" ? "bg-[hsl(0_70%_50%)] text-white" :
    s === "failed" ? "bg-muted text-muted-foreground" :
    "bg-[hsl(42_90%_50%)] text-[hsl(220_50%_15%)]";

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-6xl h-[94vh] flex flex-col p-0 rounded-2xl overflow-hidden border-0 shadow-2xl">
        {/* UN themed header — signature pale blue */}
        <div className="bg-gradient-to-b from-[hsl(207,85%,42%)] via-[hsl(207,80%,46%)] to-[hsl(207,75%,52%)] text-white px-6 py-5 relative overflow-hidden">
          <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(circle at center, white 1.5px, transparent 1.5px)", backgroundSize: "24px 24px" }} />
          {/* Olive branches glow */}
          <div className="absolute -right-10 -top-10 w-64 h-64 rounded-full bg-white/10 blur-3xl animate-glow-pulse" />
          <div className="absolute -left-10 -bottom-10 w-64 h-64 rounded-full bg-white/10 blur-3xl animate-glow-pulse" style={{ animationDelay: "1.5s" }} />
          <div className="relative flex items-center gap-4">
            <div className="relative animate-float">
              <div className="absolute inset-0 bg-white/30 blur-xl rounded-full" />
              <Globe2 className="relative w-12 h-12" strokeWidth={1.2} />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.4em] opacity-90">United Nations · Turtle Bay · New York</div>
              <DialogHeader>
                <DialogTitle className="serif text-3xl font-bold drop-shadow-sm">The Chamber</DialogTitle>
              </DialogHeader>
              <div className="text-xs opacity-80 italic mt-0.5">"To save succeeding generations from the scourge of war."</div>
            </div>
          </div>
        </div>

        {chatOpen ? (
          <div className="flex-1 flex flex-col overflow-hidden bg-[hsl(207,40%,98%)]">
            <div className="px-4 py-3 border-b border-[hsl(207,30%,85%)] flex items-center gap-2 bg-white">
              <button onClick={() => setChatOpen(null)}><ArrowLeft className="w-5 h-5" /></button>
              <div className="font-semibold text-sm">
                {chatOpen === "sg" ? `${sg?.name || "Secretary-General"}` : `${ambassador?.name || "US Ambassador to the UN"}`}
              </div>
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && <p className="text-sm text-muted-foreground text-center italic">Open the channel…</p>}
              {messages.map(m => (
                <div key={m.id} className={`flex animate-fade-in ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${m.role === "user" ? "bg-[hsl(207,85%,42%)] text-white rounded-br-md" : "bg-white border border-[hsl(207,30%,88%)] rounded-bl-md"}`}>
                    {m.content}
                  </div>
                </div>
              ))}
              {busy && <div className="flex justify-start"><div className="bg-white rounded-2xl px-3 py-2 text-sm border border-[hsl(207,30%,88%)]"><Loader2 className="w-4 h-4 animate-spin text-[hsl(207,85%,42%)]" /></div></div>}
            </div>
            <div className="p-3 border-t bg-white flex gap-2">
              <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                placeholder={chatOpen === "sg" ? "Discuss resolution, peacekeeping, climate…" : "Brief your Ambassador…"} disabled={busy} className="rounded-full" />
              <Button onClick={send} disabled={busy || !input.trim()} className={`${UN_BLUE} rounded-full`}><Send className="w-4 h-4" /></Button>
            </div>
          </div>
        ) : (
          <Tabs defaultValue="resolutions" className="flex-1 overflow-hidden flex flex-col bg-gradient-to-b from-[hsl(207,40%,98%)] to-white">
            <TabsList className="mx-4 mt-3 grid grid-cols-3 w-auto rounded-full bg-[hsl(207,60%,92%)] p-1">
              <TabsTrigger value="resolutions" className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow"><Vote className="w-3.5 h-3.5 mr-1" />Resolutions</TabsTrigger>
              <TabsTrigger value="usun" className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow"><UserCheck className="w-3.5 h-3.5 mr-1" />US Mission</TabsTrigger>
              <TabsTrigger value="sc" className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow"><Shield className="w-3.5 h-3.5 mr-1" />Security Council</TabsTrigger>
            </TabsList>

            {/* RESOLUTIONS */}
            <TabsContent value="resolutions" className="flex-1 overflow-y-auto p-4 space-y-3">
              {!activeRes ? (
                <>
                  <div className="flex justify-end animate-fade-in">
                    <Button onClick={() => setPropOpen(true)} className={`${UN_BLUE} rounded-full shadow-md`}>
                      <Plus className="w-4 h-4 mr-2" /> Sponsor Resolution
                    </Button>
                  </div>
                  {resolutions.length === 0
                    ? <p className="text-sm text-muted-foreground text-center py-10 italic">The chamber is quiet. Table a resolution to begin.</p>
                    : <div className="space-y-2.5">
                        {resolutions.map((r, i) => {
                          const hrs = r.status === "open" ? hoursLeft(r.created_at) : 0;
                          const urgent = hrs > 0 && hrs < 12;
                          return (
                          <Card key={r.id} className="bg-white border border-[hsl(207,30%,88%)] hover:border-[hsl(207,85%,42%)] hover:shadow-lg transition-all rounded-xl p-4 cursor-pointer animate-fade-in" style={{ animationDelay: `${i * 40}ms` }} onClick={() => openRes(r)}>
                            <div className="flex items-start justify-between gap-2 mb-1 flex-wrap">
                              <div className="min-w-0 flex-1">
                                <div className="text-[10px] uppercase tracking-wider text-[hsl(207,85%,42%)] font-bold flex items-center gap-2">
                                  {r.body === "security" ? "🛡️ Security Council" : "🌐 General Assembly"} · {r.sponsor}
                                </div>
                                <div className="font-bold serif text-base mt-0.5">{r.title}</div>
                              </div>
                              <Badge className={`${statusBadge(r.status)} text-[10px] rounded-full`}>{r.status}</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{r.description}</p>
                            <div className="flex items-center justify-between mt-2">
                              <div className="text-[10px] text-muted-foreground">Week {r.week}</div>
                              {r.status === "open" && (
                                <div className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${urgent ? "text-[hsl(0_70%_50%)] animate-pulse" : "text-[hsl(207,85%,42%)]"}`}>
                                  <Clock className="w-3 h-3" /> {hrs > 0 ? `${Math.ceil(hrs)}h left to vote` : "Ambassador will vote"}
                                </div>
                              )}
                            </div>
                          </Card>
                        );})}
                      </div>}
                </>
              ) : (
                <div className="space-y-3 animate-fade-in">
                  <button onClick={() => { setActiveRes(null); }} className="text-xs text-muted-foreground flex items-center gap-1 hover:text-[hsl(207,85%,42%)]">
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to chamber
                  </button>
                  <Card className="bg-white border-l-4 border-[hsl(207,85%,42%)] rounded-xl p-5 shadow-lg">
                    <div className="flex items-start justify-between gap-2 mb-2 flex-wrap">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.2em] text-[hsl(207,85%,42%)] font-bold">
                          {activeRes.body === "security" ? "UN Security Council" : "UN General Assembly"} · {activeRes.sponsor}
                        </div>
                        <div className="serif text-2xl font-bold mt-1">{activeRes.title}</div>
                      </div>
                      <Badge className={`${statusBadge(activeRes.status)} rounded-full`}>{activeRes.status}</Badge>
                    </div>
                    <p className="text-sm leading-relaxed mb-3">{activeRes.description}</p>

                    {!activeRes.sponsor_is_player && !activeRes.player_vote && activeRes.status === "open" && (
                      <>
                        {(() => {
                          const hrs = hoursLeft(activeRes.created_at);
                          return hrs > 0 ? (
                            <div className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2 text-[hsl(0_70%_45%)]">
                              <Clock className="w-3.5 h-3.5" /> {Math.ceil(hrs)}h remaining — after that your Ambassador casts the vote
                            </div>
                          ) : (
                            <div className="text-xs italic text-muted-foreground mb-3">The voting window has closed. Your Ambassador will cast the vote on your behalf.</div>
                          );
                        })()}
                        <div className="flex gap-2 flex-wrap">
                          <Button size="sm" onClick={() => castVote("yes")} disabled={busy} className="bg-[hsl(140_60%_42%)] hover:bg-[hsl(140_60%_38%)] text-white rounded-full">Vote Yes</Button>
                          <Button size="sm" onClick={() => castVote("no")} disabled={busy} className="bg-[hsl(0_70%_50%)] hover:bg-[hsl(0_70%_45%)] text-white rounded-full">Vote No</Button>
                          <Button size="sm" onClick={() => castVote("abstain")} disabled={busy} variant="outline" className="rounded-full">Abstain</Button>
                          {activeRes.body === "security" && (
                            <Button size="sm" onClick={() => castVote("veto")} disabled={busy} className="bg-[hsl(0_70%_30%)] hover:bg-[hsl(0_70%_25%)] text-white border-2 border-white/40 rounded-full">
                              🛑 VETO (US is P5)
                            </Button>
                          )}
                        </div>
                      </>
                    )}

                    {activeRes.result_summary && (
                      <p className="text-xs italic text-muted-foreground mt-3 border-t pt-3">{activeRes.result_summary}</p>
                    )}
                  </Card>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2 font-semibold">Roll call ({votes.length})</div>
                    <div className="grid sm:grid-cols-2 gap-1.5">
                      {votes.map((v, i) => {
                        const cls = v.vote === "yes" ? "bg-[hsl(140_50%_94%)] border-[hsl(140_60%_70%)]"
                                  : v.vote === "no" ? "bg-[hsl(0_70%_95%)] border-[hsl(0_70%_75%)]"
                                  : v.vote === "veto" ? "bg-[hsl(0_70%_30%)] border-[hsl(0_70%_50%)] text-white"
                                  : "bg-muted/40 border-muted";
                        return (
                          <div key={v.id} className={`text-xs border rounded-lg p-2.5 animate-fade-in ${cls}`} style={{ animationDelay: `${i * 20}ms` }}>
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
              <Card className="bg-white border border-[hsl(207,30%,88%)] rounded-2xl p-5 shadow-sm animate-fade-in">
                <div className="text-xs uppercase tracking-wider text-[hsl(207,85%,42%)] mb-1 font-bold">US Ambassador to the UN</div>
                {ambassador ? (
                  <>
                    <div className="serif text-2xl font-bold">{ambassador.name}</div>
                    {ambMember && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] text-muted-foreground">Approval</span>
                        <div className="h-2 w-32 bg-muted rounded-full overflow-hidden">
                          <div
                            className={
                              Number(ambMember.approval) >= 60 ? "h-full bg-[hsl(140_60%_42%)]"
                              : Number(ambMember.approval) >= 40 ? "h-full bg-[hsl(42_90%_50%)]"
                              : "h-full bg-[hsl(0_70%_50%)]"
                            }
                            style={{ width: `${ambMember.approval}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold">{Math.round(Number(ambMember.approval))}</span>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{ambassador.backstory}</p>
                    <div className="flex gap-2 mt-3 flex-wrap">
                      <Button size="sm" onClick={() => openChat("rep")} className={`${UN_BLUE} rounded-full`}>
                        <Send className="w-3.5 h-3.5 mr-1.5" /> Brief the Ambassador
                      </Button>
                      <Button size="sm" variant="outline" onClick={openPicker} className="rounded-full">Replace</Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground mb-3">No US Ambassador to the UN appointed yet. Pick someone to lead the US Mission at Turtle Bay.</p>
                    <Button onClick={openPicker} className={`${UN_BLUE} rounded-full`}>
                      <UserCheck className="w-4 h-4 mr-2" /> Appoint Ambassador
                    </Button>
                  </>
                )}
              </Card>

              {ambMember && (ambMember.last_actions || []).length > 0 && (
                <Card className="bg-white border border-[hsl(207,30%,88%)] rounded-2xl p-4">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Recent actions</div>
                  <ul className="space-y-1.5">
                    {(ambMember.last_actions || []).slice(0, 8).map((a: any, i: number) => (
                      <li key={i} className="text-xs"><span className="text-[hsl(207,85%,42%)] font-bold mr-2">W{a.week}</span>{a.action}</li>
                    ))}
                  </ul>
                </Card>
              )}

              <Card className="bg-white border border-[hsl(207,30%,88%)] rounded-2xl p-5">
                <div className="text-xs uppercase tracking-wider text-[hsl(207,85%,42%)] mb-1 font-bold">Secretary-General</div>
                {sg ? (
                  <>
                    <div className="serif text-xl font-bold">{sg.name}</div>
                    <div className="text-xs text-muted-foreground">{sg.title}</div>
                    <p className="text-sm mt-2 italic text-muted-foreground">{sg.persona}</p>
                    <Button size="sm" onClick={() => openChat("sg")} className={`${UN_BLUE} mt-3 rounded-full`}>
                      <Send className="w-3.5 h-3.5 mr-1.5" /> Open channel
                    </Button>
                  </>
                ) : <p className="text-sm text-muted-foreground italic">Loading…</p>}
              </Card>
            </TabsContent>

            {/* SECURITY COUNCIL — bigger, with E10 */}
            <TabsContent value="sc" className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="text-center py-4 animate-fade-in">
                <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.4em] text-[hsl(207,85%,42%)] font-bold">
                  <Sparkles className="w-3 h-3" /> UN Security Council Chamber <Sparkles className="w-3 h-3" />
                </div>
                <h3 className="serif text-3xl font-black mt-2 bg-[linear-gradient(90deg,hsl(207,85%,42%),hsl(207,60%,30%),hsl(207,85%,42%))] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer">
                  Fifteen Seats. One Veto.
                </h3>
                <p className="text-sm text-muted-foreground mt-2 italic">5 permanent powers · 10 elected members on two-year terms</p>
              </div>

              {/* The horseshoe — visual mock */}
              <Card className="bg-gradient-to-br from-[hsl(207,80%,96%)] via-white to-[hsl(207,80%,96%)] border border-[hsl(207,30%,80%)] rounded-2xl p-6 shadow-inner">
                <div className="text-xs uppercase tracking-wider text-[hsl(207,85%,42%)] mb-4 font-bold flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Permanent Five (P5) — Veto Powers
                </div>
                <div className="grid sm:grid-cols-5 gap-2">
                  {P5.map((c, i) => (
                    <div key={c} className="group relative bg-white rounded-xl p-3 border border-[hsl(207,30%,85%)] hover:border-[hsl(207,85%,42%)] hover:shadow-md transition-all text-center animate-fade-in" style={{ animationDelay: `${i * 60}ms` }}>
                      <div className="text-2xl mb-1">🛑</div>
                      <div className="text-xs font-bold leading-tight">{c}</div>
                      {c === "United States" && <div className="text-[9px] uppercase tracking-wider text-[hsl(0_75%_45%)] font-black mt-0.5">YOU</div>}
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="bg-white border border-[hsl(207,30%,85%)] rounded-2xl p-6">
                <div className="text-xs uppercase tracking-wider text-[hsl(207,85%,42%)] mb-4 font-bold flex items-center gap-2">
                  🪑 Elected Ten (E10) — Two-Year Rotating Terms
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {E10.map((c, i) => (
                    <div key={c} className="bg-[hsl(207,80%,97%)] rounded-xl p-3 border border-[hsl(207,30%,90%)] hover:bg-[hsl(207,80%,93%)] transition-all text-center animate-fade-in" style={{ animationDelay: `${(i + P5.length) * 60}ms` }}>
                      <div className="text-lg mb-0.5">🗳️</div>
                      <div className="text-[11px] font-semibold leading-tight">{c}</div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground mt-4 italic">
                  Non-permanent members are elected by the General Assembly for two-year terms, with regional balance: Africa (3), Asia-Pacific (2), Eastern Europe (1), Latin America/Caribbean (2), Western Europe & Others (2).
                </p>
              </Card>

              <Card className="bg-gradient-to-r from-[hsl(207,85%,42%)] to-[hsl(207,75%,52%)] text-white rounded-2xl p-5 shadow-lg">
                <div className="text-xs uppercase tracking-[0.3em] opacity-90 mb-1 font-bold">Voting Rules</div>
                <ul className="text-sm space-y-1.5 mt-2">
                  <li>• Any P5 member may <span className="font-bold">veto</span> a substantive resolution.</li>
                  <li>• 9 of 15 affirmative votes required to pass.</li>
                  <li>• Abstentions do not count as a veto.</li>
                  <li>• General Assembly resolutions pass by simple majority — no veto.</li>
                  <li>• Procedural votes cannot be vetoed.</li>
                </ul>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {/* Propose dialog */}
        {propOpen && (
          <Dialog open onOpenChange={() => setPropOpen(false)}>
            <DialogContent className="rounded-2xl">
              <DialogHeader><DialogTitle className="serif text-[hsl(207,85%,42%)]">Sponsor a UN Resolution</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Button size="sm" variant={propBody === "general" ? "default" : "outline"} onClick={() => setPropBody("general")} className={propBody === "general" ? `${UN_BLUE} rounded-full` : "rounded-full"}>General Assembly</Button>
                  <Button size="sm" variant={propBody === "security" ? "default" : "outline"} onClick={() => setPropBody("security")} className={propBody === "security" ? `${UN_BLUE} rounded-full` : "rounded-full"}>Security Council</Button>
                </div>
                <Input placeholder="Title (e.g. Resolution on Gaza Ceasefire)" value={propTitle} onChange={e => setPropTitle(e.target.value)} className="rounded-lg" />
                <Textarea rows={5} placeholder="Operative paragraphs — what does the resolution call for?" value={propDesc} onChange={e => setPropDesc(e.target.value)} className="rounded-lg" />
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setPropOpen(false)}>Cancel</Button>
                  <Button onClick={propose} disabled={busy || !propTitle.trim() || !propDesc.trim()} className={`${UN_BLUE} rounded-full`}>
                    {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Vote className="w-4 h-4 mr-2" />}
                    Table Resolution
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {pickerOpen && (
          <Dialog open onOpenChange={() => setPickerOpen(false)}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl">
              <DialogHeader><DialogTitle className="serif text-[hsl(207,85%,42%)]">Choose your UN Ambassador</DialogTitle></DialogHeader>
              {pickerLoading || candidates.length === 0 ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin mr-2" /> Vetting candidates…
                </div>
              ) : (
                <div className="space-y-2">
                  {candidates.map((c: any, i: number) => (
                    <Card key={c.id} className="paper p-3 rounded-xl animate-fade-in" style={{ animationDelay: `${i * 50}ms` }}>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div>
                          <div className="font-bold serif">{c.name}</div>
                          <div className="text-xs text-[hsl(207,85%,42%)] font-semibold">{c.ideology}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs text-muted-foreground">Expected approval</div>
                          <div className="text-lg serif font-bold">{c.expected_approval}</div>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground italic mb-2">{c.persona}</p>
                      <p className="text-xs leading-relaxed mb-2">{c.backstory}</p>
                      <Button size="sm" onClick={() => pickAmbassador(c.id)} disabled={busy} className={`w-full ${UN_BLUE} rounded-full`}>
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
