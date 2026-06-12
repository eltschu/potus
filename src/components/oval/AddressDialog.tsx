import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Radio, Tv, MessageCircle, Loader2, Volume2, Antenna } from "lucide-react";
import { toast } from "sonner";
import { mediumForYear, MEDIUM_META } from "@/lib/orgs";
import { yearOf } from "@/lib/eras";

/**
 * Era-aware "Address the Nation" dialog.
 * - 1945-54: Radio fireside (warm sepia, glowing dial).
 * - 1955-2007: Oval Office TV broadcast (CRT scanlines, network bug).
 * - 2008+:    X / Twitter post (uses the existing TwitterDialog look but compressed).
 *
 * Reuses the `tweets` table for storage and the `tweet_reactions` edge action
 * for generating replies — but replies are presented as named PUBLIC BLOCS
 * ("Midwest steelworkers", "Brookings Institution", "Cronkite, CBS Evening News")
 * instead of @handles. We post the address with a marker handle (#address) and
 * the existing reaction generator returns the bloc-style responses.
 */
export const AddressDialog = ({ campaign, onClose, onChange }: any) => {
  const year = yearOf(campaign.start_year || 2026, campaign.current_week || 1);
  const medium = mediumForYear(year);
  const meta = MEDIUM_META[medium];

  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [past, setPast] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [replies, setReplies] = useState<any[]>([]);

  const limit = medium === "x" ? 280 : 1200;

  const load = async () => {
    const { data } = await supabase.from("tweets")
      .select("*").eq("campaign_id", campaign.id).eq("author_type", "potus")
      .ilike("author_handle", "#address%")
      .order("created_at", { ascending: false }).limit(8);
    setPast(data || []);
  };
  useEffect(() => { load(); }, [campaign.id]);

  const loadReplies = async (tweetId: string) => {
    const { data } = await supabase.from("tweets")
      .select("*").eq("campaign_id", campaign.id).eq("reply_to", tweetId)
      .order("created_at", { ascending: true });
    setReplies(data || []);
  };

  const deliver = async () => {
    if (!content.trim()) return;
    setBusy(true);
    try {
      const { data: row, error } = await supabase.from("tweets").insert({
        campaign_id: campaign.id,
        week: campaign.current_week,
        author_handle: `#address-${medium}`,
        author_name: campaign.president_name,
        author_type: "potus",
        content,
        likes: 0, retweets: 0,
      }).select().single();
      if (error) throw error;
      await supabase.from("decisions").insert({
        campaign_id: campaign.id, week: campaign.current_week,
        kind: medium === "radio" ? "radio_address" : medium === "tv" ? "tv_address" : "tweet",
        title: content.slice(0, 80), details: content,
      });
      setContent("");
      setActiveId(row.id);
      setReplies([]);
      setGenerating(true);
      supabase.functions.invoke("potus-ai", {
        body: { action: "tweet_reactions", campaign_id: campaign.id, tweet_id: row.id },
      }).then(async () => {
        await loadReplies(row.id);
        setGenerating(false);
      });
      await load();
      onChange?.();
      toast.success(medium === "radio" ? "On the air." : medium === "tv" ? "You're live." : "Posted.");
    } catch (e: any) {
      toast.error(e.message);
    } finally { setBusy(false); }
  };

  // ─────────── Skin chooser ───────────
  const Icon = medium === "radio" ? Radio : medium === "tv" ? Tv : MessageCircle;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[94vh] overflow-hidden p-0 border-0 bg-transparent shadow-2xl">
        {medium === "radio" && (
          <RadioSkin
            meta={meta} year={year} Icon={Icon}
            content={content} setContent={setContent} limit={limit}
            deliver={deliver} busy={busy}
            past={past} activeId={activeId} setActiveId={(id) => { setActiveId(id); if (id) loadReplies(id); }}
            replies={replies} generating={generating}
          />
        )}
        {medium === "tv" && (
          <TvSkin
            meta={meta} year={year} Icon={Icon}
            content={content} setContent={setContent} limit={limit}
            deliver={deliver} busy={busy}
            past={past} activeId={activeId} setActiveId={(id) => { setActiveId(id); if (id) loadReplies(id); }}
            replies={replies} generating={generating}
          />
        )}
        {medium === "x" && (
          <XSkin
            meta={meta} Icon={Icon}
            content={content} setContent={setContent} limit={limit}
            deliver={deliver} busy={busy}
            past={past} activeId={activeId} setActiveId={(id) => { setActiveId(id); if (id) loadReplies(id); }}
            replies={replies} generating={generating}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

// ============================================================ RADIO ============
function RadioSkin({ meta, year, content, setContent, limit, deliver, busy, past, activeId, setActiveId, replies, generating }: any) {
  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#3a1f0c] via-[#2a1607] to-[#1a0d04] text-amber-50 max-h-[94vh] overflow-y-auto">
      <div className="px-6 py-4 border-b border-amber-900/60 bg-[#2a1607] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Antenna className="w-6 h-6 text-amber-400" />
          <div>
            <div className="text-[10px] uppercase tracking-[0.45em] text-amber-300/70">{meta.tag} · {year}</div>
            <div className="serif text-xl font-bold text-amber-100">{meta.label}</div>
          </div>
        </div>
        <div className="text-[10px] uppercase tracking-widest text-amber-300/60 hidden sm:block">{meta.outlet}</div>
      </div>

      {/* Vintage radio set */}
      <div className="px-6 py-5">
        <div className="rounded-xl bg-gradient-to-b from-[#5a3416] to-[#3a1f0c] border-2 border-amber-900/70 shadow-inner p-5 relative">
          {/* Dial */}
          <div className="absolute right-5 top-5 w-16 h-16 rounded-full bg-gradient-to-br from-amber-300 to-amber-700 border-4 border-amber-900 shadow-lg flex items-center justify-center">
            <Volume2 className="w-6 h-6 text-amber-900" />
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-amber-300/70 mb-2">On-Air Manuscript</div>
          <Textarea
            value={content} onChange={e => setContent(e.target.value.slice(0, limit))}
            placeholder={meta.placeholder} rows={6}
            className="bg-amber-50/95 text-stone-900 border-amber-900/40 placeholder:text-stone-500 font-serif text-base leading-relaxed"
          />
          <div className="flex items-center justify-between mt-3">
            <span className="text-[10px] text-amber-300/60">{limit - content.length} characters of broadcast time</span>
            <Button onClick={deliver} disabled={busy || !content.trim()}
              className="bg-amber-500 hover:bg-amber-400 text-stone-900 font-bold uppercase tracking-wider">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <>📻 {meta.cta}</>}
            </Button>
          </div>
        </div>
      </div>

      <BlocReplies replies={replies} generating={generating} activeId={activeId} past={past} setActiveId={setActiveId}
        toneClass="text-amber-50" cardClass="bg-amber-950/40 border-amber-800/40 hover:border-amber-500/50"
        emptyHint="The wireless is quiet. Deliver your fireside address." />
    </div>
  );
}

// ============================================================ TV ============
function TvSkin({ meta, year, content, setContent, limit, deliver, busy, past, activeId, setActiveId, replies, generating }: any) {
  return (
    <div className="rounded-2xl bg-gradient-to-b from-zinc-950 to-black text-white max-h-[94vh] overflow-y-auto">
      <div className="px-6 py-3 border-b border-zinc-800 bg-zinc-950 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <div>
            <div className="text-[10px] uppercase tracking-[0.45em] text-red-400/80">{meta.tag} · {year}</div>
            <div className="serif text-xl font-bold">{meta.label}</div>
          </div>
        </div>
        <div className="text-[10px] uppercase tracking-widest text-zinc-500 hidden sm:block">{meta.outlet}</div>
      </div>

      {/* CRT frame */}
      <div className="px-6 py-5">
        <div className="rounded-xl bg-zinc-900 border-2 border-zinc-700 p-1 shadow-2xl">
          <div className="relative rounded-lg bg-gradient-to-b from-[#0a1830] to-[#020611] p-5 overflow-hidden">
            {/* scanlines */}
            <div className="pointer-events-none absolute inset-0 opacity-15"
              style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.4) 0 1px, transparent 1px 3px)" }} />
            <div className="absolute top-2 right-3 text-[10px] font-mono text-red-400 tracking-widest">● REC · OVAL OFFICE</div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-cyan-300/70 mb-2">Teleprompter</div>
            <Textarea
              value={content} onChange={e => setContent(e.target.value.slice(0, limit))}
              placeholder={meta.placeholder} rows={6}
              className="bg-black/40 text-cyan-50 border-cyan-900/50 placeholder:text-cyan-200/40 font-mono text-sm"
            />
            <div className="flex items-center justify-between mt-3 relative">
              <span className="text-[10px] text-zinc-500">{limit - content.length} chars remaining</span>
              <Button onClick={deliver} disabled={busy || !content.trim()}
                className="bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-wider">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <>📺 {meta.cta}</>}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <BlocReplies replies={replies} generating={generating} activeId={activeId} past={past} setActiveId={setActiveId}
        toneClass="text-white" cardClass="bg-zinc-900/70 border-zinc-700 hover:border-cyan-500/40"
        emptyHint="Cameras are dark. Go live to hear the networks react." />
    </div>
  );
}

