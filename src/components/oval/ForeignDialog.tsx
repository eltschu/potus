import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ArrowLeft, Send, Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { WorldCountryMap } from "./WorldCountryMap";
import { hasAf1Mod, af1UsedThisWeek } from "@/lib/af1";
import { Af1EngagementDialog } from "./Af1EngagementDialog";
import { Plane } from "lucide-react";

export const ForeignDialog = ({ campaign, onClose, autoOpenSender }: any) => {
  const af1On = hasAf1Mod(campaign);
  const af1Used = af1On && af1UsedThisWeek(campaign.id, campaign.current_week);
  const [engageActor, setEngageActor] = useState<any | null>(null);
  const [actors, setActors] = useState<any[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [conflicts, setConflicts] = useState<any[]>([]);
  const [active, setActive] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    const [{ data }, { data: cf }] = await Promise.all([
      supabase.from("world_actors").select("*").eq("campaign_id", campaign.id).order("relation", { ascending: false }),
      supabase.from("conflicts").select("enemy,status").eq("campaign_id", campaign.id),
    ]);
    setActors(data || []);
    setConflicts(cf || []);
  };
  useEffect(() => { load(); }, [campaign.id]);
  useEffect(() => {
    if (actors.length === 0 && !seeding) {
      setSeeding(true);
      supabase.functions.invoke("potus-ai", { body: { action: "seed_world", campaign_id: campaign.id } })
        .then(() => { load(); setSeeding(false); });
    }
  }, [actors.length]);

  // Auto-open the sender's chat when launched from inbox
  useEffect(() => {
    if (!autoOpenSender || actors.length === 0 || active) return;
    const a = actors.find((x: any) =>
      x.id === autoOpenSender.sender_id ||
      x.name === autoOpenSender.sender_name
    );
    if (a) open(a);
  }, [autoOpenSender, actors]);

  const open = async (a: any) => {
    if (af1On) {
      if (af1Used) { toast.error("Air Force One already engaged this week."); return; }
      setEngageActor(a);
      return;
    }
    setActive(a);
    const { data } = await supabase.from("chat_messages").select("*")
      .eq("world_actor_id", a.id).order("created_at", { ascending: true });
    setMessages(data || []);
  };

  const send = async () => {
    if (!input.trim() || !active) return;
    const text = input;
    setInput("");
    setBusy(true);
    setMessages(m => [...m, { role: "user", content: text, id: crypto.randomUUID() }]);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "world_chat", campaign_id: campaign.id, actor_id: active.id, message: text },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setMessages(m => [...m, { role: "assistant", content: data.reply, id: crypto.randomUUID() }]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) {
      toast.error(e.message);
    } finally { setBusy(false); }
  };

  const tone = (s: number) => s >= 75 ? "bg-success" : s >= 50 ? "bg-accent" : s >= 30 ? "bg-destructive/60" : "bg-destructive";

  const renderList = (filter: (a: any) => boolean) => {
    const list = actors.filter(filter);
    return (
      <div className="grid sm:grid-cols-2 gap-2">
        {list.map(a => (
          <Card key={a.id} className="paper p-3 cursor-pointer hover:shadow-presidential transition-all" onClick={() => open(a)}>
            <div className="flex items-center justify-between mb-1 gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-accent font-semibold truncate flex items-center gap-1">
                  {a.is_key && <Star className="w-2.5 h-2.5 fill-accent" />}
                  {a.country || a.kind}
                </div>
                <div className="font-bold serif text-sm truncate">{a.name}</div>
                <div className="text-[10px] text-muted-foreground truncate">{a.title}</div>
              </div>
              <span className="text-xs font-bold shrink-0">{a.relation}</span>
            </div>
            <div className="h-1.5 bg-muted rounded overflow-hidden">
              <div className={`h-full ${tone(a.relation)}`} style={{ width: `${a.relation}%` }} />
            </div>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90dvh] flex flex-col p-0">
        <DialogHeader className="pl-4 pr-14 py-4 border-b">
          <DialogTitle className="serif text-xl sm:text-2xl flex flex-wrap items-center gap-2 leading-tight">
            {active && <button onClick={() => setActive(null)}><ArrowLeft className="w-5 h-5" /></button>}
            {active ? `${active.name} · ${active.title}` : "Foreign Relations"}
          </DialogTitle>
        </DialogHeader>

        {af1On && !active && (
          <div className={`mx-4 mt-3 p-2.5 rounded border text-xs flex items-center gap-2 ${af1Used ? "border-destructive/40 bg-destructive/10 text-destructive" : "border-accent/40 bg-accent/10"}`}>
            <Plane className="w-4 h-4 shrink-0" />
            <span>
              <span className="font-bold">Air Force One mod:</span>{" "}
              {af1Used ? "Already engaged a leader this week — advance the week first." : "Pick a leader to fly to them or invite them over. One per week."}
            </span>
          </div>
        )}

        {!active ? (
          <div className="flex-1 overflow-hidden flex flex-col">
            {seeding && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground px-4 pt-3">
                <Loader2 className="w-4 h-4 animate-spin" /> Briefing diplomats…
              </div>
            )}
            <Tabs defaultValue="map" className="flex-1 overflow-hidden flex flex-col">
              <TabsList className="mx-4 mt-3 grid h-auto grid-cols-2 sm:grid-cols-4 w-auto">
                <TabsTrigger value="map">Map</TabsTrigger>
                <TabsTrigger value="key">Key Powers</TabsTrigger>
                <TabsTrigger value="all">All Countries</TabsTrigger>
                <TabsTrigger value="orgs">Organizations</TabsTrigger>
              </TabsList>
              <TabsContent value="map" className="flex-1 overflow-y-auto p-4">
                <WorldCountryMap
                  actors={actors.filter(a => a.kind === "country").map(a => ({ country: a.country, relation: a.relation, stance: a.stance }))}
                  conflicts={conflicts}
                  year={(campaign.start_year || 2026) + Math.floor(Math.max(0, (campaign.current_week || 1) - 1) / 52)}
                  flags={((campaign as any).mods) || {}}
                  selfCountry={campaign.country === "UK" ? "United Kingdom" : "United States"}
                  onSelect={(_c, a) => {
                    if (!a) return;
                    const full = actors.find(x => (x.country || "").toLowerCase() === (a.country || "").toLowerCase());
                    if (full) open(full);
                  }}
                />
              </TabsContent>
              <TabsContent value="key" className="flex-1 overflow-y-auto p-4">
                {renderList(a => a.kind === "country" && a.is_key)}
              </TabsContent>
              <TabsContent value="all" className="flex-1 overflow-y-auto p-4">
                {renderList(a => a.kind === "country")}
              </TabsContent>
              <TabsContent value="orgs" className="flex-1 overflow-y-auto p-4">
                {renderList(a => a.kind === "organization")}
              </TabsContent>
            </Tabs>
          </div>
        ) : (
          <>
            <div className="px-4 py-2 border-b bg-secondary/40 text-center">
              <div className="text-xs font-semibold">{active.persona}</div>
              <div className="text-[10px] text-muted-foreground">Relation {active.relation}/100 · {active.country || active.kind}</div>
            </div>
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 bg-background">
              {messages.length === 0 && <p className="text-xs text-muted-foreground text-center italic mt-6">Open diplomatic channel…</p>}
              {messages.map((m, i) => {
                const prev = messages[i - 1];
                const next = messages[i + 1];
                const isUser = m.role === "user";
                const firstOfGroup = !prev || prev.role !== m.role;
                const lastOfGroup = !next || next.role !== m.role;
                return (
                  <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"} ${firstOfGroup ? "mt-3" : ""}`}>
                    <div
                      className={`max-w-[78%] break-words px-3 py-2 text-[13px] leading-snug shadow-sm ${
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
              <Input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                placeholder="iMessage"
                disabled={busy}
                className="rounded-full bg-background"
              />
              <Button onClick={send} disabled={busy || !input.trim()} size="icon" className="rounded-full shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </>
        )}
        {engageActor && (
          <Af1EngagementDialog
            campaign={campaign}
            actor={engageActor}
            onClose={() => setEngageActor(null)}
            onScheduled={() => { /* AF1 state saved; Oval will pick it up after week advance */ }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
