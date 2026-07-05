import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Shield, Ban, CheckCircle2, Trash2, Eye, ChevronDown, ChevronRight, Loader2, KeyRound, Plus, Copy, Clock, Crown, X, Sparkles, Star, Search, Users } from "lucide-react";
import { toast } from "sonner";

type AdminUser = {
  user_id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  is_banned: boolean;
  is_admin: boolean;
  is_owner?: boolean;
  is_ultimate?: boolean;
  campaign_count: number;
  is_premium?: boolean;
};

type AccessCode = {
  code: string;
  created_at: string;
  used_at: string | null;
  used_by_email: string | null;
};

export const AdminPanel = ({ onClose }: { onClose: () => void }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOwner = user?.email?.toLowerCase() === "eltschu897@gmail.com";
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [codes, setCodes] = useState<AccessCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [campaigns, setCampaigns] = useState<Record<string, any[]>>({});
  const [grantInput, setGrantInput] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "ultimate" | "premium" | "banned">("all");


  const load = async () => {
    setLoading(true);
    const [{ data: u, error: uErr }, { data: cd }, { data: prem }] = await Promise.all([
      supabase.rpc("admin_list_users"),
      supabase.rpc("admin_list_access_codes"),
      (supabase as any).from("premium_users").select("user_id"),
    ]);
    if (uErr) toast.error(uErr.message);
    const premSet = new Set((prem || []).map((r: any) => r.user_id));
    const users = ((u as any[]) || []).map(x => ({ ...x, is_premium: premSet.has(x.user_id) })) as AdminUser[];
    setUsers(users);
    setCodes((cd as AccessCode[]) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const expand = async (uid: string) => {
    if (expanded === uid) { setExpanded(null); return; }
    setExpanded(uid);
    if (!campaigns[uid]) {
      const { data } = await supabase.from("campaigns").select("*").eq("user_id", uid).order("updated_at", { ascending: false });
      setCampaigns(c => ({ ...c, [uid]: data || [] }));
    }
  };

  const toggleBan = async (u: AdminUser) => {
    if (u.is_banned) {
      await supabase.from("banned_users").delete().eq("user_id", u.user_id);
    } else {
      await supabase.from("banned_users").insert({ user_id: u.user_id });
    }
    load();
  };

  const deleteCampaign = async (cid: string, uid: string) => {
    await supabase.from("campaigns").delete().eq("id", cid);
    setCampaigns(c => ({ ...c, [uid]: (c[uid] || []).filter(x => x.id !== cid) }));
    load();
  };

  const inspect = (cid: string) => navigate(`/oval/${cid}?admin=1`);

  const grantWeeks = async (uid: string) => {
    const raw = grantInput[uid] ?? "5";
    const amt = parseInt(raw, 10);
    if (!amt || isNaN(amt)) return toast.error("Enter a number");
    const { error } = await supabase.rpc("admin_grant_weeks", { _user_id: uid, _amount: amt });
    if (error) return toast.error(error.message);
    toast.success(`Granted ${amt} bonus weeks.`);
    setGrantInput(g => ({ ...g, [uid]: "" }));
  };

  const togglePremium = async (u: AdminUser) => {
    const fn = u.is_premium ? "admin_revoke_premium" : "admin_grant_premium";
    const { error } = await (supabase.rpc as any)(fn, { _user_id: u.user_id });
    if (error) return toast.error(error.message);
    toast.success(u.is_premium ? "Premium revoked." : "Premium gifted.");
    load();
  };

  const toggleUltimate = async (u: AdminUser) => {
    const fn = u.is_ultimate ? "admin_revoke_ultimate" : "admin_grant_ultimate";
    const { error } = await (supabase.rpc as any)(fn, { _user_id: u.user_id });
    if (error) return toast.error(error.message);
    toast.success(u.is_ultimate ? "Ultimate revoked." : "Ultimate gifted.");
    load();
  };

  const toggleAdmin = async (u: AdminUser) => {
    if (u.is_owner) return toast.error("Cannot modify owner.");
    const fn = u.is_admin ? "owner_revoke_admin" : "owner_grant_admin";
    const { error } = await (supabase.rpc as any)(fn, { _user_id: u.user_id });
    if (error) return toast.error(error.message);
    toast.success(u.is_admin ? "Admin revoked." : "Admin appointed.");
    load();
  };


  const generateCode = async () => {
    const { data, error } = await supabase.rpc("admin_create_access_code");
    if (error) return toast.error(error.message);
    toast.success(`Code created: ${data}`);
    navigator.clipboard?.writeText(String(data)).catch(() => {});
    load();
  };

  const copyCode = (c: string) => {
    navigator.clipboard?.writeText(c);
    toast.success("Copied");
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className={`max-w-4xl max-h-[92vh] overflow-y-auto p-0 gap-0 ${isOwner ? "border-2 border-red-600/70 shadow-[0_0_60px_-8px_rgba(220,38,38,0.6)]" : "border border-accent/40 shadow-[0_0_60px_-15px_hsl(var(--accent)/0.5)]"}`}>
        {/* Themed header banner */}
        <div className={`relative overflow-hidden px-6 pt-6 pb-5 ${isOwner ? "bg-gradient-to-br from-red-950 via-red-900 to-red-800" : "bg-gradient-to-br from-[hsl(220_85%_15%)] via-[hsl(220_60%_20%)] to-[hsl(42_60%_25%)]"}`}>
          <div className={`absolute inset-0 opacity-20 ${isOwner ? "bg-[radial-gradient(circle_at_20%_50%,rgba(255,255,255,0.3),transparent_50%)]" : "bg-[radial-gradient(circle_at_80%_50%,hsl(var(--accent)/0.4),transparent_50%)]"}`} />
          <DialogHeader className="relative">
            <DialogTitle className="serif text-3xl flex items-center gap-3 text-white">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isOwner ? "bg-red-600 shadow-[0_0_20px_rgba(220,38,38,0.7)]" : "bg-accent shadow-[0_0_20px_hsl(var(--accent)/0.7)]"}`}>
                {isOwner ? <Star className="w-6 h-6 text-white fill-white" /> : <Shield className="w-6 h-6 text-accent-foreground" />}
              </div>
              <div className="flex-1">
                <div className="leading-tight">{isOwner ? "Owner Panel" : "Admin Panel"}</div>
                <div className="text-[11px] font-normal uppercase tracking-[0.25em] text-white/60 mt-1 not-italic">
                  {isOwner ? "Highest authority · full control" : "Silent moderation"}
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>
          {/* Live stats */}
          <div className="relative flex items-center gap-2 mt-4 flex-wrap">
            {[
              { label: "Total", value: users.length, icon: Users },
              { label: "Admins", value: users.filter(u => u.is_admin).length, icon: Shield },
              { label: "Ultimate", value: users.filter(u => u.is_ultimate).length, icon: Sparkles },
              { label: "Premium", value: users.filter(u => u.is_premium && !u.is_ultimate).length, icon: Crown },
              { label: "Banned", value: users.filter(u => u.is_banned).length, icon: Ban },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/15">
                <s.icon className="w-3 h-3 text-white/70" />
                <span className="text-[10px] uppercase tracking-wider text-white/70 font-bold">{s.label}</span>
                <span className="text-[11px] font-black text-white">{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-6 pb-6 pt-4">
        <Tabs defaultValue="users">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="users"><Users className="w-3.5 h-3.5 mr-1.5" />Accounts</TabsTrigger>
            <TabsTrigger value="codes"><KeyRound className="w-3.5 h-3.5 mr-1.5" />Access Codes</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-4">
            {/* Search + filter chips */}
            <div className="space-y-2 mb-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search email…"
                  className="pl-9 h-9"
                />
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(["all", "admin", "ultimate", "premium", "banned"] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setRoleFilter(f)}
                    className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full border transition-all ${roleFilter === f ? "bg-accent text-accent-foreground border-accent" : "bg-transparent border-border text-muted-foreground hover:border-accent/50 hover:text-foreground"}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            {loading ? <div className="py-12 text-center text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin inline mr-2" />Loading…</div> : (
              <div className="space-y-2">
                {users
                  .filter(u => !query || u.email.toLowerCase().includes(query.toLowerCase()))
                  .filter(u => roleFilter === "all"
                    || (roleFilter === "admin" && u.is_admin)
                    || (roleFilter === "ultimate" && u.is_ultimate)
                    || (roleFilter === "premium" && u.is_premium && !u.is_ultimate)
                    || (roleFilter === "banned" && u.is_banned))
                  .map((u, i) => (
                  <Card
                    key={u.user_id}
                    className={`paper p-3 transition-all hover:shadow-md hover:border-accent/40 animate-fade-in ${u.is_owner ? "border-red-500/50 bg-red-500/[0.03]" : u.is_admin ? "border-accent/40 bg-accent/[0.03]" : ""}`}
                    style={{ animationDelay: `${Math.min(i * 20, 400)}ms` }}
                  >

                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <button onClick={() => expand(u.user_id)} className="flex items-center gap-2 text-left flex-1 min-w-0">
                        {expanded === u.user_id ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">{u.email}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {u.campaign_count} game{u.campaign_count === 1 ? "" : "s"} · joined {new Date(u.created_at).toLocaleDateString()}
                            {u.last_sign_in_at && ` · last seen ${new Date(u.last_sign_in_at).toLocaleDateString()}`}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-2 flex-wrap">
                        {u.is_owner && <Badge className="bg-red-600 text-white text-[10px]"><Star className="w-3 h-3 mr-1 fill-white" />Owner</Badge>}
                        {u.is_admin && !u.is_owner && <Badge className="bg-accent text-accent-foreground text-[10px]"><Shield className="w-3 h-3 mr-1" />Admin</Badge>}
                        {u.is_ultimate && <Badge className="bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-[10px]"><Sparkles className="w-3 h-3 mr-1" />Ultimate</Badge>}
                        {u.is_premium && !u.is_ultimate && !u.is_admin && <Badge className="bg-gradient-to-r from-[hsl(220_85%_30%)] via-white to-[hsl(0_75%_45%)] text-[hsl(220_85%_15%)] text-[10px] border border-white/40"><Crown className="w-3 h-3 mr-1" />Premium</Badge>}
                        {u.is_banned && <Badge className="bg-destructive text-destructive-foreground text-[10px]">Banned</Badge>}
                        {isOwner && !u.is_owner && (
                          <Button size="sm" variant="outline" onClick={() => toggleAdmin(u)} title={u.is_admin ? "Revoke Admin" : "Appoint Admin"}>
                            {u.is_admin ? <><X className="w-3 h-3 mr-1" />Revoke Admin</> : <><Shield className="w-3 h-3 mr-1" />Make Admin</>}
                          </Button>
                        )}
                        {!u.is_owner && (
                          <Button size="sm" variant="outline" onClick={() => toggleUltimate(u)} title={u.is_ultimate ? "Revoke Ultimate" : "Gift Ultimate"}>
                            {u.is_ultimate ? <><X className="w-3 h-3 mr-1" />Revoke ✦</> : <><Sparkles className="w-3 h-3 mr-1" />Gift Ultimate</>}
                          </Button>
                        )}
                        {!u.is_admin && (
                          <Button size="sm" variant="outline" onClick={() => togglePremium(u)} title={u.is_premium ? "Revoke Premium" : "Gift Premium"}>
                            {u.is_premium ? <><X className="w-3 h-3 mr-1" />Revoke ★</> : <><Crown className="w-3 h-3 mr-1" />Gift Premium</>}
                          </Button>
                        )}
                        {!u.is_admin && (
                          <Button size="sm" variant={u.is_banned ? "outline" : "destructive"} onClick={() => toggleBan(u)}>
                            {u.is_banned ? <><CheckCircle2 className="w-3 h-3 mr-1" />Unban</> : <><Ban className="w-3 h-3 mr-1" />Revoke</>}
                          </Button>
                        )}
                      </div>
                    </div>

                    {expanded === u.user_id && (
                      <div className="mt-3 pl-6 border-l-2 border-border space-y-3">
                        {!u.is_admin && (
                          <div className="flex items-center gap-2 text-xs">
                            <Clock className="w-3.5 h-3.5 text-accent" />
                            <span className="text-muted-foreground">Grant bonus week advances:</span>
                            <Input
                              type="number"
                              className="h-7 w-20 text-xs"
                              placeholder="5"
                              value={grantInput[u.user_id] ?? ""}
                              onChange={e => setGrantInput(g => ({ ...g, [u.user_id]: e.target.value }))}
                            />
                            <Button size="sm" variant="outline" onClick={() => grantWeeks(u.user_id)}>
                              <Plus className="w-3 h-3 mr-1" />Grant
                            </Button>
                          </div>
                        )}
                        <div className="space-y-1.5">
                          {(campaigns[u.user_id] || []).length === 0 && <p className="text-xs text-muted-foreground italic">No games.</p>}
                          {(campaigns[u.user_id] || []).map(c => (
                            <div key={c.id} className="flex items-center justify-between gap-2 text-sm py-1">
                              <div className="min-w-0">
                                <div className="font-semibold truncate">{c.president_name}</div>
                                <div className="text-[11px] text-muted-foreground">
                                  {c.party} · {c.home_state} · W{c.current_week} · {Math.round(c.approval)}% · {c.game_status}
                                </div>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <Button size="sm" variant="outline" onClick={() => inspect(c.id)}><Eye className="w-3 h-3 mr-1" />Inspect</Button>
                                <Button size="sm" variant="destructive" onClick={() => deleteCampaign(c.id, u.user_id)}><Trash2 className="w-3 h-3" /></Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </Card>
                ))}
                {users.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No accounts found.</p>}
              </div>
            )}
          </TabsContent>

          <TabsContent value="codes" className="mt-3 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">One-time signup codes. Copy and share manually.</p>
              <Button size="sm" onClick={generateCode} className="bg-gradient-presidential text-primary-foreground">
                <Plus className="w-3.5 h-3.5 mr-1" />Generate code
              </Button>
            </div>
            <div className="space-y-1.5">
              {codes.length === 0 && <p className="text-sm text-muted-foreground italic text-center py-6">No codes yet.</p>}
              {codes.map(c => (
                <Card key={c.code} className="paper p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <code className="font-mono font-bold tracking-widest text-sm">{c.code}</code>
                      {c.used_at ? (
                        <Badge variant="outline" className="text-[10px]">Used</Badge>
                      ) : (
                        <Badge className="bg-success text-success-foreground text-[10px]">Unused</Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      created {new Date(c.created_at).toLocaleString()}
                      {c.used_at && ` · used by ${c.used_by_email} on ${new Date(c.used_at).toLocaleDateString()}`}
                    </div>
                  </div>
                  {!c.used_at && (
                    <Button size="sm" variant="outline" onClick={() => copyCode(c.code)}>
                      <Copy className="w-3 h-3" />
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
        </div>

      </DialogContent>
    </Dialog>
  );
};
