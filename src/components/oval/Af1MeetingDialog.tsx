import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Plane, Building2 } from "lucide-react";
import { toast } from "sonner";
import { loadAf1, saveAf1 } from "@/lib/af1";

/** One-shot meeting chat with a foreign leader after AF1 travel/invite. */
export const Af1MeetingDialog = ({ campaign, actorId, mode, onClose }: any) => {
  const [actor, setActor] = useState<any | null>(null);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data: a } = await supabase.from("world_actors").select("*").eq("id", actorId).single();
      setActor(a);
      const { data: m } = await supabase.from("chat_messages").select("*").eq("world_actor_id", actorId).order("created_at", { ascending: true });
      setMsgs(m || []);
    })();
  }, [actorId]);

  const send = async () => {
    if (!input.trim()) return;
    const text = input; setInput(""); setBusy(true);
    setMsgs(m => [...m, { id: crypto.randomUUID(), role: "user", content: text }]);
    try {
      const isUK = campaign.country === "UK";
      const leader = isUK ? "the UK Prime Minister" : "POTUS";
      const homeVenue = isUK ? "10 Downing Street" : "the White House";
      const aircraft = isUK ? "RAF Voyager" : "AF1";
      const prefix = mode === "visit" ? `[${aircraft} BILATERAL — ${leader} visiting your country] ` : `[${aircraft} BILATERAL — meeting at ${homeVenue}] `;
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "world_chat", campaign_id: campaign.id, actor_id: actorId, message: prefix + text },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setMsgs(m => [...m, { id: crypto.randomUUID(), role: "assistant", content: data.reply }]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  const finish = () => {
    const s = loadAf1(campaign.id);
    saveAf1(campaign.id, { ...s, in_session: null, last_used_week: campaign.current_week });
    onClose();
  };

  if (!actor) return null;
  const isUK = campaign.country === "UK";
  const Icon = mode === "visit" ? Plane : Building2;
  const venue = mode === "visit"
    ? `Aboard ${isUK ? "RAF Voyager" : "Air Force One"} — ${actor.country || ""}`
    : (isUK ? "No. 10 Bilateral" : "Oval Office Bilateral");

  return (
    <Dialog open onOpenChange={finish}>
      <DialogContent className="max-w-2xl h-[85vh] flex flex-col p-0">
        <DialogHeader className="p-4 border-b bg-gradient-to-r from-primary/20 to-accent/20">
          <DialogTitle className="flex items-center gap-2 serif text-xl">
            <Icon className="w-5 h-5 text-accent" /> {venue} · {actor.name}
          </DialogTitle>
          <p className="text-[11px] text-muted-foreground">One-on-one — closes when you leave. No second meeting until next week.</p>
        </DialogHeader>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
          {msgs.length === 0 && <p className="text-xs italic text-center text-muted-foreground mt-6">{actor.name} is seated. Open with your message.</p>}
          {msgs.map(m => (
            <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"} mt-2`}>
              <div className={`max-w-[78%] px-3 py-2 text-[13px] rounded-2xl ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>{m.content}</div>
            </div>
          ))}
        </div>
        <div className="p-2 border-t flex gap-2 bg-secondary/30">
          <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
            placeholder="Speak privately…" disabled={busy} className="rounded-full bg-background" />
          <Button onClick={send} disabled={busy || !input.trim()} size="icon" className="rounded-full shrink-0"><Send className="w-4 h-4" /></Button>
          <Button onClick={finish} variant="outline" className="rounded-full">End meeting</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
