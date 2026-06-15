import { useEffect, useState } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, Megaphone, Tv, DollarSign, Users } from "lucide-react";
import { toast } from "sonner";

const US_GEO = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";

const NAME_TO_ABBR: Record<string, string> = {
  Alabama:"AL",Alaska:"AK",Arizona:"AZ",Arkansas:"AR",California:"CA",Colorado:"CO",Connecticut:"CT",Delaware:"DE",Florida:"FL",Georgia:"GA",
  Hawaii:"HI",Idaho:"ID",Illinois:"IL",Indiana:"IN",Iowa:"IA",Kansas:"KS",Kentucky:"KY",Louisiana:"LA",Maine:"ME",Maryland:"MD",
  Massachusetts:"MA",Michigan:"MI",Minnesota:"MN",Mississippi:"MS",Missouri:"MO",Montana:"MT",Nebraska:"NE",Nevada:"NV","New Hampshire":"NH","New Jersey":"NJ",
  "New Mexico":"NM","New York":"NY","North Carolina":"NC","North Dakota":"ND",Ohio:"OH",Oklahoma:"OK",Oregon:"OR",Pennsylvania:"PA","Rhode Island":"RI","South Carolina":"SC",
  "South Dakota":"SD",Tennessee:"TN",Texas:"TX",Utah:"UT",Vermont:"VT",Virginia:"VA",Washington:"WA","West Virginia":"WV",Wisconsin:"WI",Wyoming:"WY",
  "District of Columbia":"DC",
};

function fillFor(v: number | undefined): string {
  if (v === undefined || v === null || Number.isNaN(v)) return "hsl(220 8% 32%)";
  if (v >= 65) return "hsl(220 75% 38%)";
  if (v >= 55) return "hsl(218 70% 52%)";
  if (v >= 50) return "hsl(213 70% 68%)";
  if (v >= 45) return "hsl(0 60% 70%)";
  if (v >= 35) return "hsl(0 70% 52%)";
  return "hsl(0 78% 38%)";
}


