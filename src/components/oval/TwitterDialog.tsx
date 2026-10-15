import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Heart, Repeat2, MessageCircle, Loader as Loader2, Share, ChartBar as BarChart2, X as XIcon, ArrowLeft, CalendarDays, Sparkles, Pencil, Check, Image as ImageIcon } from "lucide-react";
import { VerifiedX, VerifiedGold } from "@/components/icons/VerifiedX";
import { useIsUltimate } from "@/hooks/useIsUltimate";
import flagUSImg from "@/assets/flag-us.png";
import flagUKImg from "@/assets/flag-uk.png";
import eagleFlagImg from "@/assets/pfp-eagle-flag.jpg";
import { presetPortraitUrl } from "@/lib/portraits";
import eagleBannerImg from "@/assets/banner-eagle-flag.jpg";
import { toast } from "sonner";

// === Verified badge ===
function VerifiedBadge({ kind, className = "w-[15px] h-[15px]" }: { kind?: string | null; className?: string }) {
  if (!kind || kind === "none") return null;
  if (kind === "gold") return <VerifiedGold className={className} />;
  if (kind === "gray") return <VerifiedX className={className} color="#8b98a5" />;
  return <VerifiedX className={className} />;
}
function deriveKind(t: any): string {
  if (t.verified_kind) return t.verified_kind;
  if (t.author_type === "potus") return "gray";
  if (t.author_type === "politician" || t.author_type === "foreign") return "blue";
  if (t.author_type === "pundit") return "blue";
  return "none";
}

// Patriotic POTUS avatar presets (photo presets use `url`; others = DiceBear seed + gradient bg).
const POTUS_AVATAR_PRESETS: { id: string; seed: string; bg: string; url?: string }[] = [
  { id: "old-glory", seed: "", bg: "", url: flagUSImg },
  { id: "eagle-flag", seed: "", bg: "", url: eagleFlagImg },
  { id: "union-flag", seed: "", bg: "", url: flagUKImg },
  { id: "eagle",    seed: "Eagle-1",     bg: "1d4ed8,1e3a8a" },
  { id: "stars",    seed: "Stars-2",     bg: "b91c1c,7f1d1d" },
  { id: "liberty",  seed: "Liberty-3",   bg: "ffffff,e5e7eb" },
  { id: "capitol",  seed: "Capitol-4",   bg: "0f172a,1e293b" },
  { id: "flag",     seed: "Flag-5",      bg: "b91c1c,1d4ed8" },
  { id: "freedom",  seed: "Freedom-6",   bg: "f59e0b,b45309" },
  { id: "uncle-sam",seed: "UncleSam-7",  bg: "1e3a8a,b91c1c" },
  { id: "founder",  seed: "Founder-8",   bg: "78350f,422006" },
  { id: "patriot",  seed: "Patriot-9",   bg: "0c4a6e,082f49" },
  { id: "veteran",  seed: "Veteran-10",  bg: "166534,14532d" },
  { id: "rushmore", seed: "Rushmore-11", bg: "44403c,1c1917" },
  { id: "midnight", seed: "Midnight-12", bg: "1e1b4b,0f172a" },
  { id: "sunrise",  seed: "Sunrise-13",  bg: "f59e0b,dc2626" },
  { id: "marshal",  seed: "Marshal-14",  bg: "7f1d1d,3f0f0f" },
];

// Patriotic POTUS-exclusive banner presets (Picsum seeds for distinctive imagery).
const POTUS_BANNER_PRESETS: { id: string; label: string; seed: string; url?: string }[] = [
  { id: "eagle-flag",   label: "Eagle & Flag",  seed: "", url: eagleBannerImg },
  { id: "capitol-dome", label: "Capitol Dome",  seed: "potus-capitol-dome-1067" },
  { id: "flag-wave",    label: "Old Glory",     seed: "potus-american-flag-237" },
  { id: "wh-lawn",      label: "WH Lawn",       seed: "potus-white-house-1019" },
  { id: "monument",     label: "Monument",      seed: "potus-washington-mon-152" },
  { id: "eagle-sky",    label: "Eagle Sky",     seed: "potus-bald-eagle-784" },
  { id: "stars-night",  label: "Night Stars",   seed: "potus-stars-night-433" },
  { id: "mountains",    label: "Purple Mtn.",   seed: "potus-mountain-amber-211" },
  { id: "plains",       label: "Amber Plains",  seed: "potus-wheat-fields-555" },
  { id: "harbor",       label: "Liberty Harbor",seed: "potus-liberty-harbor-902" },
  { id: "memorial",     label: "Lincoln Mem.",  seed: "potus-lincoln-mem-318" },
  { id: "oval",         label: "Oval Office",   seed: "potus-oval-office-746" },
  { id: "af1",          label: "Air Force One", seed: "potus-airforce1-688" },
];

