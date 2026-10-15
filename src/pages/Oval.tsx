import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NationalSeal } from "@/components/NationalSeal";
import { ArrowLeft, Twitter, Users, BarChart3, Globe, Building2, Calendar, FastForward, FileText, Megaphone, Loader2, Crosshair, Landmark, Vote, Mail, Globe2, Sparkles, Rocket, Shield, Radio as RadioIcon, Tv as TvIcon, Handshake, Users2, Scale, Eye, CloudLightning, Newspaper } from "lucide-react";
import { LobbiesDialog } from "@/components/oval/LobbiesDialog";
import { applyLobbyWeek, lobbiesActiveInEra } from "@/lib/lobbies";
import { ViewModeSwitcher } from "@/components/ViewModeSwitcher";
import { toast } from "sonner";
import { DecisionPanel } from "@/components/oval/DecisionPanel";
import { PressConferenceDialog } from "@/components/oval/PressConferenceDialog";
import { StatementChoiceDialog } from "@/components/oval/StatementChoiceDialog";
import { PolicyChoiceDialog } from "@/components/oval/PolicyChoiceDialog";
import { SignLawDialog } from "@/components/oval/SignLawDialog";
import { StatsRibbon } from "@/components/oval/StatsRibbon";
import { ActiveEvents } from "@/components/oval/ActiveEvents";
import { PendingDecisions } from "@/components/oval/PendingDecisions";
import { WeekResultDialog } from "@/components/oval/WeekResultDialog";
import { TwitterDialog } from "@/components/oval/TwitterDialog";
import { AddressDialog } from "@/components/oval/AddressDialog";
import { OrganizationsDialog } from "@/components/oval/OrganizationsDialog";
import { CabinetDialog } from "@/components/oval/CabinetDialog";
import { StatsDialog } from "@/components/oval/StatsDialog";
import { ForeignDialog } from "@/components/oval/ForeignDialog";
import { HistoryDialog } from "@/components/oval/HistoryDialog";
import { SituationRoomDialog } from "@/components/oval/SituationRoomDialog";
import { CongressDialog } from "@/components/oval/CongressDialog";
import { CampaignDialog } from "@/components/oval/CampaignDialog";
import { GameOverDialog } from "@/components/oval/GameOverDialog";
import { UNDialog } from "@/components/oval/UNDialog";
import { InboxDialog } from "@/components/oval/InboxDialog";
import { EventResponseDialog } from "@/components/oval/EventResponseDialog";
import { ElectionMinigame } from "@/components/oval/ElectionMinigame";
import { CheatConsole } from "@/components/oval/CheatConsole";
import { SpaceAgencyDialog } from "@/components/oval/SpaceAgencyDialog";
import { CourtDialog, IntelDialog } from "@/components/oval/CourtIntelDialogs";
import { resolveCourtTurn, courtContext } from "@/lib/court";
import { resolveIntelTurn, intelContext } from "@/lib/intel";
import { resolveTheaterTurn, theaterContext, theaterLosses, applyTheaterLosses } from "@/lib/strategic";
import { garrisonContext } from "@/lib/garrisons";
import { resolveDisasterTurn, disasterContext, initialDisasters } from "@/lib/disasters";
import { BriefingDialog } from "@/components/oval/BriefingDialog";
import { DisasterDialog } from "@/components/oval/DisasterDialog";
import { GroupChatsDialog } from "@/components/oval/GroupChatsDialog";
import { Af1MeetingDialog } from "@/components/oval/Af1MeetingDialog";
import { loadAf1, saveAf1, hasAf1Mod } from "@/lib/af1";
import { PMQsDialog } from "@/components/oval/PMQsDialog";
import { AssassinationDialog } from "@/components/oval/AssassinationDialog";
import { ScandalDialog } from "@/components/oval/ScandalDialog";
import { LegacyDialog } from "@/components/oval/LegacyDialog";
import { rollAssassination, rollScandal, type AssassinationRoll, type ScandalTrigger, persistStats } from "@/lib/liveEvents";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PremiumLockDialog } from "@/components/PremiumLockDialog";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useIsPremium } from "@/hooks/useIsPremium";
import { useIsUltimate } from "@/hooks/useIsUltimate";
import { getLocale } from "@/lib/locale";
import { yearOf, spaceProgramAvailable } from "@/lib/eras";
import { turnLabel, turnNoun, turnWeeks } from "@/lib/turns";
import { resolveSpaceTurn, spaceContext } from "@/lib/spaceProgram";
import { mediumForYear } from "@/lib/orgs";
import { useHighlightSettings } from "@/lib/uiSettings";
import { withMilitaryDefaults } from "@/lib/militaryDefaults";

