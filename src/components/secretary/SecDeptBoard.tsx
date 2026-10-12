import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Loader2, Briefcase, AlertTriangle, ShieldAlert, Crown, ArrowRight, Users, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { DeptConfig } from "@/lib/departments";
import { CABINET_WORK, type CabinetWork } from "@/lib/cabinet-work";
import { CabinetWorkDialog } from "./CabinetWorkDialog";

const RISK_COLOR: Record<string, string> = {
  low: "bg-success/20 text-success-foreground border-success/40",
  moderate: "bg-accent/20 text-accent-foreground border-accent/40",
  high: "bg-destructive/15 text-destructive border-destructive/40",
  extreme: "bg-destructive/30 text-destructive border-destructive",
};

export const SecDeptBoard = ({ campaign, dept, onChange }: { campaign: any; dept: DeptConfig; onChange?: () => void }) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [work, setWork] = useState<CabinetWork | null>(null);
  const workOrders = CABINET_WORK[dept.key];
  const [records, setRecords] = useState<any[]>([]);
  const refresh = () => supabase.from("dept_actions").select("id,title,outcome,action_type,payload,week").eq("campaign_id", campaign.id).order("created_at", { ascending: false }).limit(12).then(({ data }) => setRecords(data || []));
  useEffect(() => { refresh(); }, [campaign.id, campaign.current_week]);

  return (
    <>
      <div className="mb-3 flex justify-end">
        <Button
          size="sm"
          onClick={() => setMeetingOpen(true)}
          className="bg-gradient-gold text-accent-foreground"
        >
          <Users className="w-4 h-4 mr-2" /> Cabinet Meeting
        </Button>
      </div>
      {workOrders ? (
        <div className="grid sm:grid-cols-2 gap-3">
          {workOrders.map((w) => (
            <Button variant="outline" key={w.id} onClick={() => setWork(w)}
              className="h-auto min-h-28 text-left p-4 flex flex-col items-start justify-start whitespace-normal border-l-4 border-accent">
              <Briefcase className={`w-5 h-5 mb-2 ${dept.theme.accentText}`} />
              <span className="font-semibold">{w.name}</span>
              <span className="text-xs text-muted-foreground mt-1">{w.authority}</span>
              <span className="text-xs text-accent mt-2">{records.some(r => r.week === campaign.current_week && r.action_type === `cabinet_work:${w.id}`) ? "View filed memorandum" : "Open briefing"}</span>
            </Button>
          ))}
        </div>
      ) : (
      <div className="grid sm:grid-cols-2 gap-3">
        {dept.actionMenus.map((m) => (
          <button
            key={m}
            onClick={() => setOpenMenu(m)}
            className="text-left paper p-4 rounded-md hover:shadow-presidential transition-all hover:-translate-y-0.5"
          >
            <Briefcase className={`w-5 h-5 mb-2 ${dept.theme.accentText}`} />
            <div className="font-semibold text-sm">{m}</div>
            <div className="text-xs text-muted-foreground mt-1">Brief options from your senior staff.</div>
          </button>
        ))}
      </div>
      )}
      {records.length > 0 && <section className="border-t pt-4 space-y-3">
        <h3 className="font-semibold text-sm">Departmental record</h3>
        {records.map(r => <div key={r.id} className="border-l-2 border-accent pl-3 text-sm space-y-1"><div className="flex flex-wrap justify-between gap-2"><span className="font-semibold">{r.title}</span><Badge variant="outline">Week {r.week} · {r.payload?.status || "Filed"}</Badge></div><p className="text-muted-foreground">{r.action_type?.startsWith("minigame:") ? "Legacy exercise record — no longer used for cabinet decisions." : r.outcome}</p>{r.payload?.presidential_response && <p className="text-sm italic">President: {r.payload.presidential_response}</p>}</div>)}
      </section>}
      {work && <CabinetWorkDialog campaign={campaign} dept={dept} work={work} onChange={() => { refresh(); onChange?.(); }} onClose={() => { setWork(null); refresh(); onChange?.(); }} />}
      {openMenu && (
        <ActionMenuDialog
          campaign={campaign}
          dept={dept}
          menu={openMenu}
          onClose={() => { setOpenMenu(null); onChange?.(); }}
        />
      )}
      {meetingOpen && (
        <CabinetMeetingDialog
          campaign={campaign}
          dept={dept}
          onClose={() => { setMeetingOpen(false); onChange?.(); }}
        />
      )}
    </>
  );
};