function potusAvatarUrl(preset: { seed: string; bg: string; url?: string }) {
  if (preset.url) return preset.url;
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(preset.seed)}&backgroundType=gradientLinear&backgroundColor=${preset.bg}&radius=50`;
}
function potusBannerUrl(preset: { seed: string; url?: string }) {
  if (preset.url) return preset.url;
  return `https://picsum.photos/seed/${preset.seed}/1200/400`;
}

// === DiceBear avatar — visually distinct per user / verified tier ===
function avatarUrl(handle: string, kind: string, overrideSeed?: string | null, customUrl?: string | null) {
  if (customUrl) return customUrl;
  if (kind === "gray" && overrideSeed) {
    const preset = POTUS_AVATAR_PRESETS.find(p => p.id === overrideSeed);
    if (preset) return potusAvatarUrl(preset);
  }
  const seed = encodeURIComponent((handle || "anon").replace(/^@/, ""));
  const style =
    kind === "gray" ? "notionists"
    : kind === "gold" ? "shapes"
    : kind === "blue" ? "avataaars"
    : "personas";
  const bg =
    kind === "gray" ? "1d4ed8,1e3a8a"
    : kind === "gold" ? "f59e0b,b45309"
    : kind === "blue" ? "0ea5e9,2563eb,7c3aed"
    : "64748b,475569,334155,0f766e";
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${seed}&backgroundType=gradientLinear&backgroundColor=${bg}&radius=50`;
}

// Banner: deterministic nature-style background via picsum seed; with POTUS preset/custom override.
function bannerUrl(handle: string, potusOverrideId?: string | null, customUrl?: string | null) {
  if (customUrl) return customUrl;
  if (potusOverrideId) {
    const p = POTUS_BANNER_PRESETS.find(b => b.id === potusOverrideId);
    if (p) return potusBannerUrl(p);
  }
  const seed = encodeURIComponent((handle || "anon").replace(/^@/, "")) || "x";
  return `https://picsum.photos/seed/${seed}-banner/900/300`;
}

function Avatar({ handle, kind, name, size = 44, onClick, overrideSeed, customUrl }: { handle: string; kind: string; name?: string; size?: number; onClick?: () => void; overrideSeed?: string | null; customUrl?: string | null }) {
  const url = avatarUrl(handle, kind, overrideSeed, customUrl);
  const Cmp: any = onClick ? "button" : "div";
  return (
    <Cmp onClick={onClick}
      style={{ width: size, height: size }}
      className={`rounded-full overflow-hidden bg-zinc-800 shrink-0 ${onClick ? "hover:opacity-90" : ""}`}
      aria-label={name || handle}>
      <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
    </Cmp>
  );
}