export default function Oval() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const adminView = params.get("admin") === "1";
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState<any>(null);
  const [decisions, setDecisions] = useState<any[]>([]);
  const [advancing, setAdvancing] = useState(false);
  const [decisionKind, setDecisionKind] = useState<null | "policy" | "statement">(null);
  const [statementChooser, setStatementChooser] = useState(false);
  const [policyChooser, setPolicyChooser] = useState(false);
  const [signLawOpen, setSignLawOpen] = useState(false);
  const [pressConference, setPressConference] = useState(false);
  const [latestResult, setLatestResult] = useState<any>(null);
  const [latestElection, setLatestElection] = useState<any>(null);
  const [showResult, setShowResult] = useState(false);
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [disasterOpen, setDisasterOpen] = useState(false);
  const [openDialog, setOpenDialog] = useState<null | "twitter" | "address" | "cabinet" | "stats" | "foreign" | "history" | "situation" | "congress" | "campaign" | "un" | "inbox" | "orgs" | "lobbies" | "pmqs">(null);
  const [autoOpenSender, setAutoOpenSender] = useState<any | null>(null);
  const [respondEvent, setRespondEvent] = useState<any | null>(null);
  const [unreadInbox, setUnreadInbox] = useState(0);
  const [rateLimited, setRateLimited] = useState(false);
  const [premiumLock, setPremiumLock] = useState<{ feature: string; tier?: "premium" | "ultimate" } | null>(null);
  const [electionGame, setElectionGame] = useState(false);
  const [cheatOpen, setCheatOpen] = useState(false);
  const [spaceOpen, setSpaceOpen] = useState(false);
  const [groupChatsOpen, setGroupChatsOpen] = useState(false);
  const [af1Meeting, setAf1Meeting] = useState<{ actor_id: string; mode: "visit" | "invite" } | null>(null);
  const { isAdmin, realAdmin } = useIsAdmin();
  const [skipWeeks, setSkipWeeks] = useState<number>(1);
  const { isPremium } = useIsPremium();
  const { isUltimate } = useIsUltimate();
  const [assassination, setAssassination] = useState<AssassinationRoll | null>(null);
  const [scandal, setScandal] = useState<ScandalTrigger | null>(null);
  const [legacyOpen, setLegacyOpen] = useState(false);

  const load = async () => {
    if (!id) return;
    const [{ data: c }, { data: d }, { count: ic }] = await Promise.all([
      supabase.from("campaigns").select("*").eq("id", id).single(),
      supabase.from("decisions").select("*").eq("campaign_id", id).order("created_at", { ascending: false }),
      supabase.from("inbox_messages").select("id", { count: "exact", head: true }).eq("campaign_id", id).eq("read", false),
    ]);
    if (c) {
      // Backfill military stockpile so values never appear missing in the
      // Situation Room UI even when the AI returns a partial update.
      c.military_stats = withMilitaryDefaults(c.military_stats, c.country);
    }
    setCampaign(c);
    setDecisions((d || []).filter((x: any) => x.week === c?.current_week));
    setUnreadInbox(ic || 0);
  };
  useEffect(() => { load(); }, [id]);

  // After recap closes, auto-open AF1 meeting if one is in session.
  useEffect(() => {
    if (!campaign || showResult) return;
    if (!hasAf1Mod(campaign)) return;
    const s = loadAf1(campaign.id);
    if (s.in_session && !af1Meeting) {
      setAf1Meeting({ actor_id: s.in_session.actor_id, mode: s.in_session.mode });
    }
  }, [campaign, showResult, af1Meeting]);

  const buildRoundContext = (c: any, enemies: Record<string, string> = {}): string | undefined => {
    const m = c?.mods || {};
    const year = yearOf(c?.start_year || 2026, c?.current_week || 1);
    return [
      spaceContext(m.space),
      m.supreme_court ? courtContext(m.court) : undefined,
      m.spy_mode ? intelContext(m.intel) : undefined,
      m.natural_disasters ? disasterContext(m.disasters, year, c?.country) : undefined,
      garrisonContext(withMilitaryDefaults(c?.military_stats, c?.country), year, c?.country),
      ...(m.strategic_mode ? Object.entries(m.strategic || {}).map(([cid, t]: any) => theaterContext(enemies[cid] || "the enemy", t)) : []),
    ].filter(Boolean).join("\n\n") || undefined;
  };

  // Resolve this turn's strategic operations and natural disasters BEFORE the AI writes the week,
  // so the AI is told the exact results. Re-running after a failed advance is a no-op.
  const resolvePreRound = async (): Promise<{ fresh: any; enemies: Record<string, string> } | null> => {
    try {
      const { data: fresh } = await supabase.from("campaigns").select("*").eq("id", id).maybeSingle();
      if (!fresh) return null;
      const enemies: Record<string, string> = {};
      if (fresh.game_status !== "active") return { fresh, enemies };
      const fm: any = fresh.mods || {};
      const next: any = { ...fm }; const evs: any[] = []; let delta = 0; let changed = false;
      const week = fresh.current_week; const span = turnWeeks(fresh);
      if (fm.strategic_mode && fm.strategic) {
        const { data: cons } = await supabase.from("conflicts").select("id,enemy,us_deployed,us_casualties").in("id", Object.keys(fm.strategic));
        const strat: any = {};
        for (const [cid, t] of Object.entries(fm.strategic) as any) {
          const con: any = cons?.find((x: any) => x.id === cid);
          if (con) enemies[cid] = con.enemy;
          if ((t.ops?.length ?? 0) === 0 && (t.last_week ?? 0) >= week) { strat[cid] = t; continue; }
          const o = resolveTheaterTurn(t, week);
          strat[cid] = o.theater; delta += o.approvalDelta; evs.push(...o.events); changed = true;
          const loss = theaterLosses(t, o.theater);
          if (con && Object.values(loss).some(v => v > 0)) await supabase.from("conflicts").update(applyTheaterLosses(con.us_deployed, con.us_casualties, loss) as any).eq("id", cid);
        }
        next.strategic = strat;
      }
      if (fm.natural_disasters) {
        const o = resolveDisasterTurn(fm.disasters || initialDisasters(), week, span, { seed: fresh.id, startYear: fresh.start_year, country: fresh.country });
        next.disasters = o.state; delta += o.approvalDelta; evs.push(...o.events);
        if (o.events.length || o.state !== fm.disasters) changed = true;
      }
      const approval = Math.max(0, Math.min(100, Number(fresh.approval) + delta));
      if (changed) {
        const { error } = await supabase.from("campaigns").update({ mods: next, approval }).eq("id", id);
        if (error) throw error;
        evs.slice(0, 8).forEach(e => (e.tone === "bad" ? toast.error : toast.success)(e.text));
      }
      return { fresh: { ...fresh, mods: next, approval }, enemies };
    } catch { return null; }
  };
  const [courtOpen, setCourtOpen] = useState(false);
  const [intelOpen, setIntelOpen] = useState(false);

  const advanceWeek = async () => {
    setAdvancing(true);
    const n = realAdmin ? Math.max(1, Math.min(520, skipWeeks || 1)) : 1;
    try {
      if (realAdmin && n > 1) {
        const targetWeek = (campaign.current_week || 1) + (n - 1);
        const { error: upErr } = await supabase
          .from("campaigns").update({ current_week: targetWeek }).eq("id", id);
        if (upErr) throw upErr;
        toast.info(`Fast-forwarded ${n - 1} week${n - 1 === 1 ? "" : "s"} — simulating final week now…`);
      }
      const pre = await resolvePreRound();
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "advance_week", campaign_id: id, extra_context: buildRoundContext(pre?.fresh || campaign, pre?.enemies) },
      });
      if (error) throw error;
      if (data?.rate_limited) { setRateLimited(true); }
      else if (data?.error) throw new Error(data.error);
      else {
        setLatestResult(data.result);
        setLatestElection(data.election || null);
        setShowResult(true);
      }
      // Space program: progress missions by the game time that just elapsed.
      try {
        const { data: fresh } = await supabase.from("campaigns").select("mods, approval, current_week, game_status, start_year").eq("id", id).maybeSingle();
        const sp = (fresh?.mods as any)?.space;
        if (fresh && sp && fresh.game_status === "active" && (sp.last_week ?? 0) < fresh.current_week) {
          const span = turnWeeks(fresh);
          const out = resolveSpaceTurn(sp, fresh.current_week - span, span, fresh.start_year);
          await supabase.from("campaigns").update({
            mods: { ...(fresh.mods as any), space: out.state },
            approval: Math.max(0, Math.min(100, Number(fresh.approval) + out.approvalDelta)),
          }).eq("id", id);
          out.events.forEach(e => (e.tone === "good" ? toast.success : toast.error)(e.text));
        }
      } catch { /* non-fatal */ }
      // Supreme Court & intelligence mods: resolve the elapsed game time.
      try {
        const { data: fresh } = await supabase.from("campaigns").select("mods, approval, current_week, game_status, party, stats, start_year").eq("id", id).maybeSingle();
        const fm: any = fresh?.mods || {};
        if (fresh && fresh.game_status === "active" && (fm.court || fm.intel)) {
          const span = turnWeeks(fresh);
          const from = fresh.current_week - span;
          let delta = 0; const next = { ...fm }; const evs: any[] = [];
          if (fm.supreme_court && fm.court && (fm.court.last_week ?? 0) < fresh.current_week) {
            const { data: law } = await supabase.from("bills").select("title").eq("campaign_id", id).eq("status", "signed").order("week_resolved", { ascending: false }).limit(1).maybeSingle();
            const o = resolveCourtTurn(fm.court, from, span, { party: fresh.party, senateSupport: Number((fresh.stats as any)?.senate_support ?? 50), recentLaw: law?.title, startYear: (fresh as any).start_year });
            next.court = o.state; delta += o.approvalDelta; evs.push(...o.events);
          }
          if (fm.spy_mode && fm.intel && (fm.intel.last_week ?? 0) < fresh.current_week) {
            const o = resolveIntelTurn(fm.intel, from, span);
            next.intel = o.state; delta += o.approvalDelta; evs.push(...o.events);
          }
          if (evs.length || next.court !== fm.court || next.intel !== fm.intel) {
            await supabase.from("campaigns").update({ mods: next, approval: Math.max(0, Math.min(100, Number(fresh.approval) + delta)) }).eq("id", id);
            evs.forEach(e => (e.tone === "bad" ? toast.error : toast.success)(e.text));
          }
        }
      } catch { /* non-fatal */ }
      // Weekly lobby cycle: recompute standings & apply endorsement/opposition effects.
      try {
        const { data: fresh } = await supabase.from("campaigns").select("*").eq("id", id).maybeSingle();
        if (fresh && fresh.game_status === "active" && (fresh.mods as any)?.lobbies !== false) {
          const eff = await applyLobbyWeek(fresh);
          if (Math.abs(eff.approvalDelta) > 0.2 || eff.fundsDelta !== 0) {
            const parts: string[] = [];
            if (Math.abs(eff.approvalDelta) > 0.2) parts.push(`${eff.approvalDelta > 0 ? "+" : ""}${eff.approvalDelta.toFixed(1)} approval`);
            if (eff.fundsDelta > 0) parts.push(`+$${Math.round(eff.fundsDelta).toLocaleString()} bundled`);
            toast.message("Lobbies weighed in", { description: parts.join(" · ") });
          }
        }
      } catch { /* non-fatal */ }
      await load();

      // Live events: assassination + scandal rolls on the fresh campaign.
      try {
        const { data: fresh } = await supabase.from("campaigns").select("*").eq("id", id).maybeSingle();
        if (fresh && fresh.game_status === "active") {
          const aRoll = rollAssassination(fresh);
          if (aRoll.triggered) {
            setAssassination(aRoll);
          } else {
            const sRoll = rollScandal(fresh, decisions.length, 0);
            // Always persist meter drift so it's visible in the ribbon.
            await persistStats(fresh.id, { scandal_meter: sRoll.meter });
            if (sRoll.triggered) setScandal(sRoll);
          }
        }
      } catch { /* non-fatal */ }

      // AF1: if a meeting was scheduled, promote pending → in_session so the meeting dialog opens after recap.
      if (campaign && hasAf1Mod(campaign)) {
        const s = loadAf1(id!);
        if (s.pending) {
          const next = { ...s, in_session: { actor_id: s.pending.actor_id, mode: s.pending.mode, started_week: (campaign.current_week || 1) + 1 }, pending: null };
          saveAf1(id!, next);
        }
      }
    } catch (e: any) {
      toast.error(e.message ?? "Failed to advance week");
    } finally {
      setAdvancing(false);
    }
  };

  if (!campaign) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Entering {getLocale(campaign?.country).buildingShort}…</div>;
  const L = getLocale(campaign.country);

  const gameOver = campaign.game_status && campaign.game_status !== "active";
  const lock = (fn: () => void) => () => { if (adminView) { toast.error("Read-only: admin inspection mode"); return; } fn(); };
  const premiumGate = (feature: string, fn: () => void) => () => {
    if (adminView) { toast.error("Read-only: admin inspection mode"); return; }
    if (!isPremium) { setPremiumLock({ feature }); return; }
    fn();
  };
  const mods = (campaign.mods || {}) as Record<string, boolean>;
  const godOrAdmin = !!mods.god_mode || !!mods.admin_mode;
  // Election minigame: appears in a fixed 6-week window starting 26 weeks
  // (≈6 months) before term ends, and disappears once played OR once the
  // window closes (so it's gone after re-election or after the term ends
  // without re-election). Window: [term_length - 26, term_length - 20].
  const _term = campaign.term_length || 208;
  const electionEligible =
    !campaign.election_minigame_played &&
    mods.election_minigame !== false &&
    campaign.country !== "UK" &&
    campaign.current_week >= _term - 26 &&
    campaign.current_week <= _term - 20;
  const displayYear = yearOf(campaign.start_year || 2026, campaign.current_week);

  return (
    <main className="min-h-screen pb-24">
      <header className="presidential-bg border-b border-accent/30 sm:sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto sm:flex-1">
            <button onClick={() => navigate("/campaigns")} className="text-primary-foreground/70 hover:text-primary-foreground shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <NationalSeal country={campaign.country} className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="serif text-lg sm:text-xl font-bold text-primary-foreground break-words">{L.leaderTitle} {campaign.president_name}</h1>
              <p className="text-xs text-primary-foreground/60">{campaign.party} · {campaign.home_state} · {L.code === "UK" ? "" : `Term ${campaign.term_number} · `}{turnLabel(campaign)}{isPremium && <span className="ml-2 px-1 py-0.5 rounded bg-accent/20 text-accent text-[9px] font-bold uppercase tracking-wider">Premium</span>}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            <ViewModeSwitcher compact />
            <div className="text-right">
              <div className="text-2xl sm:text-3xl serif font-bold text-accent">{Math.round(campaign.approval)}%</div>
              <div className="text-[10px] uppercase tracking-wider text-primary-foreground/60">Approval</div>
            </div>
          </div>
        </div>
        <StatsRibbon campaign={campaign} />
        {adminView && (
          <div className="bg-destructive text-destructive-foreground text-center text-[11px] font-bold uppercase tracking-widest py-1">
            Admin inspection mode — read-only
          </div>
        )}
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {unreadInbox > 0 && !adminView && (
          <button
            onClick={() => setOpenDialog("inbox")}
            className="w-full paper p-3 rounded border-l-4 border-accent flex items-center gap-3 hover:shadow-presidential transition-all text-left"
          >
            <Mail className="w-5 h-5 text-accent" />
            <div className="flex-1">
              <div className="font-semibold text-sm">{unreadInbox} unread message{unreadInbox === 1 ? "" : "s"} in your inbox</div>
              <div className="text-xs text-muted-foreground">Officials and foreign leaders are trying to reach you.</div>
            </div>
            <span className="text-xs text-accent font-bold">OPEN →</span>
          </button>
        )}
        <ActiveEvents events={campaign.active_events || []} onRespond={adminView ? undefined : (e) => setRespondEvent(e)} />

        <div className="grid lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 space-y-4">
            <div>
              <h2 className="serif text-2xl font-bold mb-1">{L.code === "UK" ? "The Cabinet Room" : "The Resolute Desk"}</h2>
              <p className="text-sm text-muted-foreground">Make decisions for this {turnNoun(campaign)}, then advance time.</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <ActionTile icon={Newspaper} label="Daily Briefing" desc="Threats, what is waiting on you, and what changed last turn." onClick={() => setBriefingOpen(true)} />
              <ActionTile icon={FileText} label="Issue Policy" desc={L.code === "UK" ? "Sign laws or issue a directive." : "Sign laws or issue an executive order."} onClick={lock(() => setPolicyChooser(true))} />
              <ActionTile icon={Megaphone} label="Address the Nation" desc={L.code === "UK" ? "Issue a statement or face the lobby press." : "Issue a statement or face the press corps."} onClick={lock(() => setStatementChooser(true))} />
              {(() => {
                const med = mediumForYear(displayYear);
                const Icon = med === "radio" ? RadioIcon : med === "tv" ? TvIcon : Twitter;
                const label = med === "radio" ? "Fireside Radio" : med === "tv" ? "TV Broadcast" : "Post on X";
                const desc = med === "radio" ? "Address the nation by wireless. Hear back from across America."
                  : med === "tv" ? "Live from the Oval. Networks cut in. The country watches."
                  : "Post, read replies, see who's mad.";
                // Modern X era → reopen the full classic Twitter feed UI.
                const target = med === "x" ? "twitter" : "address";
                return <ActionTile icon={Icon} label={label} desc={desc} onClick={() => setOpenDialog(target as any)} highlight />;
              })()}
              <ActionTile icon={Users} label={`${L.cabinetWord} & ${L.staffWord}`} desc={L.code === "UK" ? "Chat with Deputy PM, Chancellor, Foreign Secretary, CDS, more." : "Chat with VP, Sec. of State, Joint Chiefs, more."} onClick={lock(() => setOpenDialog("cabinet"))} />
              <ActionTile icon={Landmark} label={L.legislature} desc={L.code === "UK" ? `Seats, approval, deliver an address to ${L.legislature}.` : "Seats, approval, deliver State of the Union."} onClick={() => setOpenDialog("congress")} />
              {L.code === "UK" && (
                <button
                  onClick={lock(() => setOpenDialog("pmqs"))}
                  className="relative text-left p-4 rounded-md transition-all hover:-translate-y-0.5 overflow-hidden bg-gradient-to-br from-[hsl(0_60%_22%)] via-[hsl(15_55%_30%)] to-[hsl(40_65%_35%)] text-white shadow-lg border-2 border-amber-300/60 hover:shadow-[0_0_28px_-6px_hsl(35_80%_55%/0.7)]"
                >
                  <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-amber-300 text-[hsl(0_60%_22%)] shadow">UK EXCLUSIVE</span>
                  <Landmark className="w-5 h-5 mb-2" />
                  <div className="font-black serif text-base drop-shadow-sm">Prime Minister's Questions</div>
                  <div className="text-xs text-white/85 mt-1">Face the Opposition across the dispatch box. Every answer moves Commons.</div>
                </button>
              )}
              <ActionTile icon={BarChart3} label="Economy & Stats" desc={`GDP, debt, inflation, polling, ${L.legislature.toLowerCase()}.`} onClick={() => setOpenDialog("stats")} />
              <ActionTile icon={Globe} label="Foreign Relations" desc="Chat with world heads of state — every nation." onClick={() => setOpenDialog("foreign")} />
              <ActionTile icon={Globe2} label="United Nations" desc="Sponsor resolutions, vote, brief your UN Ambassador." onClick={() => setOpenDialog("un")} />
              {mods.lobbies !== false && lobbiesActiveInEra(campaign.country || "US", campaign.start_year + Math.floor((campaign.current_week - 1) / 52)) && (
                <ActionTile icon={Users2} label="Lobbies & Groups" desc="NRA, unions, tech, faith, oil, greens — see who's backing you." onClick={() => setOpenDialog("lobbies")} highlight />
              )}
              
              <ActionTile icon={Mail} label={`Inbox${unreadInbox > 0 ? ` (${unreadInbox})` : ""}`} desc="Messages from officials and world leaders." onClick={() => setOpenDialog("inbox")} highlight={unreadInbox > 0} />
              <ActionTile icon={Crosshair} label="Situation Room" desc={L.code === "UK" ? "Order military action. Brief with COBR and the CDS." : "Order military action. Brief with the brass."} onClick={lock(() => setOpenDialog("situation"))} highlight />
              {campaign.campaign_mode && (
                <ActionTile icon={Vote} label="Campaign HQ" desc="Hire staff, hold rallies, run ads. Win re-election." onClick={() => setOpenDialog("campaign")} highlight />
              )}
              {electionEligible && (
                <button onClick={lock(() => setElectionGame(true))}
                  className="relative text-left p-4 rounded-md transition-all hover:-translate-y-0.5 overflow-hidden text-[hsl(220_85%_15%)] shadow-[0_0_24px_-4px_hsl(0_85%_55%/0.55),0_0_24px_-4px_hsl(220_85%_55%/0.55)] border-2 border-white/70 hover:shadow-2xl animate-shimmer"
                  style={{
                    backgroundImage: "linear-gradient(110deg, hsl(220 85% 30%) 0%, hsl(220 60% 55%) 25%, #fff 50%, hsl(0 65% 60%) 75%, hsl(0 75% 45%) 100%)",
                    backgroundSize: "200% 100%",
                  }}>
                  <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/90 text-[hsl(0_75%_35%)] shadow-md">ELECTION</span>
                  <Vote className="w-5 h-5 mb-2" />
                  <div className="font-black serif text-base drop-shadow-sm">Swing-State Sprint</div>
                  <div className="text-xs text-[hsl(220_85%_15%)]/85 mt-1">The election is weeks away. Run the final tour.</div>
                </button>
              )}
              {godOrAdmin && (
                <ActionTile icon={Sparkles} label={mods.admin_mode ? "Admin Console" : "God Mode"} desc="Edit your stats. Bend the simulation." onClick={lock(() => setCheatOpen(true))} highlight />
              )}
              {!!mods.supreme_court && (
                <ActionTile icon={Scale} label="Supreme Court" desc="Justices, vacancies, nominations and rulings." onClick={lock(() => setCourtOpen(true))} />
              )}
              {!!mods.natural_disasters && (
                <ActionTile icon={CloudLightning} label={`Disaster Response${campaign.mods?.disasters?.active?.length ? ` (${campaign.mods.disasters.active.length})` : ""}`} desc="Storms, quakes and fires. Declare, deploy, visit, fund." onClick={lock(() => setDisasterOpen(true))} highlight={!!campaign.mods?.disasters?.active?.length} />
              )}
              {!!mods.spy_mode && (
                <ActionTile icon={Eye} label="Intelligence" desc="Authorize covert operations. Mind the leaks." onClick={lock(() => setIntelOpen(true))} />
              )}
              {spaceProgramAvailable(displayYear) && !!mods.space_agency && (
                <button
                  onClick={lock(() => { if (!isUltimate) { setPremiumLock({ feature: "Space Agency Command", tier: "ultimate" }); return; } setSpaceOpen(true); })}
                  className="relative text-left p-4 rounded-md transition-all hover:-translate-y-0.5 overflow-hidden bg-gradient-to-br from-[hsl(270_70%_25%)] via-[hsl(250_75%_30%)] to-[hsl(220_80%_30%)] text-white shadow-lg border-2 border-[hsl(280_90%_65%)]/50 hover:shadow-[0_0_30px_-6px_hsl(270_80%_55%/0.7)]"
                >
                  <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/90 text-[hsl(270_80%_30%)]">
                    {isUltimate ? "ULTIMATE" : "🔒 ULTIMATE"}
                  </span>
                  <Rocket className="w-5 h-5 mb-2 text-[hsl(280_100%_85%)]" />
                  <div className="font-black serif text-base">Space Agency</div>
                  <div className="text-xs text-white/80 mt-1">Launch satellites, build a Moon base, run deep-space ops.</div>
                </button>
              )}
            </div>

            <PendingDecisions decisions={decisions} onChange={load} />
          </section>

          <aside className="space-y-4">
            <Card className="paper p-5 relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent" />
              <div className="flex items-center gap-2 text-sm font-semibold mb-2">
                <Calendar className="w-4 h-4 text-accent" /> {turnLabel(campaign)}
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                {decisions.length === 0
                  ? "No decisions queued. The country drifts. Take action, or roll the dice."
                  : `${decisions.length} decision${decisions.length === 1 ? "" : "s"} queued for this ${turnNoun(campaign)}.`}
              </p>
              <button
                onClick={advanceWeek}
                disabled={advancing || gameOver || adminView}
                className="group relative w-full overflow-hidden rounded-lg p-[2px] bg-gradient-to-r from-[hsl(42_90%_55%)] via-[hsl(38_95%_65%)] to-[hsl(42_90%_55%)] bg-[length:200%_100%] animate-shimmer shadow-gold hover:shadow-[0_0_40px_-5px_hsl(42_90%_60%/0.7)] transition-shadow disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <div className="relative flex items-center justify-center gap-2 w-full h-11 rounded-[7px] bg-gradient-to-br from-[hsl(42_85%_50%)] to-[hsl(38_90%_45%)] text-accent-foreground font-bold text-sm group-hover:from-[hsl(42_90%_55%)] group-hover:to-[hsl(38_95%_50%)] transition-all">
                  {advancing ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Simulating…</>
                  ) : adminView ? (
                    <><Shield className="w-4 h-4" /> Locked (admin view)</>
                  ) : (
                    <>
                      <FastForward className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      Advance {realAdmin && skipWeeks > 1 ? `${skipWeeks} turns` : `1 ${turnNoun(campaign) === "month" ? "Month" : "Week"}`}
                    </>
                  )}
                </div>
              </button>
              {realAdmin && (
                <div className="mt-2 flex items-center gap-2 p-2 rounded border border-dashed border-[hsl(180_100%_50%)]/50 bg-[hsl(180_100%_50%)]/5">
                  <Shield className="w-3 h-3 text-[hsl(180_100%_50%)]" />
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Admin · skip</span>
                  <input
                    type="number" min={1} max={52} value={skipWeeks}
                    onChange={e => setSkipWeeks(parseInt(e.target.value) || 1)}
                    className="w-14 h-7 px-2 text-xs rounded border bg-background"
                  />
                  <span className="text-[10px] text-muted-foreground">weeks at once</span>
                </div>
              )}
              {(isUltimate || isPremium) && !realAdmin && (
                <p className="text-[10px] mt-2 text-center uppercase tracking-wider" style={{ color: isUltimate ? "hsl(280 90% 70%)" : "hsl(var(--accent))" }}>
                  {isUltimate ? "✦ Ultimate — 25 advances / 24h" : "★ Premium — 15 advances / 24h"}
                </p>
              )}
            </Card>


            <Card className="paper p-5">
              <button onClick={() => setOpenDialog("history")} className="text-sm font-semibold flex items-center gap-2 hover:text-accent">
                <Building2 className="w-4 h-4" /> {L.code === "UK" ? "No. 10 Archive" : "Presidential Archive"}
              </button>
              <p className="text-xs text-muted-foreground mt-2">Past weeks, scores, and outcomes.</p>
            </Card>
          </aside>
        </div>
      </div>

      {decisionKind && (
        <DecisionPanel campaign={campaign} kind={decisionKind} onClose={() => setDecisionKind(null)} onSaved={() => { setDecisionKind(null); load(); }} />
      )}
      {statementChooser && (
        <StatementChoiceDialog
          country={campaign.country}
          onClose={() => setStatementChooser(false)}
          onPick={(k: string) => {
            setStatementChooser(false);
            if (k === "press_conference") setPressConference(true);
            else setDecisionKind("statement");
          }}
        />
      )}
      {policyChooser && (
        <PolicyChoiceDialog
          country={campaign.country}
          onClose={() => setPolicyChooser(false)}
          onPick={(k: string) => {
            setPolicyChooser(false);
            if (k === "sign_laws") setSignLawOpen(true);
            else setDecisionKind("policy");
          }}
        />
      )}
      {signLawOpen && (
        <SignLawDialog campaign={campaign} onClose={() => setSignLawOpen(false)} onChange={load} />
      )}
      {pressConference && (
        <PressConferenceDialog campaign={campaign} onClose={() => setPressConference(false)} onSaved={load} />
      )}
      {showResult && latestResult && (
        <WeekResultDialog
          result={latestResult}
          week={campaign.current_week - 1}
          election={latestElection}
          rankings={campaign.global_rankings}
          country={campaign.country}
          onClose={() => setShowResult(false)}
        />
      )}
      {openDialog === "twitter" && <TwitterDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} />}
      {openDialog === "address" && <AddressDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} />}
      {openDialog === "orgs" && <OrganizationsDialog campaign={campaign} onClose={() => setOpenDialog(null)} onOpenUN={() => setOpenDialog("un")} />}
      {openDialog === "cabinet" && <CabinetDialog campaign={campaign} onClose={() => { setOpenDialog(null); setAutoOpenSender(null); }} autoOpenSender={autoOpenSender} onOpenGroupChats={() => setGroupChatsOpen(true)} />}
      {groupChatsOpen && <GroupChatsDialog campaign={campaign} onClose={() => setGroupChatsOpen(false)} />}
      {af1Meeting && <Af1MeetingDialog campaign={campaign} actorId={af1Meeting.actor_id} mode={af1Meeting.mode} onClose={() => setAf1Meeting(null)} />}
      {openDialog === "stats" && <StatsDialog campaign={campaign} onClose={() => setOpenDialog(null)} />}
      {openDialog === "foreign" && <ForeignDialog campaign={campaign} onClose={() => { setOpenDialog(null); setAutoOpenSender(null); }} autoOpenSender={autoOpenSender} />}
      {openDialog === "history" && <HistoryDialog campaign={campaign} onClose={() => setOpenDialog(null)} />}
      {openDialog === "situation" && <SituationRoomDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} />}
      {openDialog === "congress" && <CongressDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} />}
      {openDialog === "campaign" && <CampaignDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} />}
      {openDialog === "un" && <UNDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} />}
      {openDialog === "lobbies" && <LobbiesDialog campaign={campaign} onClose={() => setOpenDialog(null)} />}
      {openDialog === "pmqs" && <PMQsDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} />}
      {openDialog === "inbox" && <InboxDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} onOpenSender={(m: any) => { setAutoOpenSender(m); setOpenDialog(m.sender_kind === "cabinet" ? "cabinet" : "foreign"); }} />}
      {respondEvent && <EventResponseDialog campaign={campaign} event={respondEvent} onClose={() => { setRespondEvent(null); load(); }} />}

      {gameOver && !showResult && <GameOverDialog campaign={campaign} status={campaign.game_status} election={latestElection} />}
      {gameOver && !showResult && !legacyOpen && (
        <button
          onClick={() => setLegacyOpen(true)}
          className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-full shadow-gold font-bold text-sm text-[hsl(220_60%_18%)] bg-gradient-to-r from-[hsl(42_90%_55%)] to-[hsl(38_95%_65%)]"
        >
          📖 Open Presidential Library
        </button>
      )}
      {legacyOpen && <LegacyDialog campaign={campaign} onClose={() => setLegacyOpen(false)} />}
      {assassination && <AssassinationDialog campaign={campaign} roll={assassination} onClose={() => setAssassination(null)} onChange={load} />}
      {scandal && <ScandalDialog campaign={campaign} trigger={scandal} onClose={() => setScandal(null)} onChange={load} />}
      {premiumLock && <PremiumLockDialog feature={premiumLock.feature} tier={premiumLock.tier} onClose={() => setPremiumLock(null)} />}
      {electionGame && <ElectionMinigame campaign={campaign} onClose={() => setElectionGame(false)} onChange={load} />}
      {cheatOpen && <CheatConsole campaign={campaign} isAdmin={!!mods.admin_mode} onClose={() => setCheatOpen(false)} onChange={load} />}
      {courtOpen && <CourtDialog campaign={campaign} onClose={() => { setCourtOpen(false); load?.(); }} />}
      {briefingOpen && <BriefingDialog campaign={campaign} queuedDecisions={decisions.length} unreadInbox={unreadInbox} electionOpen={electionEligible} onClose={() => setBriefingOpen(false)} onOpen={t => {
        setBriefingOpen(false);
        if (adminView) return;
        const map: Record<string, () => void> = { inbox: () => setOpenDialog("inbox"), situation: () => setOpenDialog("situation"), congress: () => setOpenDialog("congress"), sign: () => setSignLawOpen(true), court: () => setCourtOpen(true), intel: () => setIntelOpen(true), disasters: () => setDisasterOpen(true), stats: () => setOpenDialog("stats"), election: () => setElectionGame(true) };
        map[t]?.();
      }} />}
      {disasterOpen && <DisasterDialog campaign={campaign} onClose={() => setDisasterOpen(false)} onChange={load} />}
      {intelOpen && <IntelDialog campaign={campaign} onClose={() => { setIntelOpen(false); load?.(); }} />}
      {spaceOpen && <SpaceAgencyDialog campaign={campaign} onClose={() => setSpaceOpen(false)} />}

      <AlertDialog open={rateLimited} onOpenChange={setRateLimited}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Weekly limit reached</AlertDialogTitle>
            <AlertDialogDescription>
              You've used all {isUltimate ? 25 : isPremium ? 15 : 5} week advances in the last 24 hours.{isUltimate ? "" : isPremium ? " Ultimate raises this to 25 / day." : " Premium raises this to 15 / day, Ultimate to 25."} The limit resets on a rolling 24-hour window, or an admin can grant you bonus weeks.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setRateLimited(false)}>Got it</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}

