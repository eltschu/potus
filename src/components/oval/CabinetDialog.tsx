import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, ArrowLeft, UserPlus, UserX, Lock, Users, X as XIcon } from "lucide-react";
import { TwitterDialog } from "@/components/oval/TwitterDialog";
import { toast } from "sonner";
import { getLocale } from "@/lib/locale";
import { yearOf } from "@/lib/eras";
import { mediumForYear } from "@/lib/orgs";

const CATEGORIES_US = [
  { key: "cabinet", label: "Cabinet" },
  { key: "wh_staff", label: "WH Staff" },
  { key: "other", label: "Other" },
];
const CATEGORIES_UK = [
  { key: "cabinet", label: "Cabinet" },
  { key: "wh_staff", label: "No. 10 Staff" },
  { key: "military", label: "Defence" },
  { key: "intel", label: "Intelligence" },
  { key: "institutional", label: "Institutional" },
  { key: "other", label: "Other" },
];

export const CabinetDialog = ({ campaign, onClose, autoOpenSender, onOpenGroupChats }: any) => {
  const [members, setMembers] = useState<any[]>([]);
  const [active, setActive] = useState<any | null>(null);
  const [chatting, setChatting] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [picker, setPicker] = useState<{ role: string; candidates: any[] } | null>(null);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [gcOpen, setGcOpen] = useState(false);
  const [gcMessages, setGcMessages] = useState<any[]>([]);
  const [gcInput, setGcInput] = useState("");
  const [gcBusy, setGcBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const gcScrollRef = useRef<HTMLDivElement>(null);
  const [viewingTwitter, setViewingTwitter] = useState(false);
  const [activeXUser, setActiveXUser] = useState<any | null>(null);

  const openGc = async () => {
    setGcOpen(true);
    const { data } = await supabase.from("chat_messages").select("*")
      .eq("campaign_id", campaign.id).eq("scope", "cabinet_group")
      .order("created_at", { ascending: true });
    setGcMessages(data || []);
    setTimeout(() => gcScrollRef.current?.scrollTo({ top: 99999 }), 80);
  };

  const sendGc = async () => {
    if (!gcInput.trim()) return;
    const text = gcInput; setGcInput(""); setGcBusy(true);
    setGcMessages(m => [...m, { id: crypto.randomUUID(), role: "user", content: text, sender_name: "President", sender_role: "President", scope: "cabinet_group" }]);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "cabinet_group_chat", campaign_id: campaign.id, message: text },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      for (const r of (data.replies || [])) {
        setGcMessages(m => [...m, { id: crypto.randomUUID(), role: "assistant", content: r.content, sender_name: r.name, sender_role: r.role, scope: "cabinet_group" }]);
      }
      setTimeout(() => gcScrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setGcBusy(false); }
  };


  const loadMembers = async () => {
    const { data } = await supabase.from("cabinet_members").select("*").eq("campaign_id", campaign.id).order("role");
    setMembers(data || []);
  };
  useEffect(() => { loadMembers(); }, [campaign.id]);
  useEffect(() => {
    // Always run seed_cabinet on mount — idempotent server-side, backfills any
    // missing roles (e.g. SECCOM/SECEDU for older campaigns).
    if (seeding) return;
    setSeeding(true);
    supabase.functions.invoke("potus-ai", { body: { action: "seed_cabinet", campaign_id: campaign.id } })
      .then(() => { loadMembers(); setSeeding(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.id]);


  // Auto-open the sender's chat when launched from inbox
  useEffect(() => {
    if (!autoOpenSender || members.length === 0 || active) return;
    const m = members.find((x: any) =>
      x.id === autoOpenSender.sender_id ||
      x.name === autoOpenSender.sender_name ||
      x.role === autoOpenSender.sender_role
    );
    if (m) {
      openProfile(m).then(() => setChatting(true));
    }
  }, [autoOpenSender, members]);

  const openProfile = async (m: any) => {
    setActive(m);
    setChatting(false);
    const [{ data }, { data: xu }] = await Promise.all([
      supabase.from("chat_messages").select("*").eq("cabinet_member_id", m.id).order("created_at", { ascending: true }),
      supabase.from("x_users").select("*").eq("campaign_id", campaign.id).eq("cabinet_member_id", m.id).maybeSingle(),
    ]);
    setMessages(data || []);
    setActiveXUser(xu || null);
  };

  const send = async () => {
    if (!input.trim() || !active) return;
    const text = input;
    setInput("");
    setBusy(true);
    setMessages(m => [...m, { role: "user", content: text, id: crypto.randomUUID() }]);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "cabinet_chat", campaign_id: campaign.id, member_id: active.id, message: text },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setMessages(m => [...m, { role: "assistant", content: data.reply, id: crypto.randomUUID() }]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const openPicker = async (role: string) => {
    setPickerLoading(true);
    setPicker({ role, candidates: [] });
    const { data, error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "ensure_pool", campaign_id: campaign.id, role },
    });
    setPickerLoading(false);
    if (error) { toast.error(error.message); setPicker(null); return; }
    setPicker({ role, candidates: data.candidates || [] });
  };

  const pick = async (candId: string) => {
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "appoint_from_pool", campaign_id: campaign.id, candidate_id: candId },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    if (data && data.confirmed === false) {
      const v = data.senate_vote;
      toast.error(v ? `Senate REJECTED ${v.yea}–${v.nay} (needed ${v.majority_needed}). Pick another.` : (data.message || "Rejected by the Senate."));
      // Refresh candidate list — rejected pick is burned.
      openPicker(picker?.role || "");
      return;
    }
    const v = data?.senate_vote;
    toast.success(v ? `Confirmed by Senate ${v.yea}–${v.nay}.` : "Appointed.");
    setPicker(null); setActive(null); loadMembers();
  };

  const sack = async (m: any) => {
    if (!confirm(`Sack ${m.name} (${m.role})? You'll need to pick a replacement from the candidate pool.`)) return;
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "sack", campaign_id: campaign.id, member_id: m.id },
    });
    if (error) return toast.error(error.message);
    toast.success(`${m.name} sacked.`);
    setActive(null); loadMembers();
    openPicker(m.role);
  };

  const apprColor = (a: number) => a >= 60 ? "bg-success" : a >= 45 ? "bg-accent" : a >= 30 ? "bg-destructive/60" : "bg-destructive";

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            {(active || gcOpen) && <button onClick={() => { setActive(null); setChatting(false); setGcOpen(false); }}><ArrowLeft className="w-5 h-5" /></button>}
            {gcOpen ? `${getLocale(campaign.country).cabinetWord} Group Chat` : active ? `${active.name} · ${active.role}` : `${getLocale(campaign.country).cabinetWord} & ${getLocale(campaign.country).staffWord}`}
            {!active && !gcOpen && (
              <Button size="sm" variant="outline" className="ml-auto" onClick={() => { if (onOpenGroupChats) { onClose(); setTimeout(() => onOpenGroupChats(), 0); } else { openGc(); } }}>
                <Users className="w-4 h-4 mr-1.5" /> Group Chats
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        {gcOpen ? (
          <>
            <div ref={gcScrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 bg-background">
              {gcMessages.length === 0 && <p className="text-xs text-muted-foreground text-center italic mt-6">Open the floor — your full cabinet is at the table.</p>}
              {gcMessages.map((m, i) => {
                const prev = gcMessages[i - 1];
                const next = gcMessages[i + 1];
                const isUser = m.role === "user";
                const sameSender = prev && prev.role === m.role && prev.sender_name === m.sender_name;
                const lastOfGroup = !next || next.role !== m.role || next.sender_name !== m.sender_name;
                return (
                  <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"} ${!sameSender ? "mt-3" : ""}`}>
                    <div
                      className={`max-w-[78%] px-3 py-2 text-[13px] leading-snug shadow-sm ${
                        isUser
                          ? `bg-primary text-primary-foreground rounded-2xl ${lastOfGroup ? "rounded-br-md" : ""}`
                          : `bg-secondary text-secondary-foreground rounded-2xl ${lastOfGroup ? "rounded-bl-md" : ""}`
                      }`}
                    >
                      {!isUser && !sameSender && (
                        <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-0.5">{m.sender_role} · {m.sender_name}</div>
                      )}
                      {m.content}
                    </div>
                  </div>
                );
              })}
              {gcBusy && (
                <div className="flex justify-start mt-3">
                  <div className="bg-secondary rounded-2xl rounded-bl-md px-4 py-2.5 flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              )}
            </div>
            <div className="p-2 border-t flex gap-2 bg-secondary/30">
              <Input value={gcInput} onChange={e => setGcInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendGc()}
                placeholder="iMessage the cabinet" disabled={gcBusy} className="rounded-full bg-background" />
              <Button onClick={sendGc} disabled={gcBusy || !gcInput.trim()} size="icon" className="rounded-full shrink-0"><Send className="w-4 h-4" /></Button>
            </div>
          </>

        ) : !active ? (
          <div className="flex-1 overflow-hidden flex flex-col">
            {seeding && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground px-4 pt-3">
                <Loader2 className="w-4 h-4 animate-spin" /> Assembling your team…
              </div>
            )}
            {(() => { const CATEGORIES = getLocale(campaign.country).code === "UK" ? CATEGORIES_UK : CATEGORIES_US; return (
            <Tabs defaultValue="cabinet" className="flex-1 overflow-hidden flex flex-col">
              <TabsList className={`mx-4 mt-3 grid w-auto`} style={{ gridTemplateColumns: `repeat(${CATEGORIES.length}, minmax(0, 1fr))` }}>
                {CATEGORIES.map(c => <TabsTrigger key={c.key} value={c.key}>{c.label}</TabsTrigger>)}
              </TabsList>
              {CATEGORIES.map(cat => (
                <TabsContent key={cat.key} value={cat.key} className="flex-1 overflow-y-auto p-4">
                  {cat.key === "cabinet" && false && (
                    <div className="mb-3 flex justify-end" />
                  )}

                  <div className="grid sm:grid-cols-2 gap-2">
                    {members.filter(m => m.category === cat.key).map(m => {
                      const initials = (m.name || "?").split(/\s+/).map((x:string)=>x[0]).slice(0,2).join("").toUpperCase();
                      return m.vacant ? (
                        <Card key={m.id} className="p-3 border-dashed border-2 border-muted bg-muted/20">
                          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-bold truncate">{m.role}</div>
                          <div className="font-bold serif text-muted-foreground italic text-lg mt-0.5">VACANT</div>
                          <p className="text-xs text-muted-foreground my-2">Position vacant — appoint a successor.</p>
                          <Button size="sm" variant="outline" className="w-full" onClick={() => openPicker(m.role)}>
                            <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Appoint
                          </Button>
                        </Card>
                      ) : (
                        <Card key={m.id} className="relative paper p-3 cursor-pointer hover:shadow-presidential hover:-translate-y-0.5 transition-all overflow-hidden group" onClick={() => openProfile(m)}>
                          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-accent via-accent/60 to-transparent" />
                          <div className="flex items-start gap-2.5">
                            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary to-primary/60 text-primary-foreground flex items-center justify-center font-bold text-sm shrink-0 border-2 border-accent/40 shadow-inner">
                              {initials}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-[9px] uppercase tracking-[0.18em] text-accent font-bold truncate">{m.role}</div>
                              <div className="font-bold serif text-sm leading-tight truncate">{m.name}</div>
                              <div className="text-[10px] uppercase tracking-wider text-accent/80 font-semibold truncate mt-0.5">{m.persona}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-dashed border-border">
                            <span className="text-[9px] uppercase tracking-wider text-muted-foreground shrink-0">Approval</span>
                            <div className="h-1.5 bg-muted rounded flex-1 overflow-hidden">
                              <div className={`h-full ${apprColor(Number(m.approval))}`} style={{ width: `${m.approval}%` }} />
                            </div>
                            <span className="text-[10px] font-bold tabular-nums">{Math.round(Number(m.approval))}</span>
                          </div>
                        </Card>
                      );
                    })}
                    {members.filter(m => m.category === cat.key).length === 0 && !seeding && (
                      <p className="text-sm text-muted-foreground col-span-full text-center py-6">No one in this category.</p>
                    )}
                  </div>

                </TabsContent>
              ))}
            </Tabs>
            ); })()}
          </div>
        ) : !chatting ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="text-[10px] uppercase tracking-wider text-accent font-semibold">{active.role}</div>
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-[10px] text-muted-foreground">Approval</span>
                <div className="h-2 w-24 bg-muted rounded overflow-hidden">
                  <div className={`h-full ${apprColor(Number(active.approval))}`} style={{ width: `${active.approval}%` }} />
                </div>
                <span className="text-xs font-bold">{Math.round(Number(active.approval))}</span>
              </div>
            </div>

            <Card className="paper p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Backstory</div>
              <p className="text-sm leading-relaxed">{active.backstory || active.persona}</p>
            </Card>

            <Card className="paper p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Recent actions</div>
              {(active.last_actions || []).length === 0
                ? <p className="text-xs text-muted-foreground italic">No notable actions yet — advance a week to see what they do.</p>
                : <ul className="space-y-1.5">
                    {(active.last_actions || []).slice(0, 8).map((a: any, i: number) => (
                      <li key={i} className="text-xs"><span className="text-accent font-bold mr-2">W{a.week}</span>{a.action}</li>
                    ))}
                  </ul>}
            </Card>

            {(() => {
              const year = yearOf(campaign.start_year || 2026, campaign.current_week);
              const isXEra = mediumForYear(year) === "x";
              if (isXEra) {
                return (
                  <Button
                    onClick={() => setViewingTwitter(true)}
                    className="w-full h-12 text-base font-bold bg-sky-500 hover:bg-sky-600 text-white shadow-md rounded-md"
                  >
                    <XIcon className="w-5 h-5 mr-2" /> View Twitter
                  </Button>
                );
              }
              const statements = (active.member_tweets || []) as any[];
              return (
                <Card className="paper p-4">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Statements</div>
                  {statements.length === 0
                    ? <p className="text-xs text-muted-foreground italic">No public statements on record yet.</p>
                    : <ul className="space-y-2">
                        {statements.slice(0, 12).map((mt: any, i: number) => (
                          <li key={i} className="text-sm border-l-2 border-accent pl-2.5">
                            <div className="text-[10px] uppercase tracking-wider text-accent font-bold">W{mt.week}</div>
                            <p className="leading-snug">{mt.content}</p>
                          </li>
                        ))}
                      </ul>}
                </Card>
              );
            })()}

            <div className="flex gap-2 flex-wrap">
              <Button onClick={() => setChatting(true)} className="flex-1 bg-gradient-gold text-accent-foreground">
                <Send className="w-4 h-4 mr-2" /> Chat & influence
              </Button>
              {active.appointable && active.role !== "Vice President" && (
                <>
                  <Button variant="outline" onClick={() => openPicker(active.role)}>
                    <UserPlus className="w-4 h-4 mr-2" /> Replace
                  </Button>
                  <Button variant="destructive" onClick={() => sack(active)}>
                    <UserX className="w-4 h-4 mr-2" /> Sack
                  </Button>
                </>
              )}
              {active.role === "Vice President" && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground italic px-3 py-2 border border-dashed border-border rounded">
                  <Lock className="w-3.5 h-3.5" />
                  Elected on the same ticket — only Congress can remove the VP (impeachment).
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="px-4 py-2 border-b bg-secondary/40 text-center">
              <div className="text-xs font-semibold">{active.role}</div>
              <div className="text-[10px] text-muted-foreground italic line-clamp-1">{active.persona}</div>
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 bg-background">
              {messages.length === 0 && <p className="text-xs text-muted-foreground text-center italic mt-6">Press them on policy, ask for intel, give orders.</p>}
              {messages.map((m, i) => {
                const prev = messages[i - 1];
                const next = messages[i + 1];
                const isUser = m.role === "user";
                const firstOfGroup = !prev || prev.role !== m.role;
                const lastOfGroup = !next || next.role !== m.role;
                return (
                  <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"} ${firstOfGroup ? "mt-3" : ""}`}>
                    <div
                      className={`max-w-[78%] px-3 py-2 text-[13px] leading-snug shadow-sm ${
                        isUser
                          ? `bg-primary text-primary-foreground rounded-2xl ${lastOfGroup ? "rounded-br-md" : ""}`
                          : `bg-secondary text-secondary-foreground rounded-2xl ${lastOfGroup ? "rounded-bl-md" : ""}`
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                );
              })}
              {busy && (
                <div className="flex justify-start mt-3">
                  <div className="bg-secondary rounded-2xl rounded-bl-md px-4 py-2.5 flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              )}
            </div>
            <div className="p-2 border-t flex gap-2 bg-secondary/30">
              <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                placeholder="iMessage" disabled={busy} className="rounded-full bg-background" />
              <Button onClick={send} disabled={busy || !input.trim()} size="icon" className="rounded-full shrink-0"><Send className="w-4 h-4" /></Button>
            </div>
          </>

        )}

        {picker && (
          <Dialog open onOpenChange={() => setPicker(null)}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Choose a {picker.role}</DialogTitle></DialogHeader>
              {pickerLoading || picker.candidates.length === 0
                ? <div className="flex items-center justify-center py-10 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Vetting candidates…</div>
                : <div className="space-y-2">
                    {picker.candidates.map((c: any) => (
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
                        <Button size="sm" onClick={() => pick(c.id)} disabled={busy} className="w-full">Appoint {c.name.split(" ").slice(-1)[0]}</Button>
                      </Card>
                    ))}
                  </div>}
            </DialogContent>
          </Dialog>
        )}
      </DialogContent>
      {viewingTwitter && active && (
        <TwitterDialog
          campaign={campaign}
          onClose={() => setViewingTwitter(false)}
          secretary={{ ...active, x_user: activeXUser }}
        />
      )}
    </Dialog>
  );
};