// ============================================================ X ============
function XSkin({ meta, content, setContent, limit, deliver, busy, past, activeId, setActiveId, replies, generating }: any) {
  return (
    <div className="rounded-2xl bg-black text-white max-h-[94vh] overflow-y-auto">
      <div className="px-4 py-3 border-b border-zinc-800 bg-black/90 backdrop-blur sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-black text-2xl">𝕏</span>
          <span className="font-bold">Compose</span>
        </div>
        <span className="text-[10px] uppercase tracking-widest text-zinc-500">{meta.tag}</span>
      </div>
      <div className="border-b border-zinc-800 px-4 py-3">
        <Textarea value={content} onChange={e => setContent(e.target.value.slice(0, limit))}
          placeholder={meta.placeholder} rows={3}
          className="resize-none border-0 bg-transparent text-white placeholder:text-zinc-500 focus-visible:ring-0 px-0 text-lg" />
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-zinc-900">
          <span className="text-xs text-zinc-500">{limit - content.length}</span>
          <Button onClick={deliver} disabled={busy || !content.trim()}
            className="bg-white text-black hover:bg-zinc-200 rounded-full font-bold px-5">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : meta.cta}
          </Button>
        </div>
      </div>

      <BlocReplies replies={replies} generating={generating} activeId={activeId} past={past} setActiveId={setActiveId}
        toneClass="text-white" cardClass="bg-zinc-950 border-zinc-800 hover:border-zinc-600"
        emptyHint="Post something — the timeline is waiting." />
    </div>
  );
}

