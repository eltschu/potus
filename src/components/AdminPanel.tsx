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
      <DialogContent className={`max-w-4xl max-h-[90vh] overflow-y-auto ${isOwner ? "border-2 border-red-600 shadow-[0_0_40px_-8px_rgba(220,38,38,0.6)]" : ""}`}>
        <DialogHeader>
          <DialogTitle className={`serif text-2xl flex items-center gap-2 ${isOwner ? "text-red-600" : ""}`}>
            {isOwner ? <Star className="w-6 h-6 text-red-600 fill-red-600" /> : <Shield className="w-6 h-6 text-accent" />}
            {isOwner ? "Owner Panel" : "Admin Panel"}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="users">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="users">Accounts</TabsTrigger>
            <TabsTrigger value="codes"><KeyRound className="w-3.5 h-3.5 mr-1" />Access Codes</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-3">
            <p className="text-xs text-muted-foreground mb-3">
              Silent moderation — banned users and deleted games receive no notification.
            </p>
            {loading ? <div className="py-12 text-center text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin inline mr-2" />Loading…</div> : (
              <div className="space-y-2">
                {users.map(u => (
                  <Card key={u.user_id} className="paper p-3">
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
      </DialogContent>
    </Dialog>
  );
};