export const CampaignDialog = ({ campaign, onClose, onChange }: any) => {
  const [staff, setStaff] = useState<any[]>([]);
  const [actions, setActions] = useState<any[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [busy, setBusy] = useState(false);

  const [actionType, setActionType] = useState<"rally" | "ad" | "fundraiser" | "debate_prep">("rally");
  const [state, setState] = useState("PA");
  const [message, setMessage] = useState("");

  const load = async () => {
    const [{ data: s }, { data: a }] = await Promise.all([
      supabase.from("campaign_staff").select("*").eq("campaign_id", campaign.id).order("role"),
      supabase.from("campaign_actions").select("*").eq("campaign_id", campaign.id).order("created_at", { ascending: false }).limit(20),
    ]);
    setStaff(s || []);
    setActions(a || []);
  };
  useEffect(() => { load(); }, [campaign.id]);
  useEffect(() => {
    if (staff.length === 0 && !seeding) {
      setSeeding(true);
      supabase.functions.invoke("potus-ai", { body: { action: "seed_campaign_staff", campaign_id: campaign.id } })
        .then(() => { load(); setSeeding(false); onChange?.(); });
    }
  }, [staff.length]);

  const appoint = async (id: string) => {
    setBusy(true);
    const { error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "appoint_campaign_staff", campaign_id: campaign.id, staff_id: id },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Appointed.");
    load(); onChange?.();
  };

  const launch = async () => {
    if (!state) return toast.error("Pick a state on the map first.");
    if (actionType !== "fundraiser" && !message.trim()) return toast.error("Add a message.");
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("potus-ai", {
      body: { action: "campaign_action", campaign_id: campaign.id, action_type: actionType, state, message },
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    if (actionType === "fundraiser" && data?.raised) {
      toast.success(`Fundraiser in ${state}: +$${data.raised}M from donors.`);
    } else {
      toast.success(`${actionType} queued for ${state}.`);
    }
    setMessage(""); load(); onChange?.();
  };

  const approvalIn = (ab: string) => Number((campaign.state_approval || {})[ab]);
  const fundraiserPreview = (ab: string) => {
    const a = approvalIn(ab);
    if (!Number.isFinite(a)) return 8;
    return Math.max(2, Math.min(30, Math.round(2 + (a - 30) * 0.4)));
  };

  const byRole: Record<string, any[]> = {};
  for (const s of staff) (byRole[s.role] ||= []).push(s);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-4 border-b presidential-bg">
          <DialogTitle className="serif text-2xl text-primary-foreground flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-accent" /> Re-Election Campaign
          </DialogTitle>
          <div className="text-primary-foreground/70 text-xs flex items-center gap-3 mt-1">
            <DollarSign className="w-3 h-3" /> ${campaign.campaign_funds || 0}M war chest
          </div>
        </DialogHeader>

        <Tabs defaultValue="staff" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="mx-4 mt-3 grid grid-cols-3 w-auto">
            <TabsTrigger value="staff"><Users className="w-3 h-3 mr-1" />Staff</TabsTrigger>
            <TabsTrigger value="ground"><Megaphone className="w-3 h-3 mr-1" />Ground Game</TabsTrigger>
            <TabsTrigger value="log">Log</TabsTrigger>
          </TabsList>

          <TabsContent value="staff" className="flex-1 overflow-y-auto p-4 space-y-4">
            {seeding && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Recruiting candidates…</div>}
            {Object.entries(byRole).map(([role, candidates]) => (
              <div key={role}>
                <div className="text-xs uppercase tracking-wider text-accent font-semibold mb-1.5">{role}</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {candidates.map(c => (
                    <Card key={c.id} className={`paper p-3 ${c.appointed ? "seal-border" : ""}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold serif">{c.name}</div>
                          <p className="text-xs text-muted-foreground line-clamp-2">{c.persona}</p>
                        </div>
                        <Badge variant="outline" className="text-[10px] shrink-0">Eff {c.effectiveness}</Badge>
                      </div>
                      <p className="text-xs mt-2 leading-relaxed">{c.backstory}</p>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/40">
                        <span className="text-[10px] text-muted-foreground">${c.cost}M / week</span>
                        {c.appointed
                          ? <Badge className="bg-success text-success-foreground text-[10px]">Hired</Badge>
                          : <Button size="sm" onClick={() => appoint(c.id)} disabled={busy}>Hire</Button>}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="ground" className="flex-1 overflow-y-auto p-4 space-y-3">
            <Card className="paper p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-wider text-accent font-semibold">Campaign Map · Click a state</div>
                <button onClick={() => { setActionType("fundraiser"); launch(); }} disabled={busy}
                  className="text-[11px] px-2 py-1 rounded bg-success/20 border border-success/40 text-success font-bold hover:bg-success/30">
                  <DollarSign className="w-3 h-3 inline mr-1" />National Fundraiser
                </button>
              </div>
              <div className="rounded bg-black/40 border border-border/40 p-1">
                <ComposableMap projection="geoAlbersUsa" width={800} height={460} style={{ width: "100%", height: "auto" }}>
                  <Geographies geography={US_GEO}>
                    {({ geographies }) =>
                      geographies.map((geo) => {
                        const name = geo.properties.name as string;
                        const ab = NAME_TO_ABBR[name];
                        const val = ab ? Number((campaign.state_approval || {})[ab]) : undefined;
                        const fill = fillFor(Number.isFinite(val) ? val : undefined);
                        const sel = ab && state === ab;
                        return (
                          <Geography
                            key={geo.rsmKey}
                            geography={geo}
                            fill={fill}
                            stroke={sel ? "hsl(42 90% 60%)" : "hsl(220 35% 10%)"}
                            strokeWidth={sel ? 2 : 0.7}
                            onClick={() => ab && setState(ab)}
                            style={{
                              default: { outline: "none", cursor: "pointer" },
                              hover: { outline: "none", filter: "brightness(1.2)" },
                              pressed: { outline: "none" },
                            }}
                          >
                            <title>{ab ? `${name} (${ab}) · approval ${Number.isFinite(val) ? val : "—"}` : name}</title>
                          </Geography>
                        );
                      })
                    }
                  </Geographies>
                </ComposableMap>
                <div className="flex items-center justify-center gap-2 mt-1 text-[10px] text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(220 75% 38%)" }} />strong</span>
                  <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(213 70% 68%)" }} />lean</span>
                  <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(0 60% 70%)" }} />slipping</span>
                  <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: "hsl(0 78% 38%)" }} />hostile</span>
                </div>
              </div>

              <div className="rounded border border-border/40 p-3 space-y-2 bg-background/40">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold">Selected state: <span className="text-accent">{state}</span></div>
                  <Badge variant="outline" className="text-[10px]">Approval {Number.isFinite(Number((campaign.state_approval||{})[state])) ? Math.round(Number((campaign.state_approval||{})[state])) : "—"}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { k: "rally", l: "Rally", sub: "$8M", icon: Megaphone },
                    { k: "ad", l: "TV Ads", sub: "$5M", icon: Tv },
                    { k: "debate_prep", l: "Debate Prep", sub: "$2M", icon: Users },
                  ].map(o => (
                    <button key={o.k} onClick={() => setActionType(o.k as any)}
                      className={`paper p-2 rounded text-xs flex flex-col items-center gap-1 ${actionType === o.k ? "seal-border" : ""}`}>
                      <o.icon className="w-4 h-4 text-accent" />
                      <span className="font-bold">{o.l}</span>
                      <span className="text-[10px] text-muted-foreground">{o.sub}</span>
                    </button>
                  ))}
                </div>
                <Textarea rows={2} placeholder="Message / theme of the event…" value={message} onChange={e => setMessage(e.target.value)} />
                <Button onClick={launch} disabled={busy} className="w-full bg-gradient-gold text-accent-foreground">
                  {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null} Schedule {actionType} in {state}
                </Button>
              </div>
            </Card>
          </TabsContent>


          <TabsContent value="log" className="flex-1 overflow-y-auto p-4 space-y-2">
            {actions.length === 0 ? <p className="text-sm text-muted-foreground italic">No actions yet.</p>
              : actions.map(a => (
                <Card key={a.id} className="paper p-3">
                  <div className="flex items-center justify-between mb-1 gap-2">
                    <span className="font-semibold text-sm">{a.action_type}{a.state ? ` · ${a.state}` : ""}</span>
                    <span className="text-[10px] text-muted-foreground">W{a.week}</span>
                  </div>
                  {a.message && <p className="text-xs text-muted-foreground italic">"{a.message}"</p>}
                  {a.outcome && <p className="text-xs mt-1 border-l-2 border-accent pl-2">{a.outcome}</p>}
                </Card>
              ))}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
