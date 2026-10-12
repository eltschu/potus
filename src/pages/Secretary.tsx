import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Loader as Loader2, FastForward, Calendar, Crown, Mail, Twitter, Users, Building2, MessageSquareWarning, ChartBar as BarChart3, Briefcase, Globe } from "lucide-react";
import { toast } from "sonner";
import { getDept } from "@/lib/departments";
import { TwitterDialog } from "@/components/oval/TwitterDialog";
import { CabinetDialog } from "@/components/oval/CabinetDialog";
import { ForeignDialog } from "@/components/oval/ForeignDialog";
import { InboxDialog } from "@/components/oval/InboxDialog";
import { HistoryDialog } from "@/components/oval/HistoryDialog";
import { CareerArticleDialog } from "@/components/oval/CareerArticleDialog";
import { SecPotusChat } from "@/components/secretary/SecPotusChat";
import { SecAgendaCard } from "@/components/secretary/SecAgendaCard";
import { SecDeptStats } from "@/components/secretary/SecDeptStats";
import { SecWeekResultDialog } from "@/components/secretary/SecWeekResultDialog";
import { SecDeptBoard } from "@/components/secretary/SecDeptBoard";
import { turnLabel, turnNoun } from "@/lib/turns";
import { StatsRibbon } from "@/components/oval/StatsRibbon";
import { SituationRoomDialog } from "@/components/oval/SituationRoomDialog";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function Secretary({ campaign: campaignProp }: { campaign?: any }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState<any>(campaignProp ?? null);
  const [advancing, setAdvancing] = useState(false);
  const [latestResult, setLatestResult] = useState<any>(null);
  const [showResult, setShowResult] = useState(false);
  const [openDialog, setOpenDialog] = useState<null | "twitter" | "cabinet" | "foreign" | "inbox" | "history" | "potus" | "stats" | "sitroom" | "biography">(null);
  const [unreadInbox, setUnreadInbox] = useState(0);
  const [rateLimited, setRateLimited] = useState(false);
  const [secXUser, setSecXUser] = useState<any | null>(null);
  const [secMember, setSecMember] = useState<any | null>(null);
  const [preparing, setPreparing] = useState(false);

  const load = async () => {
    if (!id) return;
    const [{ data: c }, { count: ic }] = await Promise.all([
      supabase.from("campaigns").select("*").eq("id", id).single(),
      supabase.from("inbox_messages").select("id", { count: "exact", head: true }).eq("campaign_id", id).eq("read", false),
    ]);
    setCampaign(c);
    setUnreadInbox(ic || 0);
    if (c?.secretary_role) {
      const { data: cm } = await supabase
        .from("cabinet_members")
        .select("*")
        .eq("campaign_id", c.id)
        .eq("role", getDept(c.secretary_role)?.role || c.secretary_role)
        .maybeSingle();
      setSecMember(cm);
      if (cm) {
        const { data: xu } = await supabase
          .from("x_users")
          .select("*")
          .eq("campaign_id", c.id)
          .eq("cabinet_member_id", cm.id)
          .maybeSingle();
        setSecXUser(xu || null);
      }
    }
  };
  useEffect(() => { load(); }, [id]);

  if (!campaign) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Entering the building…</div>;

  const dept = getDept(campaign.secretary_role);
  if (!dept) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Unknown department.</div>;

  const advanceWeek = async () => {
    setAdvancing(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "advance_week", campaign_id: id },
      });
      if (error) throw error;
      if (data?.rate_limited) { setRateLimited(true); return; }
      if (data?.error) throw new Error(data.error);
      if (!data?.result) throw new Error("No weekly report returned. Reopen your career to check whether the week advanced.");
      setLatestResult(data.result);
      setShowResult(true);
      await load();
    } catch (e: any) {
      toast.error(e.message ?? "Failed to advance week");
    } finally {
      setAdvancing(false);
    }
  };

  const presApproval = Math.round(campaign.presidential_approval ?? 60);
  const publicApproval = Math.round(campaign.approval ?? 50);
  const sacked = campaign.game_status === "sacked";
  const incomplete = !campaign.president_name || campaign.president_name === "TBD";
  const prepare = async () => {
    setPreparing(true);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", { body: { action: incomplete ? "seed_secretary_mode" : "prepare_cabinet_agenda", campaign_id: campaign.id, department: campaign.secretary_role, player_name: campaign.player_name } });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      await load(); toast.success("Administration briefing ready.");
    } catch (e: any) { toast.error(e.message || "Setup could not finish. Please retry."); }
    finally { setPreparing(false); }
  };

  return (
    <main className="min-h-screen pb-24">
      <header className={`${dept.theme.headerClass} sm:sticky top-0 z-30 text-primary-foreground`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto sm:flex-1">
            <button onClick={() => navigate("/campaigns")} className="text-primary-foreground/70 hover:text-primary-foreground shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="text-3xl shrink-0">{dept.theme.sealEmoji}</div>
            <div className="min-w-0">
              <h1 className="serif text-lg sm:text-xl font-bold break-words">{dept.short} {campaign.player_name}</h1>
              <p className="text-xs opacity-70">{dept.buildingName} · serving Pres. {campaign.president_name} · {turnLabel(campaign)}</p>
            </div>
          </div>
          <div className="flex gap-4 shrink-0 text-right ml-auto">
            <div>
              <div className={`text-2xl serif font-bold ${presApproval < 30 ? "text-destructive" : "text-accent"}`}>{presApproval}%</div>
              <div className="text-[10px] uppercase tracking-wider opacity-70">POTUS approval of you</div>
            </div>
            <div>
              <div className="text-2xl serif font-bold opacity-90">{publicApproval}%</div>
              <div className="text-[10px] uppercase tracking-wider opacity-70">Public approval</div>
            </div>
          </div>
        </div>
        <StatsRibbon campaign={campaign} />
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {sacked && (
          <Card className="paper p-5 border-l-4 border-destructive bg-destructive/5">
            <h3 className="serif text-xl font-bold text-destructive">You've been sacked.</h3>
            <p className="text-sm text-muted-foreground mt-1">{campaign.weekly_agenda?.firing_reason || "The president has lost confidence in your performance."}</p>
            <Button variant="outline" className="mt-3" onClick={() => setOpenDialog("biography")}>Read career biography</Button>
          </Card>
        )}

        {presApproval < 35 && !sacked && (
          <Card className="paper p-3 rounded border-l-4 border-destructive flex items-center gap-3">
            <MessageSquareWarning className="w-5 h-5 text-destructive" />
            <div className="flex-1">
              <div className="font-semibold text-sm text-destructive">The president is losing confidence in you.</div>
              <div className="text-xs text-muted-foreground">Hit your agenda this week or risk being asked to resign.</div>
            </div>
          </Card>
        )}

        {unreadInbox > 0 && (
          <button
            onClick={() => setOpenDialog("inbox")}
            className="w-full paper p-3 rounded border-l-4 border-accent flex items-center gap-3 hover:shadow-presidential transition-all text-left"
          >
            <Mail className="w-5 h-5 text-accent" />
            <div className="flex-1">
              <div className="font-semibold text-sm">{unreadInbox} unread message{unreadInbox === 1 ? "" : "s"}</div>
              <div className="text-xs text-muted-foreground">Messages from the West Wing, your department, and outside parties.</div>
            </div>
            <span className="text-xs text-accent font-bold">OPEN →</span>
          </button>
        )}

        {(incomplete || !campaign.weekly_agenda?.directive) && !sacked && <div className="border-l-4 border-accent pl-4 space-y-2"><p className="text-sm">{incomplete ? "Your administration setup is incomplete." : "Your first presidential directive is not on file."}</p><Button onClick={prepare} disabled={preparing}>{preparing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{incomplete ? "Complete administration setup" : "Request presidential briefing"}</Button></div>}
        <SecAgendaCard campaign={campaign} />

        <div className="grid lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 space-y-4">
            <div>
              <h2 className="serif text-2xl font-bold mb-1">{dept.buildingName}</h2>
              <p className="text-sm text-muted-foreground">{dept.setting}. Run your department for week {campaign.current_week}, then advance.</p>
            </div>

            {/* PINNED POTUS card — always front and center */}
            <button
              onClick={() => setOpenDialog("potus")}
              className="w-full text-left paper p-4 rounded-md seal-border hover:shadow-presidential transition-all relative"
            >
              <div className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider bg-accent text-accent-foreground px-2 py-0.5 rounded">PINNED</div>
              <div className="flex items-start gap-3">
                <Crown className="w-6 h-6 text-accent mt-1 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold serif">President {campaign.president_name}</div>
                  <div className="text-xs text-muted-foreground">{campaign.potus_persona?.short_bio || "The President of the United States — your boss."}</div>
                  <div className="text-xs mt-2 text-accent font-semibold">→ Open direct line to the Oval</div>
                </div>
              </div>
            </button>

            <SecDeptBoard campaign={campaign} dept={dept} onChange={load} />

            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              <ActionTile icon={Users} label="My Department" desc={`Staff at ${dept.buildingName}. Sack and replace.`} onClick={() => setOpenDialog("cabinet")} />
               <ActionTile icon={Twitter} label="Twitter / X" desc="Official departmental account." onClick={() => setOpenDialog("twitter")} />
              <ActionTile icon={BarChart3} label="Department Stats" desc="Your KPIs and budget." onClick={() => setOpenDialog("stats")} />
              {dept.features.foreignChats && (
                <ActionTile icon={Globe} label="Foreign Counterparts" desc="Heads of state and foreign ministers." onClick={() => setOpenDialog("foreign")} />
              )}
              {dept.features.situationRoom && (
                <ActionTile icon={MessageSquareWarning} label="Situation Room (advisory)" desc="Sit in. Suggest options to POTUS — combat needs his approval." onClick={() => setOpenDialog("sitroom")} />
              )}
            </div>
          </section>

          <aside className="space-y-4">
            <Card className="paper p-5">
              <div className="flex items-center gap-2 text-sm font-semibold mb-2">
                <Calendar className="w-4 h-4 text-accent" /> {turnLabel(campaign)}
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                The president expects results. Take action this week, then advance.
              </p>
              <Button onClick={advanceWeek} disabled={advancing || sacked || incomplete || preparing} className="w-full bg-gradient-gold text-accent-foreground shadow-gold">
                {advancing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Simulating…</> : <><FastForward className="w-4 h-4 mr-2" /> Advance 1 {turnNoun(campaign) === "month" ? "Month" : "Week"}</>}
              </Button>
            </Card>

            <SecDeptStats campaign={campaign} dept={dept} />

            <Card className="paper p-5">
              <button onClick={() => setOpenDialog("history")} className="text-sm font-semibold flex items-center gap-2 hover:text-accent">
                <Building2 className="w-4 h-4" /> Tenure Archive
              </button>
              <p className="text-xs text-muted-foreground mt-2">Past weeks, your record, and POTUS' reactions.</p>
            </Card>
          </aside>
        </div>
      </div>

      {openDialog === "twitter" && <TwitterDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} secretary={{ name: campaign.player_name, role: dept.short, abbr: dept.abbr, x_user: secXUser, member_tweets: secMember?.member_tweets || [] }} />}
      {openDialog === "cabinet" && <CabinetDialog campaign={campaign} onClose={() => setOpenDialog(null)} autoOpenSender={null} />}
      {openDialog === "foreign" && dept.features.foreignChats && <ForeignDialog campaign={campaign} onClose={() => setOpenDialog(null)} autoOpenSender={null} />}
      {openDialog === "inbox" && <InboxDialog campaign={campaign} onClose={() => setOpenDialog(null)} onChange={load} onOpenSender={() => {}} />}
      {openDialog === "history" && <HistoryDialog campaign={campaign} onClose={() => setOpenDialog(null)} />}
      {openDialog === "biography" && <CareerArticleDialog campaign={campaign} onClose={() => setOpenDialog(null)} />}
      {openDialog === "potus" && <SecPotusChat campaign={campaign} onClose={() => setOpenDialog(null)} />}
      {openDialog === "stats" && <SecDeptStats.Dialog campaign={campaign} dept={dept} onClose={() => setOpenDialog(null)} />}
      {openDialog === "sitroom" && dept.features.situationRoom && <SituationRoomDialog campaign={campaign} onClose={() => setOpenDialog(null)} secretaryAdvisory />}
      {showResult && latestResult && (
        <SecWeekResultDialog
          result={latestResult}
          week={campaign.current_week - 1}
          campaign={campaign}
          dept={dept}
          onClose={() => setShowResult(false)}
        />
      )}

      <AlertDialog open={rateLimited} onOpenChange={setRateLimited}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Weekly limit reached</AlertDialogTitle>
            <AlertDialogDescription>
              You've used all 5 week advances in the last 24 hours. The limit resets on a rolling 24-hour window, or an admin can grant you bonus weeks.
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

function ActionTile({ icon: Icon, label, desc, onClick }: any) {
  return (
    <button onClick={onClick} className="text-left paper p-4 rounded-md hover:shadow-presidential transition-all hover:-translate-y-0.5">
      <Icon className="w-5 h-5 mb-2 text-accent" />
      <div className="font-semibold text-sm">{label}</div>
      <div className="text-xs text-muted-foreground mt-1">{desc}</div>
    </button>
  );
}
