import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Heart, Repeat2, MessageCircle, Loader2, Share, BarChart2, X as XIcon, ArrowLeft, CalendarDays, Sparkles } from "lucide-react";
import { VerifiedX, VerifiedGold } from "@/components/icons/VerifiedX";
import { toast } from "sonner";

// Render the right checkmark for an account / tweet.
// kinds: "gray" (government - POTUS), "gold" (orgs/news), "blue" (regular verified), "none"
function VerifiedBadge({ kind, className = "w-[15px] h-[15px]" }: { kind?: string | null; className?: string }) {
  if (!kind || kind === "none") return null;
  if (kind === "gold") return <VerifiedGold className={className} />;
  if (kind === "gray") return <VerifiedX className={className} color="#8b98a5" />;
  return <VerifiedX className={className} />;
}

// Resolve the verified_kind for a tweet author when the row didn't store one.
function deriveKind(t: any): string {
  if (t.verified_kind) return t.verified_kind;
  if (t.author_type === "potus") return "gray";
  if (t.author_type === "politician" || t.author_type === "foreign") return "blue";
  if (t.author_type === "pundit") return "blue";
  return "none";
}

export const TwitterDialog = ({ campaign, onClose, onChange, secretary }: any) => {
  const [tweets, setTweets] = useState<any[]>([]);
  const [xUsers, setXUsers] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [reactingTo, setReactingTo] = useState<string | null>(null);
  const [viewingHandle, setViewingHandle] = useState<string | null>(null);

  // Display profile if launched from a cabinet member.
  const cabinetHandle = secretary?.x_user?.handle || null;
  const isSec = !!secretary;
  const handle = isSec ? "@" + (secretary?.x_user?.handle || ("Sec" + (secretary.abbr || "Sec"))) : "@POTUS";
  const authorName = isSec ? secretary.name : campaign.president_name;
  const authorType = isSec ? "politician" : "potus";

  const load = async () => {
    // Ensure pre-gen users exist on first open (silent / idempotent).
    supabase.functions.invoke("potus-ai", { body: { action: "seed_x_users", campaign_id: campaign.id } });
    const [{ data: tws }, { data: users }] = await Promise.all([
      supabase.from("tweets").select("*").eq("campaign_id", campaign.id)
        .order("created_at", { ascending: false }).limit(300),
      supabase.from("x_users").select("*").eq("campaign_id", campaign.id),
    ]);
    setTweets(tws || []);
    setXUsers(users || []);
  };
  useEffect(() => { load(); }, [campaign.id]);

  // If launched from cabinet, auto-jump to that profile.
  useEffect(() => { if (cabinetHandle) setViewingHandle(cabinetHandle); }, [cabinetHandle]);

  const userByHandle = useMemo(() => {
    const m: Record<string, any> = {};
    for (const u of xUsers) m[u.handle.toLowerCase()] = u;
    return m;
  }, [xUsers]);

  const cleanHandle = (h: string) => (h || "").replace(/^@/, "").toLowerCase();
  const openProfile = (h: string) => setViewingHandle(cleanHandle(h));

  const tweet = async () => {
    if (!content.trim()) return;
    setBusy(true);
    try {
      // Determine POTUS x_user_id for linking.
      const potusUser = xUsers.find((u) => u.ref_kind === (isSec ? "cabinet" : "potus") && (isSec ? u.cabinet_member_id === secretary?.id : true));
      const { data, error } = await supabase.from("tweets").insert({
        campaign_id: campaign.id,
        week: campaign.current_week,
        author_handle: handle,
        author_name: authorName,
        author_type: authorType,
        verified_kind: isSec ? "blue" : "gray",
        x_user_id: potusUser?.id || null,
        content,
        likes: Math.floor(Math.random() * 100000),
        retweets: Math.floor(Math.random() * 30000),
      }).select().single();
      if (error) throw error;
      await supabase.from("decisions").insert({
        campaign_id: campaign.id, week: campaign.current_week,
        kind: "tweet", title: content.slice(0, 80), details: content,
      });
      setContent("");
      setReactingTo(data.id);
      supabase.functions
        .invoke("potus-ai", { body: { action: "tweet_reactions", campaign_id: campaign.id, tweet_id: data.id } })
        .then(() => { load(); setReactingTo(null); });
      await load();
      onChange?.();
      toast.success("Posted.");
    } catch (e: any) { toast.error(e.message); }
    finally { setBusy(false); }
  };

  // Show top-level posts only; nest replies underneath.
  const top = tweets.filter((t) => !t.reply_to);
  const repliesByParent: Record<string, any[]> = {};
  for (const t of tweets) if (t.reply_to) (repliesByParent[t.reply_to] ||= []).push(t);

  // === PROFILE VIEW ===
  if (viewingHandle) {
    const u = userByHandle[viewingHandle];
    const posts = tweets.filter((t) =>
      cleanHandle(t.author_handle) === viewingHandle && !t.reply_to,
    );
    const fallbackName = posts[0]?.author_name || viewingHandle;
    const fallbackKind = posts[0] ? deriveKind(posts[0]) : "none";
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 bg-black text-white border-zinc-700">
          {/* Top nav */}
          <div className="sticky top-0 z-20 bg-black/85 backdrop-blur-md border-b border-zinc-800 px-3 py-2.5 flex items-center gap-4">
            <button onClick={() => setViewingHandle(null)} className="p-2 rounded-full hover:bg-zinc-900">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="font-bold text-[17px] leading-tight">{u?.display_name || fallbackName}</div>
              <div className="text-[12px] text-zinc-500">{posts.length} post{posts.length === 1 ? "" : "s"}</div>
            </div>
          </div>
          {/* Banner */}
          <div className="h-32 bg-gradient-to-br from-zinc-700 via-zinc-800 to-black" />
          {/* Header */}
          <div className="px-4 pb-3 -mt-12">
            <div className="flex items-end justify-between">
              <div className="w-[88px] h-[88px] rounded-full bg-gradient-to-br from-blue-500 to-purple-600 border-4 border-black flex items-center justify-center text-white font-bold text-3xl">
                {(u?.display_name || fallbackName)[0]?.toUpperCase()}
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-center gap-1.5">
                <h2 className="font-extrabold text-[20px] leading-tight">{u?.display_name || fallbackName}</h2>
                <VerifiedBadge kind={u?.verified_kind || fallbackKind} className="w-[18px] h-[18px]" />
              </div>
              <div className="text-zinc-500 text-[15px]">@{viewingHandle}</div>
              {u?.bio && <p className="mt-3 text-[15px] leading-snug">{u.bio}</p>}
              <div className="mt-3 flex items-center gap-1 text-[13px] text-zinc-500">
                <CalendarDays className="w-4 h-4" /> Joined {monthName(viewingHandle)} {u?.joined_year ?? 2018}
              </div>
              <div className="mt-3 flex gap-5 text-[14px]">
                <span><span className="font-bold text-white">{fmt(u?.following_count ?? 0)}</span> <span className="text-zinc-500">Following</span></span>
                <span><span className="font-bold text-white">{fmt(u?.follower_count ?? posts.length * 240)}</span> <span className="text-zinc-500">Followers</span></span>
              </div>
            </div>
          </div>
          {/* Tabs */}
          <div className="border-b border-zinc-800 grid grid-cols-2 text-[15px] font-semibold">
            <div className="py-3.5 text-center relative">
              Posts
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />
            </div>
            <div className="py-3.5 text-center text-zinc-500">Replies</div>
          </div>
          {/* Posts */}
          <div className="divide-y divide-zinc-800">
            {posts.length === 0 && (
              <div className="px-6 py-12 text-center text-zinc-500">
                <Sparkles className="w-7 h-7 mx-auto mb-2 opacity-60" />
                <p className="text-sm">@{viewingHandle} hasn't posted yet.</p>
              </div>
            )}
            {posts.map((t) => <TweetCard key={t.id} t={t} onProfile={openProfile} />)}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // === FEED VIEW ===
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 bg-black text-white border-zinc-700">
        <div className="sticky top-0 z-20 bg-black/85 backdrop-blur-md border-b border-zinc-800">
          <div className="px-4 pt-3 pb-1 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <XIcon className="w-6 h-6 fill-white" strokeWidth={3} />
              <span className="font-bold text-[20px]">Home</span>
            </div>
            <button onClick={() => openProfile(handle)} className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
              {(authorName?.[0] || "?").toUpperCase()}
            </button>
          </div>
          <div className="grid grid-cols-2 text-[15px] font-semibold border-b border-zinc-800">
            <div className="py-3.5 text-center relative">
              For you
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />
            </div>
            <div className="py-3.5 text-center text-zinc-500">Following</div>
          </div>
        </div>

        {/* Compose */}
        <div className="border-b border-zinc-800 px-4 py-3">
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-500 shrink-0 flex items-center justify-center font-bold text-white">
              {(authorName?.[0] || "?").toUpperCase()}
            </div>
            <div className="flex-1">
              <Textarea placeholder="What is happening?!" value={content}
                onChange={(e) => setContent(e.target.value.slice(0, 280))} rows={2}
                className="resize-none border-0 bg-transparent text-white placeholder:text-zinc-500 focus-visible:ring-0 px-0 py-1 text-[20px] min-h-[44px]" />
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-zinc-800">
                <span className={`text-xs ${280 - content.length < 20 ? "text-orange-400" : "text-zinc-600"}`}>
                  {280 - content.length}
                </span>
                <Button onClick={tweet} disabled={busy || !content.trim()}
                  className="bg-sky-500 hover:bg-sky-600 text-white rounded-full font-bold px-5 py-1.5 text-[15px] h-9">
                  {busy ? "Posting…" : "Post"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="divide-y divide-zinc-800">
          {top.length === 0 && (
            <div className="p-16 text-center text-zinc-500 text-sm">
              <p className="text-base mb-2">The timeline is quiet.</p>
              <p className="text-xs">Post something — or advance the week to see what people are saying.</p>
            </div>
          )}
          {top.map((t) => (
            <div key={t.id}>
              <TweetCard t={t} loading={reactingTo === t.id} onProfile={openProfile} />
              {repliesByParent[t.id]?.length > 0 && (
                <div className="bg-black">
                  {repliesByParent[t.id].slice().reverse().map((r) => (
                    <TweetCard key={r.id} t={r} reply onProfile={openProfile} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

function TweetCard({ t, reply, loading, onProfile }: any) {
  const kind = deriveKind(t);
  const initials = t.author_name?.[0]?.toUpperCase() || "?";
  return (
    <div className={`px-4 py-3 hover:bg-zinc-950/60 transition-colors ${reply ? "pl-16" : ""}`}>
      <div className="flex items-start gap-3">
        <button onClick={() => onProfile?.(t.author_handle)}
          className={`${reply ? "w-9 h-9 text-sm" : "w-11 h-11"} rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold shrink-0 hover:opacity-90`}>
          {initials}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 text-[15px] flex-wrap leading-tight">
            <button onClick={() => onProfile?.(t.author_handle)} className="font-bold truncate text-white hover:underline">
              {t.author_name}
            </button>
            <VerifiedBadge kind={kind} />
            <button onClick={() => onProfile?.(t.author_handle)} className="text-zinc-500 truncate hover:underline">
              {t.author_handle?.startsWith("@") ? t.author_handle : "@" + t.author_handle}
            </button>
            <span className="text-zinc-500">·</span>
            <span className="text-zinc-500 text-[14px]">W{t.week}</span>
          </div>
          <p className="text-[15px] whitespace-pre-wrap mt-0.5 text-white leading-snug">{t.content}</p>
          <div className="flex items-center justify-between mt-3 max-w-md text-zinc-500">
            <button className="flex items-center gap-1.5 group hover:text-sky-400 transition-colors text-[13px]">
              <div className="p-1.5 rounded-full group-hover:bg-sky-500/10"><MessageCircle className="w-[18px] h-[18px]" /></div>
              {fmt(Math.max(1, Math.floor(t.likes / 5)))}
            </button>
            <button className="flex items-center gap-1.5 group hover:text-green-400 transition-colors text-[13px]">
              <div className="p-1.5 rounded-full group-hover:bg-green-500/10"><Repeat2 className="w-[18px] h-[18px]" /></div>
              {fmt(t.retweets)}
            </button>
            <button className="flex items-center gap-1.5 group hover:text-pink-500 transition-colors text-[13px]">
              <div className="p-1.5 rounded-full group-hover:bg-pink-500/10"><Heart className="w-[18px] h-[18px]" /></div>
              {fmt(t.likes)}
            </button>
            <button className="flex items-center gap-1.5 group hover:text-sky-400 transition-colors text-[13px]">
              <div className="p-1.5 rounded-full group-hover:bg-sky-500/10"><BarChart2 className="w-[18px] h-[18px]" /></div>
              {fmt((t.likes + t.retweets) * 7)}
            </button>
            <button className="hover:text-sky-400 transition-colors p-1.5 rounded-full hover:bg-sky-500/10">
              <Share className="w-[18px] h-[18px]" />
            </button>
          </div>
          {loading && (
            <div className="flex items-center gap-1 text-amber-400 text-xs mt-2">
              <Loader2 className="w-3 h-3 animate-spin" /> generating replies…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function fmt(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}
function monthName(seed: string) {
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  let h = 0; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 12;
  return months[h];
}
