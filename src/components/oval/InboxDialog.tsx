import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, AlertCircle, Reply, ArrowLeft, Inbox as InboxIcon, Star } from "lucide-react";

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

  const initials = (name: string) =>
    name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();

  const avatarColor = (name: string) => {
    const colors = ["bg-primary", "bg-accent", "bg-success", "bg-destructive", "bg-primary-glow"];
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % colors.length;
    return colors[h];
  };

  const fmtDate = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    return sameDay
      ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      : d.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  const unreadCount = items.filter(i => !i.read).length;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl h-[85vh] flex flex-col p-0 overflow-hidden">
        {/* Email-client header bar */}
        <DialogHeader className="px-4 py-3 border-b bg-secondary/40">
          <DialogTitle className="serif text-xl flex items-center gap-2">
            {active && (
              <button onClick={() => setActive(null)} className="hover:bg-muted rounded p-1 -ml-1">
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            {!active && <InboxIcon className="w-5 h-5 text-accent" />}
            {active ? (
              <span className="truncate">{active.subject}</span>
            ) : (
              <>
                Inbox
                {unreadCount > 0 && (
                  <span className="text-xs font-sans font-normal text-muted-foreground">
                    ({unreadCount} unread)
                  </span>
                )}
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        {!active ? (
          <div className="flex-1 overflow-y-auto bg-background">
            {items.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-12 italic px-6">
                No messages. Officials and foreign leaders may write you between weeks.
              </p>
            )}
            <ul className="divide-y divide-border">
              {items.map(m => (
                <li
                  key={m.id}
                  onClick={() => open(m)}
                  className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-secondary/40 ${
                    !m.read ? "bg-accent/5" : ""
                  }`}
                >
                  {/* Unread dot */}
                  <div className="pt-2 w-2 shrink-0">
                    {!m.read && <div className="w-2 h-2 rounded-full bg-accent" />}
                  </div>
                  {/* Avatar */}
                  <div className={`w-9 h-9 rounded-full ${avatarColor(m.sender_name)} text-primary-foreground flex items-center justify-center text-xs font-bold shrink-0`}>
                    {initials(m.sender_name)}
                  </div>
                  {/* Body */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`min-w-0 flex-1 text-sm break-words ${!m.read ? "font-bold" : "font-medium"}`}>
                        {m.sender_name}
                        <span className="block sm:inline font-normal text-muted-foreground sm:ml-1.5 text-xs">
                          · {m.sender_role}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {m.urgency === "urgent" && (
                          <AlertCircle className="w-3.5 h-3.5 text-destructive" />
                        )}
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {fmtDate(m.created_at)}
                        </span>
                      </div>
                    </div>
                    <div className={`truncate text-sm ${!m.read ? "font-semibold" : ""}`}>
                      {m.subject}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                      {m.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto bg-background">
            {/* Email "header card" */}
            <div className="px-5 py-4 border-b">
              <div className="flex items-start gap-3">
                <div className={`w-11 h-11 rounded-full ${avatarColor(active.sender_name)} text-primary-foreground flex items-center justify-center text-sm font-bold shrink-0`}>
                  {initials(active.sender_name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="font-bold serif text-base">{active.sender_name}</div>
                    <Badge className={urgencyBadge(active.urgency) + " text-[10px]"}>
                      {active.urgency === "urgent" && <AlertCircle className="w-3 h-3 mr-1" />}
                      {active.urgency}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    &lt;{active.sender_role}&gt;
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    to <span className="font-medium">Mr. President</span> · Week {active.week} · {fmtDate(active.created_at)}
                  </div>
                </div>
              </div>
              {active.related_event_title && (
                <div className="text-xs italic text-muted-foreground border-l-2 border-accent pl-2 mt-3">
                  Re: {active.related_event_title}
                </div>
              )}
            </div>
            {/* Email body */}
            <div className="px-5 py-5 whitespace-pre-line text-sm leading-relaxed serif">
              {active.body}
            </div>
            <div className="px-5 pb-5">
              <Button onClick={reply} variant="outline" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground">
                <Reply className="w-4 h-4 mr-2" /> Reply via chat
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
