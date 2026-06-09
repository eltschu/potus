import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Rocket, Satellite, Radio, Send, Loader2, Sparkles, Orbit, Telescope, Atom } from "lucide-react";
import { toast } from "sonner";

const OPS = [
  { key: "launch_sat", label: "Launch Spy Satellite", desc: "Boost ISR coverage over a hostile region.", icon: Satellite },
  { key: "moon_base", label: "Lunar Base Construction", desc: "Begin a permanent crewed presence on the Moon.", icon: Orbit },
  { key: "mars_mission", label: "Crewed Mars Mission", desc: "8-year program. Massive prestige if it lands.", icon: Rocket },
  { key: "asat", label: "Anti-Satellite Test", desc: "Kinetic kill on a defunct sat — Russia & China will notice.", icon: Atom },
  { key: "deep_space", label: "Deep-Space Telescope", desc: "Next-gen observatory. Pure science prestige.", icon: Telescope },
  { key: "private_partnership", label: "Private Sector Mega-Contract", desc: "Cut a $40B deal with a private launch company.", icon: Sparkles },
];

export const SpaceAgencyDialog = ({ campaign, onClose }: any) => {
  const [busy, setBusy] = useState<string | null>(null);
  const [chat, setChat] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.from("chat_messages").select("*")
      .eq("campaign_id", campaign.id).eq("scope", "space_agency")
      .order("created_at", { ascending: true })
      .then(({ data }: any) => setChat(data || []));
  }, [campaign.id]);

  const order = async (op: typeof OPS[number]) => {
    setBusy(op.key);
    try {
      const { error } = await supabase.from("decisions").insert({
        campaign_id: campaign.id,
        week: campaign.current_week,
        kind: "policy",
        title: `Space Operation: ${op.label}`,
        body: op.desc,
        category: "Space",
      } as any);
      if (error) throw error;
      toast.success(`${op.label} queued — resolves on advance`);
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(null); }
  };

  const send = async () => {
    if (!input.trim()) return;
    const text = input; setInput(""); setChatBusy(true);
    setChat(m => [...m, { role: "user", content: text, id: crypto.randomUUID() }]);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "situation_room_chat", campaign_id: campaign.id, message: `[SPACE AGENCY BRIEFING] ${text}` },
      });
      if (error) throw error;
      const replies = Array.isArray(data?.replies) ? data.replies : [{ name: "Space Agency Director", role: "Director", content: data?.reply || "Acknowledged, Mr. President." }];
      setChat(m => [...m, ...replies.map((r: any) => ({ role: "assistant", content: r.content, sender_name: r.name, id: crypto.randomUUID() }))]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: 99999, behavior: "smooth" }), 50);
    } catch (e: any) { toast.error(e.message); }
    finally { setChatBusy(false); }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-5xl h-[92vh] flex flex-col p-0 bg-[hsl(260_50%_8%)] text-zinc-100 border-[hsl(270_60%_30%)] font-mono">
        {/* Header */}
        <div className="bg-gradient-to-r from-[hsl(270_60%_18%)] via-[hsl(250_70%_22%)] to-[hsl(220_70%_22%)] border-b-2 border-[hsl(270_80%_55%)]/60 px-5 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Rocket className="w-7 h-7 text-[hsl(280_90%_75%)]" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-[hsl(290_100%_70%)] rounded-full animate-pulse" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-[hsl(270_50%_70%)]">// ultimate · classified</div>
              <h2 className="text-lg font-bold tracking-wider bg-gradient-to-r from-[hsl(280_90%_80%)] via-white to-[hsl(220_90%_75%)] bg-clip-text text-transparent">SPACE AGENCY COMMAND</h2>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded ring-2 ring-[hsl(270_80%_55%)] bg-gradient-to-r from-[hsl(270_60%_30%)] to-[hsl(220_60%_30%)] text-[hsl(280_100%_85%)]">
            <div className="text-[9px] uppercase tracking-widest opacity-80">Program Status</div>
            <div className="font-bold tracking-wider">OPERATIONAL</div>
          </div>
        </div>

        <Tabs defaultValue="ops" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="mx-4 mt-3 grid grid-cols-2 bg-[hsl(260_40%_14%)] border border-[hsl(270_50%_30%)]">
            <TabsTrigger value="ops" className="data-[state=active]:bg-[hsl(270_60%_30%)] data-[state=active]:text-[hsl(280_100%_85%)] text-xs">
              <Rocket className="w-3 h-3 mr-1" /> Operations
            </TabsTrigger>
            <TabsTrigger value="brief" className="data-[state=active]:bg-[hsl(270_60%_30%)] data-[state=active]:text-[hsl(280_100%_85%)] text-xs">
              <Radio className="w-3 h-3 mr-1" /> Director Brief
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ops" className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="text-[10px] uppercase tracking-widest text-[hsl(270_50%_70%)] border-b border-[hsl(270_50%_25%)] pb-1">
              // authorize space operations — resolves on next week advance
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {OPS.map(op => (
                <button
                  key={op.key}
                  disabled={busy === op.key}
                  onClick={() => order(op)}
                  className="text-left p-4 rounded bg-gradient-to-br from-[hsl(260_50%_16%)] to-[hsl(230_55%_18%)] border-2 border-[hsl(270_50%_30%)] hover:border-[hsl(280_90%_65%)] hover:shadow-[0_0_24px_-4px_hsl(270_80%_50%/0.6)] transition-all"
                >
                  <op.icon className="w-6 h-6 text-[hsl(280_90%_75%)] mb-2" />
                  <div className="font-bold text-sm text-[hsl(280_100%_88%)]">{op.label}</div>
                  <div className="text-xs text-zinc-400 mt-1">{op.desc}</div>
                  {busy === op.key && <div className="text-[10px] mt-2 text-[hsl(280_100%_75%)]"><Loader2 className="w-3 h-3 inline animate-spin mr-1" />Queuing…</div>}
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="brief" className="flex-1 overflow-hidden flex flex-col p-0">
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
              {chat.length === 0 && <p className="text-xs text-[hsl(270_40%_60%)] italic text-center mt-6">Open a secure channel to the Space Agency Director…</p>}
              {chat.map(m => (
                <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] px-3 py-2 text-[13px] rounded-2xl ${m.role === "user" ? "bg-[hsl(270_60%_40%)] text-white" : "bg-[hsl(230_40%_18%)] text-zinc-200 border border-[hsl(270_40%_30%)]"}`}>
                    {m.sender_name && <div className="text-[10px] uppercase tracking-wider text-[hsl(280_80%_75%)] mb-0.5">{m.sender_name}</div>}
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3 border-t border-[hsl(270_50%_25%)] flex gap-2 bg-[hsl(260_50%_10%)]">
              <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
                placeholder="Brief the Director…" disabled={chatBusy}
                className="rounded-full bg-[hsl(260_40%_14%)] border-[hsl(270_50%_30%)] text-zinc-100 placeholder:text-[hsl(270_30%_55%)]" />
              <Button onClick={send} disabled={chatBusy || !input.trim()} size="icon" className="rounded-full shrink-0 bg-gradient-to-br from-[hsl(270_70%_55%)] to-[hsl(220_80%_55%)]">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
