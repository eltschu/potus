import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useViewMode } from "@/hooks/useViewMode";

export function useIsAdmin() {
  const { user, loading } = useAuth();
  const { mode } = useViewMode();
  const [realAdmin, setRealAdmin] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { setRealAdmin(false); setChecked(true); return; }
    supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle()
      .then(({ data }) => { setRealAdmin(!!data); setChecked(true); });
  }, [user, loading]);

  // Admins can simulate non-admin views via the view mode switcher.
  const isAdmin = realAdmin && mode === "admin";
  return { isAdmin, checked, realAdmin };
}
