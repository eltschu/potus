import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Crown, Send, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const SecPotusChat = ({ campaign, onClose }: any) => {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = async () => {
    const { data } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("campaign_id", campaign.id)
      .eq("scope", "potus_to_sec")
      .order("created_at");
    setMessages(data || []);
  };
  useEffect(() => { load(); }, [campaign.id]);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }); }, [messages]);

  const send = async () => {
    if (!input.trim() || sending) return;
    setSending(true);
    const text = input.trim();
    setInput("");
    try {
      await supabase.from("chat_messages").insert({
        campaign_id: campaign.id,
        scope: "potus_to_sec",
        role: "user",
        content: text,
        sender_name: campaign.player_name,
        sender_role: campaign.secretary_role,
      });
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "potus_chat", campaign_id: campaign.id, message: text },
      });
      if (error || data?.error) throw new Error(error?.message || data.error);
      await load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            <Crown className="w-5 h-5 text-accent" />
            President {campaign.president_name}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">{campaign.potus_persona?.short_bio}</p>
        </DialogHeader>
        <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 py-4">
          {messages.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-8">
              The president is at his desk. Open with a question or briefing.
            </div>
          )}
          {messages.map((m: any) => (
            <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "bg-accent text-accent-foreground" : "paper"}`}>
                <div className="text-[10px] uppercase tracking-wider opacity-60 mb-1">
                  {m.role === "user" ? "You" : `Pres. ${campaign.president_name}`}
                </div>
                <div className="whitespace-pre-wrap">{m.content}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2 pt-2 border-t">
          <Input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            placeholder="Mr. President…"
            disabled={sending}
          />
          <Button onClick={send} disabled={sending || !input.trim()}>
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
