import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";

export function useIsPremium() {
  const { user, loading } = useAuth();
  const { isAdmin } = useIsAdmin();
  const [isPremium, setIsPremium] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { setIsPremium(false); setChecked(true); return; }
    if (isAdmin) { setIsPremium(true); setChecked(true); return; }
    (supabase as any).from("premium_users")
      .select("user_id, expires_at")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }: any) => {
        const ok = !!data && (!data.expires_at || new Date(data.expires_at) > new Date());
        setIsPremium(ok);
        setChecked(true);
      });
  }, [user, loading, isAdmin]);

  return { isPremium, checked };
}
