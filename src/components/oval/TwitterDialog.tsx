import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Heart, Repeat2, MessageCircle, Loader2, BadgeCheck, Share, BarChart2, X as XIcon, Search } from "lucide-react";
import { toast } from "sonner";

export const TwitterDialog = ({ campaign, onClose, onChange, secretary }: any) => {
  const [tweets, setTweets] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [reactingTo, setReactingTo] = useState<string | null>(null);

  const isSec = !!secretary;
  const handle = isSec ? "@Sec" + (secretary.abbr || "Sec") : "@POTUS";
  const authorName = isSec ? secretary.name : campaign.president_name;
  const authorType = isSec ? "politician" : "potus";
  const load = async () => {
    const [{ data: tws }, { data: staff }] = await Promise.all([
      supabase.from("tweets").select("*").eq("campaign_id", campaign.id)
        .order("created_at", { ascending: false }).limit(120),
      supabase.from("cabinet_members").select("id, name, role, member_tweets").eq("campaign_id", campaign.id),
    ]);
    // Synthesize public feed entries from cabinet member_tweets (no extra AI tokens spent).
    const synthesized: any[] = [];
    for (const m of (staff || [])) {
      const handle = "@" + (m.name || "Cabinet").replace(/[^A-Za-z0-9]/g, "");
      for (const t of (m.member_tweets || []) as any[]) {
        synthesized.push({
          id: `staff-${m.id}-w${t.week}-${(t.content || "").slice(0, 12)}`,
          campaign_id: campaign.id,
          week: t.week,
          author_handle: handle,
          author_name: m.name,
          author_type: "politician",
          content: t.content,
          likes: ((t.content || "").length * 137) % 45000 + 500,
          retweets: ((t.content || "").length * 53) % 9000 + 100,
          reply_to: null,
          _synthetic: true,
          _sortKey: (t.week || 0) * 1000,
        });
      }
    }
    // Merge: real tweets first (have created_at), then synthesized by week desc.
    const real = (tws || []).map((t: any) => ({ ...t, _sortKey: new Date(t.created_at).getTime() / 1000 }));
    const merged = [...real, ...synthesized].sort((a, b) => (b._sortKey || 0) - (a._sortKey || 0));
    setTweets(merged);
  };
  useEffect(() => { load(); }, [campaign.id]);


  const tweet = async () => {
    if (!content.trim()) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.from("tweets").insert({
        campaign_id: campaign.id,
        week: campaign.current_week,
        author_handle: handle,
        author_name: authorName,
        author_type: authorType,
        content,
        likes: Math.floor(Math.random() * 100000),
        retweets: Math.floor(Math.random() * 30000),
      }).select().single();
      if (error) throw error;
      await supabase.from("decisions").insert({
        campaign_id: campaign.id, week: campaign.current_week, kind: "tweet",
        title: content.slice(0, 80), details: content,
      });
      setContent("");
      setReactingTo(data.id);
      supabase.functions.invoke("potus-ai", { body: { action: "tweet_reactions", campaign_id: campaign.id, tweet_id: data.id } })
        .then(() => { load(); setReactingTo(null); });
      await load();
      onChange?.();
      toast.success("Tweet sent. Replies incoming…");
    } catch (e: any) {
      toast.error(e.message);
    } finally { setBusy(false); }
  };

  // Cabinet tweets are now part of the feed (synthesized from member_tweets).
  const top = tweets.filter(t => !t.reply_to);
  const repliesByParent: Record<string, any[]> = {};
  for (const t of tweets) if (t.reply_to) (repliesByParent[t.reply_to] ||= []).push(t);


  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 bg-black text-white border-zinc-700">
        {/* X header */}
        <div className="sticky top-0 z-20 bg-black/90 backdrop-blur-md border-b border-zinc-700 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <XIcon className="w-6 h-6 fill-white" strokeWidth={3} />
            <div>
              <h2 className="font-bold text-base">Home</h2>
              <p className="text-xs text-zinc-500">For you • Following</p>
            </div>
          </div>
          <button className="p-2 hover:bg-zinc-900 rounded-full transition-colors">
            <Search className="w-5 h-5 text-zinc-400" />
          </button>
        </div>

        {/* Compose */}
        <div className="border-b border-zinc-700 px-4 py-4 hover:bg-zinc-950/50 transition-colors">
          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 shrink-0 flex items-center justify-center font-bold text-white text-lg">
              {(authorName?.[0] || "?").toUpperCase()}
            </div>
            <div className="flex-1">
              <Textarea
                placeholder="What is happening?!"
                value={content}
                onChange={e => setContent(e.target.value.slice(0, 280))}
                rows={3}
                className="resize-none border-0 bg-transparent text-white placeholder:text-zinc-500 focus-visible:ring-0 px-0 text-xl font-normal"
              />
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-zinc-800">
                <span className={`text-sm font-semibold ${280 - content.length < 20 ? "text-orange-400" : "text-zinc-500"}`}>
                  {280 - content.length}
                </span>
                <Button onClick={tweet} disabled={busy || !content.trim()}
                  className="bg-sky-500 hover:bg-sky-600 text-white rounded-full font-bold px-6 py-2 text-base disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                  {busy ? "Posting…" : "Post"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Feed */}
        <div className="divide-y divide-zinc-800">
          {top.length === 0 && (
            <div className="p-16 text-center text-zinc-500 text-sm">
              <p className="text-base mb-2">The timeline is quiet.</p>
              <p className="text-xs">Post something — or advance the week to see what people are saying.</p>
            </div>
          )}
          {top.map(t => (
            <div key={t.id}>
              <TweetCard t={t} loading={reactingTo === t.id} />
              {repliesByParent[t.id]?.length > 0 && (
                <div className="border-t border-zinc-900 bg-black">
                  {repliesByParent[t.id].slice().reverse().map(r => <TweetCard key={r.id} t={r} reply />)}
                </div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

const TYPE_BADGE: Record<string, { color: string; bgColor: string; label: string }> = {
  potus: { color: "text-sky-500", bgColor: "bg-sky-500/10", label: "President" },
  pundit: { color: "text-amber-400", bgColor: "bg-amber-400/10", label: "Media" },
  politician: { color: "text-sky-500", bgColor: "bg-sky-500/10", label: "Politician" },
  foreign: { color: "text-purple-400", bgColor: "bg-purple-400/10", label: "Government" },
  public: { color: "", bgColor: "", label: "" },
};

function TweetCard({ t, reply, loading }: any) {
  const verified = t.author_type !== "public";
  const meta = TYPE_BADGE[t.author_type] || TYPE_BADGE.public;
  const initials = t.author_name?.[0]?.toUpperCase() || "?";
  
  return (
    <div className={`px-4 py-3 hover:bg-zinc-900/40 transition-colors cursor-pointer border-transparent hover:border-zinc-700 group ${reply ? "pl-16" : ""}`}>
      <div className="flex items-start gap-3">
        <div className={`${reply ? "w-9 h-9 text-xs" : "w-12 h-12"} rounded-full bg-gradient-to-br from-blue-500 via-cyan-500 to-sky-500 flex items-center justify-center text-white font-bold shrink-0 shadow-md`}>
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold truncate text-white group-hover:underline text-sm">{t.author_name}</span>
            {verified && (
              <div className="flex items-center gap-0.5">
                <BadgeCheck className={`w-4 h-4 shrink-0 ${meta.color || "text-sky-500"}`} fill="currentColor" />
                <span className={`text-xs ${meta.color || "text-sky-500"} font-medium`}>{meta.label}</span>
              </div>
            )}
            <span className="text-zinc-500 text-sm truncate">{t.author_handle}</span>
            <span className="text-zinc-500 text-sm">·</span>
            <span className="text-xs text-zinc-500">Week {t.week}</span>
          </div>
          <p className="text-base whitespace-pre-wrap mt-2 text-white leading-normal">{t.content}</p>
          <div className="flex items-center justify-between mt-3 max-w-sm text-zinc-500 text-sm">
            <button className="flex items-center gap-2 group/btn hover:text-sky-500 transition-colors">
              <div className="p-2 rounded-full group-hover/btn:bg-sky-500/10"><MessageCircle className="w-4 h-4" /></div>
              <span className="text-xs group-hover/btn:text-sky-500">{fmt(Math.max(1, Math.floor(t.likes / 5)))}</span>
            </button>
            <button className="flex items-center gap-2 group/btn hover:text-green-500 transition-colors">
              <div className="p-2 rounded-full group-hover/btn:bg-green-500/10"><Repeat2 className="w-4 h-4" /></div>
              <span className="text-xs group-hover/btn:text-green-500">{fmt(t.retweets)}</span>
            </button>
            <button className="flex items-center gap-2 group/btn hover:text-red-500 transition-colors">
              <div className="p-2 rounded-full group-hover/btn:bg-red-500/10"><Heart className="w-4 h-4" /></div>
              <span className="text-xs group-hover/btn:text-red-500">{fmt(t.likes)}</span>
            </button>
            <button className="flex items-center gap-2 group/btn hover:text-sky-500 transition-colors">
              <div className="p-2 rounded-full group-hover/btn:bg-sky-500/10"><BarChart2 className="w-4 h-4" /></div>
              <span className="text-xs group-hover/btn:text-sky-500">{fmt((t.likes + t.retweets) * 7)}</span>
            </button>
            <button className="p-2 rounded-full hover:bg-sky-500/10 hover:text-sky-500 transition-colors"><Share className="w-4 h-4" /></button>
          </div>
          {loading && (
            <div className="flex items-center gap-2 text-sky-400 text-xs mt-2 font-medium">
              <Loader2 className="w-3 h-3 animate-spin" />
              Generating replies…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
function fmt(n: number) { if (n > 1_000_000) return (n / 1_000_000).toFixed(1) + "M"; if (n > 1000) return (n / 1000).toFixed(1) + "K"; return n; }
