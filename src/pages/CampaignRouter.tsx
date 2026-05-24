import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Oval from "./Oval";
import Secretary from "./Secretary";

export default function CampaignRouter() {
  const { id } = useParams<{ id: string }>();
  const [mode, setMode] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    supabase.from("campaigns").select("mode").eq("id", id).single().then(({ data }) => {
      setMode((data as any)?.mode || "potus");
    });
  }, [id]);
  if (!mode) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading career…</div>;
  return mode === "secretary" ? <Secretary /> : <Oval />;
}