function CabinetMeetingDialog({ campaign, dept, onClose }: any) {
  const [staff, setStaff] = useState<any[]>([]);
  const [subject, setSubject] = useState(`Departmental briefing from ${dept.short}`);
  const [agenda, setAgenda] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("cabinet_members")
      .select("id, name, role, department")
      .eq("campaign_id", campaign.id)
      .or(`department.eq.${dept.key},role.eq.${dept.role}`)
      .then(({ data }) => setStaff(data || []));
  }, [campaign.id, dept.key, dept.role]);

  const send = async () => {
    if (!agenda.trim()) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("inbox_messages").insert({
        campaign_id: campaign.id,
        week: campaign.current_week,
        sender_kind: "cabinet",
        sender_id: campaign.id,
        sender_name: campaign.player_name || dept.short,
        sender_role: dept.role,
        urgency: "normal",
        subject: subject.trim() || `Memo from ${dept.short}`,
        body: `[Cabinet meeting memo — ${dept.buildingName}]\n\nAttendees: ${staff.map((s: any) => `${s.name} (${s.role})`).join(", ") || "Senior dept staff"}\n\n${agenda}`,
      });
      if (error) throw error;
      toast.success("Memo sent to POTUS inbox.");
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            <Users className={`w-5 h-5 ${dept.theme.accentText}`} /> Cabinet Meeting
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Convene your senior staff at {dept.buildingName}. The resulting memo lands in the President's inbox.
          </p>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Attendees</div>
            <div className="flex flex-wrap gap-1">
              {staff.length === 0
                ? <span className="text-xs italic text-muted-foreground">No staff yet — they'll be seeded soon.</span>
                : staff.map((s: any) => (
                    <Badge key={s.id} variant="outline" className="text-[10px]">
                      {s.name} · {s.role}
                    </Badge>
                  ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Subject</div>
            <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Memo subject" />
          </div>

          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Agenda &amp; recommendations to POTUS</div>
            <Textarea
              rows={7}
              value={agenda}
              onChange={e => setAgenda(e.target.value)}
              placeholder="Items discussed, decisions reached, and what you are asking the President to authorize or note…"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={send} disabled={busy || !agenda.trim()} className="bg-gradient-gold text-accent-foreground">
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
            Send to POTUS
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}



function ActionMenuDialog({ campaign, dept, menu, onClose }: any) {
  const [loading, setLoading] = useState(true);
  const [options, setOptions] = useState<any[]>([]);
  const [executing, setExecuting] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);

  const fetchOptions = async () => {
    setLoading(true); setOptions([]); setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "dept_action_options", campaign_id: campaign.id, menu },
      });
      if (error || data?.error) throw new Error(error?.message || data.error);
      setOptions(data.options || []);
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOptions(); /* eslint-disable-next-line */ }, [menu]);

  const execute = async (i: number) => {
    setExecuting(i);
    try {
      const { data, error } = await supabase.functions.invoke("potus-ai", {
        body: { action: "dept_action_execute", campaign_id: campaign.id, menu, option: options[i] },
      });
      if (error || data?.error) throw new Error(error?.message || data.error);
      setResult({ ...data, chosen: options[i] });
      toast.success("Action executed.");
    } catch (e: any) { toast.error(e.message); }
    finally { setExecuting(null); }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            <span className={dept.theme.accentText}>{dept.theme.sealEmoji}</span>
            {menu}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">Senior staff at {dept.buildingName} have prepared options for your decision.</p>
        </DialogHeader>

        {loading && (
          <div className="py-12 flex flex-col items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="w-5 h-5 animate-spin" /> Staff drafting options…
          </div>
        )}

        {!loading && !result && options.length > 0 && (
          <div className="space-y-3">
            {options.map((o, i) => (
              <Card key={i} className="paper p-4 border-l-4" style={{ borderColor: o.requires_potus ? "hsl(var(--accent))" : "hsl(var(--border))" }}>
                <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
                  <div className="font-bold serif">{o.title}</div>
                  <div className="flex items-center gap-1 flex-wrap shrink-0">
                    <Badge variant="outline" className="text-[10px] capitalize">{o.tone}</Badge>
                    <Badge className={`text-[10px] capitalize border ${RISK_COLOR[o.risk] || ""}`}>{o.risk}</Badge>
                    {o.requires_potus && (
                      <Badge className="text-[10px] bg-accent/30 text-accent-foreground border-accent/40 flex items-center gap-1">
                        <Crown className="w-3 h-3" /> POTUS approval
                      </Badge>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground italic mb-2">Briefed by {o.briefer_role}</p>
                <p className="text-sm leading-relaxed mb-3">{o.summary}</p>
                <Button
                  size="sm" disabled={executing !== null}
                  onClick={() => execute(i)}
                  className="bg-gradient-gold text-accent-foreground"
                >
                  {executing === i ? <><Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> Executing…</> : <>Execute <ArrowRight className="w-3.5 h-3.5 ml-1" /></>}
                </Button>
              </Card>
            ))}
            <p className="text-[11px] text-muted-foreground text-center pt-2">Don't like these? <button className="underline" onClick={fetchOptions}>Ask staff for fresh options</button></p>
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <Card className="paper p-4 border-l-4 border-accent">
              <div className="text-[10px] uppercase tracking-wider text-accent font-semibold">Action executed</div>
              <div className="font-bold serif text-lg mt-0.5">{result.chosen.title}</div>
              <p className="text-sm mt-2"><span className="font-semibold">Outcome:</span> {result.outcome}</p>
              <p className="text-xs text-muted-foreground mt-2 italic">{result.details}</p>
            </Card>
            <Card className="paper p-4">
              <div className="flex items-center gap-2 text-sm font-semibold mb-2">
                <ShieldAlert className="w-4 h-4 text-accent" /> Immediate stat impact
              </div>
              {Object.keys(result.stat_impact || {}).length === 0 ? (
                <p className="text-xs text-muted-foreground">No immediate measurable shifts.</p>
              ) : (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  {Object.entries(result.stat_impact).map(([k, v]: any) => (
                    <div key={k} className="flex justify-between border-b border-border/40 py-1">
                      <dt className="text-muted-foreground capitalize truncate">{k.replace(/_/g, " ")}</dt>
                      <dd className={`font-bold ${v > 0 ? "text-success" : v < 0 ? "text-destructive" : ""}`}>{v > 0 ? "+" : ""}{Number(v).toFixed(2)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="flex justify-between text-xs mt-3 pt-2 border-t">
                <span className="text-muted-foreground flex items-center gap-1"><Crown className="w-3 h-3" /> Presidential reaction</span>
                <span className={`font-bold ${result.presidential_delta > 0 ? "text-success" : result.presidential_delta < 0 ? "text-destructive" : ""}`}>
                  {result.presidential_delta > 0 ? "+" : ""}{result.presidential_delta}
                </span>
              </div>
              {result.sacked && (
                <div className="mt-3 p-2 rounded bg-destructive/10 border border-destructive/40 text-destructive text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" /> The President has fired you over this.
                </div>
              )}
            </Card>
            <div className="flex justify-end">
              <Button onClick={onClose} className="bg-gradient-gold text-accent-foreground">Close</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
