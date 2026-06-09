import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useViewMode } from "@/hooks/useViewMode";

/** ULTIMATE = a second, higher paid tier on top of Premium.
 *  Grants: God Mode, early-access features, color customization, Space Agency. */
export function useIsUltimate() {
  const { user, loading } = useAuth();
  const { realAdmin } = useIsAdmin();
  const { mode } = useViewMode();
  const [dbUltimate, setDbUltimate] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { setDbUltimate(false); setChecked(true); return; }
    // Try to read a "tier" column from premium_users if present; ignore errors.
    (supabase as any).from("premium_users")
      .select("user_id, expires_at, tier")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }: any) => {
        const live = !!data && (!data.expires_at || new Date(data.expires_at) > new Date());
        const tier = data?.tier;
        setDbUltimate(!error && live && tier === "ultimate");
        setChecked(true);
      });
  }, [user, loading]);

  let isUltimate = dbUltimate;
  if (realAdmin) {
    if (mode === "admin" || mode === "ultimate") isUltimate = true;
    else isUltimate = false;
  }
  return { isUltimate, checked };
}