function ActionTile({ icon: Icon, label, desc, onClick, highlight = true, premium }: any) {
  const { settings } = useHighlightSettings();
  const { isPremium } = useIsPremium();
  const { isUltimate } = useIsUltimate();
  const tierUnlocked = isPremium || isUltimate;
  const color = isUltimate ? settings.color : isPremium ? "45 95% 55%" : null;
  const on = highlight && settings.enabled && tierUnlocked && !!color;
  const style = on ? { boxShadow: `0 0 0 1.5px hsl(${color} / 0.55), 0 4px 14px -6px hsl(${color} / 0.45)`, borderColor: `hsl(${color})` } : undefined;
  return (
    <button onClick={onClick} style={style}
      className={`relative text-left paper p-4 rounded-md hover:shadow-presidential transition-all hover:-translate-y-0.5 group ${on ? "border" : ""}`}>
      {premium && (
        <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-gradient-to-r from-[hsl(220_85%_30%)] via-white to-[hsl(0_75%_45%)] text-[hsl(220_85%_15%)] shadow border border-white/40">
          🔒 Premium
        </span>
      )}
      <Icon className="w-5 h-5 mb-2" style={on ? { color: `hsl(${color})` } : undefined} />
      <div className="font-semibold text-sm">{label}</div>
      <div className="text-xs text-muted-foreground mt-1">{desc}</div>
    </button>
  );
}