function TweetBody({ text, onMention }: { text: string; onMention?: (h: string) => void }) {
  const parts = (text || "").split(/(\s+)/).map((tok, i) => {
    if (/^[#][\w]+$/.test(tok))
      return <span key={i} className="text-sky-500 hover:underline cursor-pointer">{tok}</span>;
    if (/^@[\w]+$/.test(tok))
      return (
        <span key={i} className="text-sky-500 hover:underline cursor-pointer"
          onClick={(e) => { e.stopPropagation(); onMention?.(tok.slice(1)); }}>
          {tok}
        </span>
      );
    return <span key={i}>{tok}</span>;
  });
  return <p className="text-[15px] whitespace-pre-wrap mt-0.5 text-white leading-snug">{parts}</p>;
}

export const TwitterDialog = ({ campaign, onClose, onChange, secretary }: any) => {
  const [tweets, setTweets] = useState<any[]>([]);
  const [xUsers, setXUsers] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [reactingTo, setReactingTo] = useState<string | null>(null);
  const [viewingHandle, setViewingHandle] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<"posts" | "replies">("posts");
  const [feedTab, setFeedTab] = useState<"foryou" | "following">("foryou");
  const [expandedTweetId, setExpandedTweetId] = useState<string | null>(null);
  const [pfpPicker, setPfpPicker] = useState(false);
  const [bannerPicker, setBannerPicker] = useState(false);

  const { isUltimate } = useIsUltimate();
  const initialPfp = campaign?.mods?.potus_avatar || (campaign?.country === "UK" ? "union-flag" : "eagle-flag");
  const initialBanner = campaign?.mods?.potus_banner || (campaign?.country === "UK" ? "capitol-dome" : "eagle-flag");
  const initialPfpUrl = campaign?.mods?.potus_avatar_url || null;
  const initialBannerUrl = campaign?.mods?.potus_banner_url || null;
  const [potusAvatar, setPotusAvatar] = useState<string>(initialPfp);
  const [potusBanner, setPotusBanner] = useState<string>(initialBanner);
  // Preset real presidents get a locked official portrait that cannot be changed.
  const lockedPortrait = campaign?.country !== "UK" ? presetPortraitUrl(campaign?.preset_key) : null;
  const [customAvatarState, setPotusAvatarUrlCustom] = useState<string | null>(initialPfpUrl);
  const potusAvatarUrlCustom = lockedPortrait || customAvatarState;
  const [potusBannerUrlCustom, setPotusBannerUrlCustom] = useState<string | null>(initialBannerUrl);
  const [customPfpInput, setCustomPfpInput] = useState("");
  const [customBannerInput, setCustomBannerInput] = useState("");

  const cabinetHandle = secretary?.x_user?.handle || null;
  const isSec = !!secretary;
  const authorName = campaign.president_name;

  const load = async () => {
    supabase.functions.invoke("potus-ai", { body: { action: "seed_x_users", campaign_id: campaign.id } });
    const [{ data: tws }, { data: users }] = await Promise.all([
      supabase.from("tweets").select("*").eq("campaign_id", campaign.id)
        .order("created_at", { ascending: false }).limit(400),
      supabase.from("x_users").select("*").eq("campaign_id", campaign.id),
    ]);
    setTweets(tws || []);
    setXUsers(users || []);
  };
  useEffect(() => {
    load();
    // Ambient posts are generated only when X is opened (once per week, server-skipped if present).
    supabase.functions.invoke("potus-ai", { body: { action: "weekly_ambient_tweets", campaign_id: campaign.id } })
      .then(({ data }) => { if (data?.ok && !data?.skipped) load(); });
  }, [campaign.id]);

  useEffect(() => { if (cabinetHandle) { setViewingHandle(cabinetHandle); setProfileTab("posts"); } }, [cabinetHandle]);

  const userByHandle = useMemo(() => {
    const m: Record<string, any> = {};
    for (const u of xUsers) m[u.handle.toLowerCase()] = u;
    return m;
  }, [xUsers]);
  const tweetById = useMemo(() => {
    const m: Record<string, any> = {};
    for (const t of tweets) m[t.id] = t;
    return m;
  }, [tweets]);

  const cleanHandle = (h: string) => (h || "").replace(/^@/, "").toLowerCase();
  const openProfile = (h: string) => { setViewingHandle(cleanHandle(h)); setProfileTab("posts"); };

  const potusUser = xUsers.find((u) => u.ref_kind === "potus");
  const potusHandle = potusUser?.handle || "POTUS";

  const savePotusMods = async (patch: Record<string, any>, successMsg: string) => {
    const newMods = { ...(campaign.mods || {}), ...patch };
    const { error } = await supabase.from("campaigns").update({ mods: newMods }).eq("id", campaign.id);
    if (error) toast.error(error.message); else { toast.success(successMsg); onChange?.(); }
  };
  const savePotusAvatar = async (id: string) => {
    setPotusAvatar(id); setPotusAvatarUrlCustom(null); setPfpPicker(false);
    await savePotusMods({ potus_avatar: id, potus_avatar_url: null }, "Profile picture updated.");
  };
  const savePotusBanner = async (id: string) => {
    setPotusBanner(id); setPotusBannerUrlCustom(null); setBannerPicker(false);
    await savePotusMods({ potus_banner: id, potus_banner_url: null }, "Banner updated.");
  };
  const saveCustomAvatarUrl = async () => {
    const url = customPfpInput.trim();
    if (!url) return;
    setPotusAvatarUrlCustom(url); setPfpPicker(false); setCustomPfpInput("");
    await savePotusMods({ potus_avatar_url: url }, "Custom profile picture set.");
  };
  const saveCustomBannerUrl = async () => {
    const url = customBannerInput.trim();
    if (!url) return;
    setPotusBannerUrlCustom(url); setBannerPicker(false); setCustomBannerInput("");
    await savePotusMods({ potus_banner_url: url }, "Custom banner set.");
  };

  const tweet = async () => {
    if (!content.trim()) return;
    setBusy(true);
    try {
      const xUserId = isSec ? (secUser?.id || secretary?.x_user?.id || null) : (potusUser?.id || null);
      const likes = 200_000 + Math.floor(Math.random() * 2_800_000);
      const retweets = Math.floor(likes / (4 + Math.random() * 6));
      const { data, error } = await supabase.from("tweets").insert({
        campaign_id: campaign.id, week: campaign.current_week,
        author_handle: "@" + composeHandle, author_name: composeName,
        author_type: isSec ? "politician" : "potus", verified_kind: composeKind,
        x_user_id: xUserId,
        content, likes, retweets,
      }).select().single();
      if (error) throw error;
      if (!isSec) {
        await supabase.from("decisions").insert({
          campaign_id: campaign.id, week: campaign.current_week,
          kind: "tweet", title: content.slice(0, 80), details: content,
        });
      }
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

  const toggleFollow = async (u: any) => {
    if (!u || u.ref_kind === "potus") return;
    const next = !u.is_followed_by_potus;
    setXUsers((arr) => arr.map((x) => (x.id === u.id ? { ...x, is_followed_by_potus: next } : x)));
    const { error } = await supabase.from("x_users").update({ is_followed_by_potus: next }).eq("id", u.id);
    if (error) { toast.error(error.message); load(); }
  };

  const top = tweets.filter((t) => !t.reply_to);
  const secUser = isSec ? (xUsers.find((u) => cleanHandle(u.handle) === cleanHandle(cabinetHandle || "")) || secretary?.x_user) : null;
  const composeHandle = isSec ? (secUser?.handle || cabinetHandle || secretary?.name || "Secretary") : potusHandle;
  const composeName = isSec ? (secUser?.display_name || secretary?.name || "Secretary") : authorName;
  const composeKind = isSec ? (secUser?.verified_kind || "gray") : "gray";
  const repliesByParent: Record<string, any[]> = {};
  for (const t of tweets) if (t.reply_to) (repliesByParent[t.reply_to] ||= []).push(t);

  const followedIds = new Set(xUsers.filter((u) => u.is_followed_by_potus).map((u) => u.id));
  const followingFeed = top.filter((t) => t.x_user_id && followedIds.has(t.x_user_id));

  // === PROFILE VIEW ===
  if (viewingHandle) {
    const u = userByHandle[viewingHandle];
    const samplePost = tweets.find((t) => cleanHandle(t.author_handle) === viewingHandle);
    const fallbackName = u?.display_name || samplePost?.author_name || viewingHandle;
    const kind = u?.verified_kind || (samplePost ? deriveKind(samplePost) : "none");

    // Current real posts.
    let posts: any[] = tweets.filter((t) => cleanHandle(t.author_handle) === viewingHandle && !t.reply_to);

    // Always include secretary's historical statements (member_tweets) on top of any live posts.
    if (isSec && cleanHandle(cabinetHandle || "") === viewingHandle) {
      const memberTweets = (secretary?.member_tweets || []) as any[];
      const historical = memberTweets.map((mt: any, i: number) => ({
        id: `mt-${i}-${mt.week ?? i}`,
        author_handle: "@" + viewingHandle,
        author_name: secretary.name,
        author_type: "politician",
        verified_kind: "gray",
        content: mt.content,
        week: mt.week ?? 0,
        likes: 20_000 + Math.floor(Math.random() * 480_000),
        retweets: 5_000 + Math.floor(Math.random() * 140_000),
        _historical: true,
      }));
      // Live posts first, then historical (de-dup by content).
      const seen = new Set(posts.map((p) => p.content));
      for (const h of historical) if (!seen.has(h.content)) posts.push(h);
    }

    const userReplies = tweets.filter((t) => cleanHandle(t.author_handle) === viewingHandle && t.reply_to);
    const isFollowed = !!u?.is_followed_by_potus;
    const followerDisplay = u?.follower_count ?? (posts.length * 240);
    const isMe = u?.ref_kind === "potus" || viewingHandle.toLowerCase() === cleanHandle(potusHandle).toLowerCase();

    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto p-0 bg-black text-white border-zinc-700 [&>button:last-child]:hidden">
          <div className="sticky top-0 z-20 bg-black/85 backdrop-blur-md border-b border-zinc-800 px-3 py-2.5 flex items-center gap-4">
            <button onClick={() => setViewingHandle(null)} className="p-2 rounded-full hover:bg-zinc-900">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-[17px] leading-tight">{fallbackName}</div>
              <div className="text-[12px] text-zinc-500">{posts.length} post{posts.length === 1 ? "" : "s"}</div>
            </div>
            <DialogClose asChild><Button variant="ghost" size="icon" aria-label="Close" className="shrink-0"><XIcon className="w-5 h-5" /></Button></DialogClose>
          </div>
          {/* Banner image */}
          <div className="relative h-36 bg-zinc-800 overflow-hidden">
            <img
              src={bannerUrl(viewingHandle, isMe ? potusBanner : null, isMe ? potusBannerUrlCustom : null)}
              alt=""
              className="w-full h-full object-cover"
              loading="lazy"
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = bannerUrl(viewingHandle); }}
            />
            {isMe && (
              <button onClick={() => setBannerPicker(true)}
                className="absolute top-2 right-2 px-2.5 h-8 rounded-full bg-black/65 hover:bg-black/85 border border-white/20 flex items-center gap-1.5 text-xs font-semibold"
                aria-label="Change banner">
                <ImageIcon className="w-3.5 h-3.5" /> Edit banner
              </button>
            )}
          </div>
          <div className="px-4 pb-3 -mt-14">
            <div className="flex items-end justify-between">
              <div className="relative border-4 border-black rounded-full">
                <Avatar handle={viewingHandle} kind={kind} name={fallbackName} size={96}
                  overrideSeed={isMe ? potusAvatar : null}
                  customUrl={isMe ? potusAvatarUrlCustom : null} />
                {isMe && !lockedPortrait && (
                  <button onClick={() => setPfpPicker(true)}
                    className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-sky-500 hover:bg-sky-600 border-2 border-black flex items-center justify-center"
                    aria-label="Change profile picture">
                    <Pencil className="w-3.5 h-3.5 text-white" />
                  </button>
                )}
              </div>
              {!isMe && !isSec && (
                <Button
                  onClick={() => u && toggleFollow(u)}
                  className={`rounded-full font-bold px-4 h-9 text-[14px] ${isFollowed
                    ? "bg-transparent text-white border border-zinc-600 hover:bg-red-950/40 hover:border-red-900 hover:text-red-500"
                    : "bg-white text-black hover:bg-zinc-200"}`}>
                  {isFollowed ? "Following" : "Follow"}
                </Button>
              )}
            </div>
            <div className="mt-3">
              <div className="flex items-center gap-1.5">
                <h2 className="font-extrabold text-[20px] leading-tight">{fallbackName}</h2>
                <VerifiedBadge kind={kind} className="w-[18px] h-[18px]" />
              </div>
              <div className="text-zinc-500 text-[15px]">@{viewingHandle}</div>
              {u?.bio && <p className="mt-3 text-[15px] leading-snug">{u.bio}</p>}
              <div className="mt-3 flex items-center gap-1 text-[13px] text-zinc-500">
                <CalendarDays className="w-4 h-4" /> Joined {monthName(viewingHandle)} {u?.joined_year ?? 2018}
              </div>
              <div className="mt-3 flex gap-5 text-[14px]">
                <span><span className="font-bold text-white">{fmt(u?.following_count ?? 0)}</span> <span className="text-zinc-500">Following</span></span>
                <span><span className="font-bold text-white">{fmt(followerDisplay)}</span> <span className="text-zinc-500">Followers</span></span>
              </div>
            </div>
          </div>
          <div className="border-b border-zinc-800 grid grid-cols-2 text-[15px] font-semibold">
            <button onClick={() => setProfileTab("posts")} className={`py-3.5 text-center relative ${profileTab === "posts" ? "" : "text-zinc-500"}`}>
              Posts
              {profileTab === "posts" && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />}
            </button>
            <button onClick={() => setProfileTab("replies")} className={`py-3.5 text-center relative ${profileTab === "replies" ? "" : "text-zinc-500"}`}>
              Replies
              {profileTab === "replies" && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />}
            </button>
          </div>
          <div className="divide-y divide-zinc-800">
            {profileTab === "posts" && posts.length === 0 && (
              <EmptyState handle={viewingHandle} kind="posts" />
            )}
            {profileTab === "posts" && posts.map((t) => (
              <TweetCard key={t.id} t={t} onProfile={openProfile}
                replyCount={repliesByParent[t.id]?.length || 0}
                potusAvatarOverride={potusAvatar} potusCustomUrl={potusAvatarUrlCustom} />
            ))}
            {profileTab === "replies" && userReplies.length === 0 && (
              <EmptyState handle={viewingHandle} kind="replies" />
            )}
            {profileTab === "replies" && userReplies.map((r) => {
              const parent = tweetById[r.reply_to];
              return (
                <div key={r.id}>
                  {parent && <TweetCard t={parent} onProfile={openProfile} threadTop
                    replyCount={repliesByParent[parent.id]?.length || 0}
                    potusAvatarOverride={potusAvatar} potusCustomUrl={potusAvatarUrlCustom} />}
                  <TweetCard t={r} reply onProfile={openProfile} potusAvatarOverride={potusAvatar} potusCustomUrl={potusAvatarUrlCustom} />
                </div>
              );
            })}
          </div>

          {/* PFP picker overlay */}
          {pfpPicker && isMe && (
            <Dialog open onOpenChange={() => setPfpPicker(false)}>
              <DialogContent className="max-w-md bg-black text-white border-zinc-700">
                <div className="text-lg font-bold mb-3">Choose your profile picture</div>
                <div className="grid grid-cols-3 gap-3">
                  {POTUS_AVATAR_PRESETS.map((p) => (
                    <button key={p.id} onClick={() => savePotusAvatar(p.id)}
                      className={`relative aspect-square rounded-full overflow-hidden border-2 transition
                        ${potusAvatar === p.id && !potusAvatarUrlCustom ? "border-sky-500 ring-2 ring-sky-500/40" : "border-zinc-700 hover:border-zinc-500"}`}>
                      <img src={potusAvatarUrl(p)} alt="" className="w-full h-full object-cover" />
                      {potusAvatar === p.id && !potusAvatarUrlCustom && (
                        <span className="absolute bottom-1 right-1 bg-sky-500 rounded-full p-0.5">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {isUltimate ? (
                  <div className="mt-4 border-t border-zinc-800 pt-3">
                    <div className="text-xs uppercase tracking-wider text-amber-400 font-bold mb-2">Ultimate · Custom image URL</div>
                    <div className="flex gap-2">
                      <Input value={customPfpInput} onChange={(e) => setCustomPfpInput(e.target.value)}
                        placeholder="https://your-image.png" className="bg-zinc-900 border-zinc-700 text-white text-sm" />
                      <Button onClick={saveCustomAvatarUrl} disabled={!customPfpInput.trim()}
                        className="bg-amber-500 hover:bg-amber-600 text-black font-bold">Set</Button>
                    </div>
                    {potusAvatarUrlCustom && (
                      <p className="text-[11px] text-zinc-500 mt-2 truncate">Current custom: {potusAvatarUrlCustom}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 mt-3">Patriotic presets. Upgrade to Ultimate for custom uploads.</p>
                )}
              </DialogContent>
            </Dialog>
          )}

          {/* Banner picker overlay */}
          {bannerPicker && isMe && (
            <Dialog open onOpenChange={() => setBannerPicker(false)}>
              <DialogContent className="max-w-lg bg-black text-white border-zinc-700">
                <div className="text-lg font-bold mb-3">Choose your banner</div>
                <div className="grid grid-cols-2 gap-3">
                  {POTUS_BANNER_PRESETS.map((p) => (
                    <button key={p.id} onClick={() => savePotusBanner(p.id)}
                      className={`relative aspect-[3/1] rounded-lg overflow-hidden border-2 transition
                        ${potusBanner === p.id && !potusBannerUrlCustom ? "border-sky-500 ring-2 ring-sky-500/40" : "border-zinc-700 hover:border-zinc-500"}`}>
                      <img src={potusBannerUrl(p)} alt={p.label} className="w-full h-full object-cover" />
                      <span className="absolute bottom-1 left-1 right-1 text-[10px] font-semibold text-white bg-black/55 rounded px-1.5 py-0.5 truncate">{p.label}</span>
                      {potusBanner === p.id && !potusBannerUrlCustom && (
                        <span className="absolute top-1 right-1 bg-sky-500 rounded-full p-0.5">
                          <Check className="w-3 h-3 text-white" />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {isUltimate ? (
                  <div className="mt-4 border-t border-zinc-800 pt-3">
                    <div className="text-xs uppercase tracking-wider text-amber-400 font-bold mb-2">Ultimate · Custom banner URL</div>
                    <div className="flex gap-2">
                      <Input value={customBannerInput} onChange={(e) => setCustomBannerInput(e.target.value)}
                        placeholder="https://your-banner.jpg" className="bg-zinc-900 border-zinc-700 text-white text-sm" />
                      <Button onClick={saveCustomBannerUrl} disabled={!customBannerInput.trim()}
                        className="bg-amber-500 hover:bg-amber-600 text-black font-bold">Set</Button>
                    </div>
                    {potusBannerUrlCustom && (
                      <p className="text-[11px] text-zinc-500 mt-2 truncate">Current custom: {potusBannerUrlCustom}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 mt-3">Patriotic presets. Upgrade to Ultimate for custom uploads.</p>
                )}
              </DialogContent>
            </Dialog>
          )}
        </DialogContent>
      </Dialog>
    );
  }

  // === FEED VIEW ===
  const feed = feedTab === "following" ? followingFeed : top;
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto p-0 bg-black text-white border-zinc-700 [&>button:last-child]:hidden">
        <div className="sticky top-0 z-20 bg-black/85 backdrop-blur-md border-b border-zinc-800">
          <div className="px-4 pt-3 pb-1 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <XIcon className="w-6 h-6 fill-white" strokeWidth={3} />
              <span className="font-bold text-[20px]">Home</span>
            </div>
            <div className="flex items-center gap-2">
              <Avatar handle={potusHandle} kind="gray" name={authorName} size={32}
                overrideSeed={potusAvatar} customUrl={potusAvatarUrlCustom} onClick={() => openProfile(potusHandle)} />
              <DialogClose asChild><Button variant="ghost" size="icon" aria-label="Close"><XIcon className="w-5 h-5" /></Button></DialogClose>
            </div>
          </div>
          <div className="grid grid-cols-2 text-[15px] font-semibold border-b border-zinc-800">
            <button onClick={() => setFeedTab("foryou")} className={`py-3.5 text-center relative ${feedTab === "foryou" ? "" : "text-zinc-500"}`}>
              For you
              {feedTab === "foryou" && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />}
            </button>
            <button onClick={() => setFeedTab("following")} className={`py-3.5 text-center relative ${feedTab === "following" ? "" : "text-zinc-500"}`}>
              Following
              {feedTab === "following" && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-1 rounded-full bg-sky-500" />}
            </button>
          </div>
        </div>

        {!isSec && (
          <div className="border-b border-zinc-800 px-4 py-3">
            <div className="flex gap-3">
              <Avatar handle={composeHandle} kind={composeKind} name={composeName} size={40} overrideSeed={potusAvatar} customUrl={potusAvatarUrlCustom} />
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
        )}

        <div className="divide-y divide-zinc-800">
          {feed.length === 0 && (
            <div className="p-16 text-center text-zinc-500 text-sm">
              {feedTab === "following"
                ? <><p className="text-base mb-2">Your Following feed is empty.</p><p className="text-xs">Tap a profile and hit Follow.</p></>
                : <><p className="text-base mb-2">The timeline is quiet.</p><p className="text-xs">Post something — or advance the week to see what people are saying.</p></>}
            </div>
          )}
          {feed.map((t) => {
            const replies = (repliesByParent[t.id] || []).slice(0, 8);
            const totalReplies = repliesByParent[t.id]?.length || 0;
            const expanded = expandedTweetId === t.id;
            const isOwn = t.author_type === "potus";
            return (
              <div key={t.id}>
                <TweetCard t={t} loading={reactingTo === t.id} onProfile={openProfile}
                  replyCount={totalReplies}
                  potusAvatarOverride={potusAvatar} potusCustomUrl={potusAvatarUrlCustom}
                  onClick={isOwn ? () => setExpandedTweetId(expanded ? null : t.id) : undefined} />
                {expanded && isOwn && replies.length > 0 && (
                  <div className="bg-zinc-950/40 border-t border-zinc-800">
                    <div className="px-4 py-2 text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                      Showing {replies.length} of {totalReplies} {totalReplies === 1 ? "reply" : "replies"}
                    </div>
                    {replies.map((r) => (
                      <TweetCard key={r.id} t={r} reply onProfile={openProfile} potusAvatarOverride={potusAvatar} potusCustomUrl={potusAvatarUrlCustom} />
                    ))}
                  </div>
                )}
                {expanded && isOwn && replies.length === 0 && (
                  <div className="px-4 py-3 text-xs text-zinc-500 italic bg-zinc-950/40 border-t border-zinc-800">
                    No replies yet on this post.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};

function EmptyState({ handle, kind }: { handle: string; kind: string }) {
  return (
    <div className="px-6 py-12 text-center text-zinc-500">
      <Sparkles className="w-7 h-7 mx-auto mb-2 opacity-60" />
      <p className="text-sm">@{handle} hasn't {kind === "replies" ? "replied to anything" : "posted"} yet.</p>
    </div>
  );
}

function TweetCard({ t, reply, loading, onProfile, replyCount, threadTop, onClick, potusAvatarOverride, potusCustomUrl }: any) {
  const kind = deriveKind(t);
  const cleanHandle = (t.author_handle || "").replace(/^@/, "");
  const isPotus = t.author_type === "potus" || /^@?potus$/i.test(t.author_handle || "");
  return (
    <div
      onClick={onClick}
      className={`px-4 py-3 hover:bg-zinc-950/60 transition-colors relative ${reply ? "pl-16" : ""} ${onClick ? "cursor-pointer" : ""}`}
    >
      {threadTop && (
        <div className="absolute left-[35px] top-[60px] bottom-0 w-px bg-zinc-700" />
      )}
      <div className="flex items-start gap-3">
        <Avatar handle={cleanHandle} kind={kind} name={t.author_name}
          size={reply ? 36 : 44}
          overrideSeed={isPotus ? potusAvatarOverride : null}
          customUrl={isPotus ? potusCustomUrl : null}
          onClick={() => onProfile?.(t.author_handle)} />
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
          <TweetBody text={t.content} onMention={onProfile} />
          <div className="flex flex-wrap items-center justify-between gap-y-1 mt-3 max-w-md text-zinc-500" onClick={(e) => e.stopPropagation()}>
            <button className="flex items-center gap-1.5 group hover:text-sky-400 transition-colors text-[13px]">
              <div className="p-1.5 rounded-full group-hover:bg-sky-500/10"><MessageCircle className="w-[18px] h-[18px]" /></div>
              {fmt(Math.max(replyCount ?? 0, Math.floor(((t.likes || 0) * 0.06) + ((t.retweets || 0) * 0.35))))}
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