// ============================================================ REPLIES ============
function BlocReplies({ replies, generating, activeId, past, setActiveId, toneClass, cardClass, emptyHint }: any) {
  return (
    <div className={`px-4 sm:px-6 py-4 ${toneClass}`}>
      {past.length > 0 && (
        <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
          {past.map((p: any) => (
            <button key={p.id} onClick={() => setActiveId(p.id)}
              className={`text-[10px] uppercase tracking-wider px-2 py-1 rounded shrink-0 border transition-colors ${activeId === p.id ? "bg-white/15 border-white/50" : "bg-white/5 border-white/10 hover:border-white/30"}`}>
              W{p.week} · {(p.content || "").slice(0, 22)}…
            </button>
          ))}
        </div>
      )}
      <div className="text-[10px] uppercase tracking-[0.3em] opacity-70 mb-2">Public reaction</div>
      {!activeId && <p className="text-sm opacity-60 italic py-6 text-center">{emptyHint}</p>}
      {activeId && generating && replies.length === 0 && (
        <div className="flex items-center justify-center py-8 text-sm opacity-70 gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Listening for reactions across the country…
        </div>
      )}
      {activeId && (
        <div className="grid sm:grid-cols-2 gap-2">
          {replies.map((r: any) => (
            <div key={r.id} className={`border rounded-lg p-3 ${cardClass} transition-colors`}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="font-bold text-sm truncate">{r.author_name}</div>
                <span className="text-[9px] uppercase tracking-widest opacity-50">{labelFor(r.author_type)}</span>
              </div>
              <p className="text-sm leading-snug opacity-90">"{r.content}"</p>
            </div>
          ))}
          {activeId && !generating && replies.length === 0 && (
            <p className="text-xs italic opacity-60 col-span-2 text-center py-4">No reactions recorded for this broadcast.</p>
          )}
        </div>
      )}
    </div>
  );
}
function labelFor(t: string) {
  return t === "pundit" ? "Press" : t === "politician" ? "Politician" : t === "foreign" ? "Foreign" : t === "public" ? "Public" : "";
}
