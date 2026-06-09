import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useViewMode } from "@/hooks/useViewMode";

export function useIsPremium() {
  const { user, loading } = useAuth();
  const { realAdmin } = useIsAdmin();
  const { mode } = useViewMode();
  const [dbPremium, setDbPremium] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { setDbPremium(false); setChecked(true); return; }
    (supabase as any).from("premium_users")
      .select("user_id, expires_at")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }: any) => {
        const ok = !!data && (!data.expires_at || new Date(data.expires_at) > new Date());
        setDbPremium(ok);
        setChecked(true);
      });
  }, [user, loading]);

  // Admins viewing as "regular" should see the regular experience.
  // ULTIMATE implies Premium.
  let isPremium = dbPremium;
  if (realAdmin) {
    if (mode === "admin" || mode === "premium" || mode === "ultimate") isPremium = true;
    else isPremium = false;
  }

  return { isPremium, checked };
}
