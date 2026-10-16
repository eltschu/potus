import { useEffect, useMemo, useRef, useState } from "react";
import { invokeAI } from '@/lib/aiClient';
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, ArrowLeft, Users, Globe, Send, X, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useIsPremium } from "@/hooks/useIsPremium";
import { useIsUltimate } from "@/hooks/useIsUltimate";
import { PremiumLockDialog } from "@/components/PremiumLockDialog";
import { UltimateTag } from "@/components/UltimateTag";

type GC = { id: string; name: string; scope: "cabinet" | "foreign" | "mixed"; created_at: string };
type Msg = { id: string; role: "user" | "assistant"; content: string; sender_name?: string; sender_role?: string };

export const GroupChatsDialog = ({ campaign, onClose }: any) => {
  const { isPremium } = useIsPremium();
  const { isUltimate } = useIsUltimate();
  const [chats, setChats] = useState<GC[]>([]);
  const [active, setActive] = useState<GC | "cabinet_default" | null>(null);
  const [creating, setCreating] = useState(false);
  const [premiumLock, setPremiumLock] = useState<{ feature: string; tier?: "premium" | "ultimate" } | null>(null);

  // chat surface
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [members, setMembers] = useState<{ name: string; role: string }[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadChats = async () => {
    const { data } = await supabase.from("group_chats").select("*")
      .eq("campaign_id", campaign.id).order("created_at", { ascending: true });
    setChats((data as GC[]) || []);
  };
  useEffect(() => { loadChats(); }, [campaign.id]);

  const openChat = async (gc: GC | "cabinet_default") => {
    setActive(gc);
    setMsgs([]); setMembers([]);
    if (gc === "cabinet_default") {
      const { data } = await supabase.from("chat_messages").select("*")
        .eq("campaign_id", campaign.id).eq("scope", "cabinet_group")
        .order("created_at", { ascending: true });
      setMsgs((data as any) || []);
      return;
    }
    const [msgRes, memRes] = await Promise.all([
      supabase.from("chat_messages").select("*").eq("campaign_id", campaign.id)
        .eq("scope", `group:${gc.id}`).order("created_at", { ascending: true }),
      supabase.from("group_chat_members").select("*").eq("group_chat_id", gc.id),
    ]);
    setMsgs((msgRes.data as any) || []);
    // hydrate member names
    const cabIds = (memRes.data || []).filter((m: any) => m.member_kind === "cabinet").map((m: any) => m.member_id);
    const worldIds = (memRes.data || []).filter((m: any) => m.member_kind === "world").map((m: any) => m.member_id);
    const [cabRes, worldRes] = await Promise.all([
      cabIds.length ? supabase.from("cabinet_members").select("name,role").in("id", cabIds) : Promise.resolve({ data: [] } as any),
      worldIds.length ? supabase.from("world_actors").select("name,title").in("id", worldIds) : Promise.resolve({ data: [] } as any),
    ]);
    setMembers([
      ...(cabRes.data || []).map((x: any) => ({ name: x.name, role: x.role })),
      ...(worldRes.data || []).map((x: any) => ({ name: x.name, role: x.title })),
    ]);
  };

  const send = async () => {
    if (!input.trim() || !active) return;
    const text = input; setInput(""); setBusy(true);
    setMsgs(m => [...m, { id: crypto.randomUUID(), role: "user", content: text, sender_name: "President", sender_role: "President" }]);
    try {
      let body: any;
      if (active === "cabinet_default") {
        body = { action: "cabinet_group_chat", campaign_id: campaign.id, message: text };
      } else if (active.scope === "foreign") {
        body = { action: "world_group_chat", campaign_id: campaign.id, group_chat_id: active.id, message: text };
      } else {
        body = { action: "cabinet_group_chat", campaign_id: campaign.id, group_chat_id: active.id, message: text };
      }
      const { data, error } = await invokeAI(body);
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      for (const r of (data.replies || [])) {
        setMsgs(m => [...m, { id: crypto.randomUUID(), role: "assistant", content: r.content, sender_name: r.name, sender_role: r.role }]);
      }
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl h-[88vh] flex flex-col p-0">
        <DialogHeader className="p-4 border-b">
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            {active && <button onClick={() => setActive(null)}><ArrowLeft className="w-5 h-5" /></button>}
            {active === "cabinet_default" ? "Cabinet Group Chat" :
              active ? `${active.name}` : "Group Chats"}
            {!active && (
              <button
                onClick={() => {
                  if (!isPremium) { setPremiumLock({ feature: "Custom group chats" }); return; }
                  setCreating(true);
                }}
                className="ml-auto p-2 rounded-full bg-gradient-to-br from-accent to-accent/70 text-accent-foreground shadow hover:scale-105 transition-all"
                aria-label="New group chat"
              >
                {isPremium ? <Plus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </button>
            )}
          </DialogTitle>
        </DialogHeader>

        {!active ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-2 animate-fade-in">
            <Card
              onClick={() => openChat("cabinet_default")}
              className="paper p-3 cursor-pointer hover:shadow-presidential hover:-translate-y-0.5 transition-all border-l-4 border-l-accent flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/60 text-primary-foreground flex items-center justify-center font-bold shadow-md">
                <Users className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold serif text-sm">Cabinet</div>
                <div className="text-[11px] text-muted-foreground">Default chat with your full cabinet.</div>
              </div>
              <span className="text-[10px] uppercase tracking-wider text-accent font-bold">PINNED</span>
            </Card>
            {chats.length === 0 && (
              <div className="text-center mt-10 space-y-2">
                <Users className="w-10 h-10 mx-auto text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground italic">No custom chats yet. {isPremium ? "Tap + to start one." : "Premium feature."}</p>
              </div>
            )}
            {chats.map((gc, i) => (
              <Card key={gc.id} onClick={() => openChat(gc)} style={{ animationDelay: `${i * 40}ms` }} className="paper p-3 cursor-pointer hover:shadow-presidential hover:-translate-y-0.5 transition-all flex items-center gap-3 animate-fade-in">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent/70 to-accent/30 text-accent-foreground flex items-center justify-center font-bold shadow-md">
                  {gc.scope === "foreign" ? <Globe className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold serif text-sm flex items-center gap-2">
                    {gc.name}
                    {gc.scope === "foreign" && <UltimateTag />}
                  </div>
                  <div className="text-[11px] text-muted-foreground capitalize">{gc.scope === "foreign" ? "Foreign leaders" : gc.scope === "mixed" ? "Mixed" : "Cabinet"}</div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); if (!confirm(`Delete "${gc.name}"?`)) return; supabase.from("group_chats").delete().eq("id", gc.id).then(() => loadChats()); }}
                  className="text-muted-foreground hover:text-destructive p-1"
                  aria-label="Delete chat"
                ><X className="w-4 h-4" /></button>
              </Card>
            ))}
          </div>
        ) : (
          <>
            {members.length > 0 && (
              <div className="px-4 py-2 border-b bg-secondary/30 text-[11px] text-muted-foreground truncate">
                <span className="font-semibold mr-1">In the room:</span>
                {members.map(m => `${m.name}`).join(", ")}
              </div>
            )}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 bg-background">
              {msgs.length === 0 && <p className="text-xs text-muted-foreground text-center italic mt-6">Open the floor — they're listening.</p>}
              {msgs.map((m, i) => {
                const prev = msgs[i - 1];
                const next = msgs[i + 1];
                const isUser = m.role === "user";
                const sameSender = prev && prev.role === m.role && prev.sender_name === m.sender_name;
                const lastOfGroup = !next || next.role !== m.role || next.sender_name !== m.sender_name;
                return (
                  <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"} ${!sameSender ? "mt-3" : ""} animate-fade-in`}>
                    <div className={`max-w-[78%] px-3 py-2 text-[13px] leading-snug shadow-sm ${
                      isUser
                        ? `bg-gradient-to-br from-primary to-primary/85 text-primary-foreground rounded-2xl ${lastOfGroup ? "rounded-br-md" : ""}`
                        : `bg-secondary text-secondary-foreground rounded-2xl ${lastOfGroup ? "rounded-bl-md" : ""}`}`}>
                      {!isUser && !sameSender && (
                        <div className="text-[10px] uppercase tracking-wider text-accent font-semibold mb-0.5">{m.sender_role} · {m.sender_name}</div>
                      )}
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
                placeholder="iMessage the group" disabled={busy} className="rounded-full bg-background" />
              <Button onClick={send} disabled={busy || !input.trim()} size="icon" className="rounded-full shrink-0"><Send className="w-4 h-4" /></Button>
            </div>
          </>
        )}

        {creating && (
          <NewGroupChatModal
            campaign={campaign}
            isUltimate={isUltimate}
            onLockedUltimate={(f) => { setPremiumLock({ feature: f, tier: "ultimate" }); setCreating(false); }}
            onClose={() => setCreating(false)}
            onCreated={() => { setCreating(false); loadChats(); }}
          />
        )}
        {premiumLock && <PremiumLockDialog feature={premiumLock.feature} tier={premiumLock.tier} onClose={() => setPremiumLock(null)} />}
      </DialogContent>
    </Dialog>
  );
};

function NewGroupChatModal({ campaign, isUltimate, onClose, onCreated, onLockedUltimate }: any) {
  const [name, setName] = useState("");
  const [tab, setTab] = useState<"cabinet" | "foreign">("cabinet");
  const [cabinet, setCabinet] = useState<any[]>([]);
  const [world, setWorld] = useState<any[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [pickedKind, setPickedKind] = useState<Record<string, "cabinet" | "world">>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("cabinet_members").select("id,name,role,category,vacant").eq("campaign_id", campaign.id).eq("vacant", false).then(({ data }: any) => setCabinet(data || []));
    supabase.from("world_actors").select("id,name,title,country,kind").eq("campaign_id", campaign.id).order("relation", { ascending: false }).then(({ data }: any) => setWorld(data || []));
  }, [campaign.id]);

  const toggle = (id: string, kind: "cabinet" | "world") => {
    const next = new Set(picked);
    if (next.has(id)) { next.delete(id); } else { next.add(id); }
    setPicked(next);
    setPickedKind(p => ({ ...p, [id]: kind }));
  };

  const list = tab === "cabinet" ? cabinet : world;

  const create = async () => {
    if (!name.trim()) { toast.error("Name your group chat."); return; }
    if (picked.size < 1) { toast.error("Pick at least one member."); return; }
    const hasForeign = Array.from(picked).some(id => pickedKind[id] === "world");
    const hasCabinet = Array.from(picked).some(id => pickedKind[id] === "cabinet");
    if (hasForeign && !isUltimate) { onLockedUltimate("Foreign-leader group chats"); return; }
    setSaving(true);
    const scope = hasForeign && hasCabinet ? "mixed" : hasForeign ? "foreign" : "cabinet";
    const { data: { user } } = await supabase.auth.getUser();
    const { data: gc, error } = await supabase.from("group_chats").insert({
      campaign_id: campaign.id, user_id: user!.id, name: name.trim(), scope,
    } as any).select().single();
    if (error || !gc) { toast.error(error?.message || "Failed"); setSaving(false); return; }
    const rows = Array.from(picked).map(id => ({ group_chat_id: gc.id, member_kind: pickedKind[id], member_id: id }));
    await supabase.from("group_chat_members").insert(rows as any);
    setSaving(false);
    toast.success("Group chat created.");
    onCreated();
  };

  return (
    <div className="absolute inset-0 bg-black/70 z-50 flex items-center justify-center p-6">
      <div className="bg-background border-2 border-accent/50 rounded-lg max-w-xl w-full p-5 max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-lg">New Group Chat</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
        </div>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="Group name (e.g. War Council)" className="mb-3" />
        <div className="flex gap-1 mb-2 p-1 bg-secondary/40 rounded">
          <button onClick={() => setTab("cabinet")} className={`flex-1 text-xs py-1.5 rounded ${tab === "cabinet" ? "bg-background shadow font-bold" : ""}`}>Cabinet & Staff</button>
          <button onClick={() => { if (!isUltimate) { onLockedUltimate("Foreign-leader group chats"); return; } setTab("foreign"); }}
            className={`flex-1 text-xs py-1.5 rounded flex items-center justify-center gap-1 ${tab === "foreign" ? "bg-background shadow font-bold" : ""}`}>
            Foreign Leaders {!isUltimate && <Lock className="w-3 h-3" />}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto space-y-1 border rounded p-2">
          {list.map((m: any) => {
            const on = picked.has(m.id);
            const kind = tab === "cabinet" ? "cabinet" : "world";
            return (
              <button key={m.id} onClick={() => toggle(m.id, kind)}
                className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded transition-all ${on ? "bg-accent/20 ring-1 ring-accent" : "hover:bg-secondary/50"}`}>
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${on ? "border-accent bg-accent" : "border-muted-foreground"}`}>
                  {on && <span className="text-[10px] text-accent-foreground">✓</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{m.name}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{m.role || m.title} {m.country ? `· ${m.country}` : ""}</div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="text-[10px] text-muted-foreground mt-2">{picked.size} selected</div>
        <Button onClick={create} disabled={saving || picked.size < 1 || !name.trim()} className="mt-3 w-full">
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}Create chat
        </Button>
      </div>
    </div>
  );
}
