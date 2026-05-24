import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, AlertCircle, Reply, ArrowLeft } from "lucide-react";

export const InboxDialog = ({ campaign, onClose, onChange, onOpenSender }: any) => {
  const [items, setItems] = useState<any[]>([]);
  const [active, setActive] = useState<any | null>(null);

  const load = async () => {
    const { data } = await supabase.from("inbox_messages").select("*")
      .eq("campaign_id", campaign.id)
      .order("created_at", { ascending: false }).limit(40);
    setItems(data || []);
  };
  useEffect(() => { load(); }, [campaign.id]);

  const open = async (m: any) => {
    setActive(m);
    if (!m.read) {
      await supabase.from("inbox_messages").update({ read: true }).eq("id", m.id);
      onChange?.();
      load();
    }
  };

  const reply = () => {
    if (!active) return;
    onClose();
    onOpenSender?.(active);
  };

  const urgencyBadge = (u: string) => u === "urgent"
    ? "bg-destructive text-destructive-foreground"
    : u === "low" ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground";

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl h-[85vh] flex flex-col p-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            {active && <button onClick={() => setActive(null)}><ArrowLeft className="w-5 h-5" /></button>}
            <Mail className="w-5 h-5 text-accent" />
            {active ? active.subject : "Presidential Inbox"}
          </DialogTitle>
        </DialogHeader>

        {!active ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {items.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-10 italic">
                No messages. Officials and foreign leaders may write you between weeks.
              </p>
            )}
            {items.map(m => (
              <Card key={m.id} onClick={() => open(m)}
                className={`paper p-3 cursor-pointer hover:shadow-presidential transition-all ${!m.read ? "border-l-4 border-accent" : "opacity-70"}`}>
                <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.sender_role}</div>
                    <div className="font-bold serif text-sm truncate">{m.sender_name}</div>
                  </div>
                  <Badge className={urgencyBadge(m.urgency) + " text-[10px] shrink-0"}>
                    {m.urgency === "urgent" && <AlertCircle className="w-3 h-3 mr-1" />}
                    {m.urgency}
                  </Badge>
                </div>
                <div className="text-sm font-semibold">{m.subject}</div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{m.body}</p>
                <div className="text-[10px] text-muted-foreground mt-1">Week {m.week}</div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{active.sender_role}</div>
                <div className="font-bold serif text-lg">{active.sender_name}</div>
              </div>
              <Badge className={urgencyBadge(active.urgency)}>{active.urgency}</Badge>
            </div>
            {active.related_event_title && (
              <div className="text-xs italic text-muted-foreground border-l-2 border-accent pl-2">
                Re: {active.related_event_title}
              </div>
            )}
            <div className="bg-secondary/40 border border-border rounded p-4 whitespace-pre-line text-sm leading-relaxed">
              {active.body}
            </div>
            <Button onClick={reply} className="bg-gradient-presidential text-primary-foreground">
              <Reply className="w-4 h-4 mr-2" /> Open chat with {active.sender_name.split(" ")[0]}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
