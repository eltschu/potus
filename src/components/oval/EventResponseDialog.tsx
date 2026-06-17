import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Loader2, Radio, Send } from "lucide-react";
import { toast } from "sonner";

const SEV_LABEL: Record<string, string> = {
  minor: "FLASH 1", moderate: "FLASH 2", major: "FLASH 3",
  high: "FLASH 4", critical: "FLASH 5", crisis: "FLASH 5",
};
const SEV_COLOR: Record<string, string> = {
  critical: "bg-red-600 text-white",
  crisis: "bg-red-600 text-white",
  high: "bg-red-500 text-white",
  major: "bg-amber-500 text-black",
  moderate: "bg-amber-400 text-black",
  minor: "bg-zinc-400 text-black",
};

const ts = () => new Date().toLocaleString("en-US", { hour12: false });

export const EventResponseDialog = ({ campaign, event, onClose }: any) => {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [existing, setExisting] = useState<any>(null);

  useEffect(() => {
    supabase.from("event_responses").select("*")
      .eq("campaign_id", campaign.id)
      .eq("event_title", event.title)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data }) => setExisting(data?.[0] || null));
  }, [campaign.id, event.title]);

  const submit = async () => {
    if (!text.trim()) return;
    setBusy(true);
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "event_response", campaign_id: campaign.id, event_title: event.title, response_text: text },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Order transmitted. Field response next tick.");
    onClose();
  };

  const sev = (event.severity || "moderate") as string;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 bg-zinc-950 border border-amber-500/40 text-amber-100 overflow-hidden font-mono">
        {/* CRT scanlines */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.07]"
             style={{ backgroundImage: "repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)" }} />

        {/* Wire-room header */}
        <div className="relative border-b border-amber-500/30 bg-black/60 px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="text-[10px] tracking-[0.4em] text-amber-300/80">SITREP // WIRE</span>
          </div>
          <span className="text-[10px] text-amber-400/70 tabular-nums">{ts()}</span>
        </div>

        <div className="relative p-5 sm:p-6 space-y-4">
          {/* TICKER */}
          <div className="flex items-center gap-2">
            <Badge className={`${SEV_COLOR[sev] || SEV_COLOR.moderate} rounded-none text-[10px] tracking-widest`}>
              <AlertTriangle className="w-3 h-3 mr-1" /> {SEV_LABEL[sev] || sev.toUpperCase()}
            </Badge>
            <span className="text-[10px] text-amber-400/60">PRIORITY · {campaign.country === "UK" ? "COBR" : "SITROOM"}</span>
          </div>

          {/* HEADLINE */}
          <div className="border-l-2 border-amber-400 pl-3">
            <h2 className="text-lg font-bold text-amber-100 uppercase tracking-wide leading-tight">{event.title}</h2>
            <p className="text-[13px] text-amber-200/80 leading-relaxed mt-1.5 whitespace-pre-line">
              {event.description}
            </p>
          </div>

          {existing ? (
            <div className="border border-amber-500/30 bg-black/50 p-3 space-y-2">
              <div className="text-[10px] tracking-[0.3em] text-amber-400/70">
                ◤ FILED · WEEK {existing.week}
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[12.5px] text-amber-100 leading-relaxed">
{existing.response_text}
              </pre>
              {existing.outcome && (
                <div className="pt-2 border-t border-amber-500/20 space-y-1">
                  <Badge className={
                    existing.outcome === "positive" ? "bg-emerald-600 text-white rounded-none" :
                    existing.outcome === "escalated" ? "bg-red-600 text-white rounded-none" :
                    "bg-zinc-700 text-zinc-100 rounded-none"
                  }>{existing.outcome.toUpperCase()}</Badge>
                  {existing.outcome_detail && (
                    <p className="text-[11px] text-amber-200/70 italic">{existing.outcome_detail}</p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <div>
                <div className="text-[10px] tracking-[0.3em] text-amber-400/70 mb-1">
                  ▸ TRANSMIT ORDER
                </div>
                <Textarea
                  rows={6}
                  placeholder="Order federal response, address the public, demand action…"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="bg-black/60 border border-amber-500/30 text-amber-100 font-mono text-[13px] leading-6 focus-visible:ring-1 focus-visible:ring-amber-400 rounded-none placeholder:text-amber-400/30"
                />
                <p className="text-[10px] text-amber-400/50 mt-1.5">
                  Resolves on next week advance. Outcome: <span className="text-emerald-400">POSITIVE</span> /
                  <span className="text-zinc-400"> NO IMPACT</span> /
                  <span className="text-red-400"> ESCALATED</span>.
                </p>
              </div>

              <div className="flex items-end justify-between gap-3 pt-3 border-t border-amber-500/20">
                <div className="text-[10px] text-amber-400/60">
                  FROM: {campaign.president_name.toUpperCase()}<br />
                  {campaign.country === "UK" ? "PRIME MINISTER" : "PRESIDENT, UNITED STATES"}
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={onClose}
                    className="rounded-none border border-amber-500/30 text-amber-300/80 hover:bg-amber-500/10 hover:text-amber-100">
                    DISCARD
                  </Button>
                  <Button onClick={submit} disabled={busy || !text.trim()}
                    className="rounded-none bg-amber-500 text-black hover:bg-amber-400 font-bold tracking-wider">
                    {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                    TRANSMIT
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
