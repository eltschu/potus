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
      <DialogContent className="max-w-2xl h-[90dvh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="pl-4 pr-14 py-3 border-b bg-secondary/40 text-center">
          <DialogTitle className="serif text-lg flex items-center justify-center gap-2">
            <Crown className="w-4 h-4 text-accent" />
            President {campaign.president_name}
          </DialogTitle>
          <p className="text-[10px] text-muted-foreground">{campaign.potus_persona?.short_bio}</p>
        </DialogHeader>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 bg-background">
          {messages.length === 0 && (
            <div className="text-center text-xs text-muted-foreground py-8 italic">
              The president is at his desk. Open with a question or briefing.
            </div>
          )}
          {messages.map((m: any, i: number) => {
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
                  <div className="whitespace-pre-wrap break-words">{m.content}</div>
                </div>
              </div>
            );
          })}
          {sending && (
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
            onKeyDown={e => e.key === "Enter" && send()}
             placeholder="Message the President"
            disabled={sending}
            className="rounded-full bg-background"
          />
          <Button aria-label="Send message" onClick={send} disabled={sending || !input.trim()} size="icon" className="rounded-full shrink-0">
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
