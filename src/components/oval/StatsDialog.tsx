import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TrendingUp, TrendingDown, Minus, BarChart3, Landmark, LineChart as LineIcon, ArrowLeft, Shield } from "lucide-react";
import { XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, Area, AreaChart } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { getLocale } from "@/lib/locale";

type Item = { k: string; v: any; pct?: number; good?: boolean | null; suffix?: string; dataKey?: string };

const Tile = ({ item, onClick }: { item: Item; onClick: () => void }) => {
  const { k, v, pct, good } = item;
  const Trend = good == null ? Minus : good ? TrendingUp : TrendingDown;
  const trendCls = good == null ? "text-muted-foreground" : good ? "text-success" : "text-destructive";
  const tileEdge = good == null ? "hover:border-accent" : good ? "hover:border-success" : "hover:border-destructive";
  return (
    <button
      onClick={onClick}
      className={`relative bg-card border border-border rounded-xl p-3 overflow-hidden group hover:shadow-presidential ${tileEdge} transition-all hover:-translate-y-0.5 text-left animate-fade-in`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold leading-tight">{k}</div>
        <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full ${good == null ? "bg-muted" : good ? "bg-success/15" : "bg-destructive/15"}`}>
          <Trend className={`w-3 h-3 shrink-0 ${trendCls}`} />
        </span>
      </div>
      <div className="serif text-xl font-bold mt-1 tabular-nums">{v}</div>
      {pct != null && (
        <div className="h-1.5 bg-muted rounded-full overflow-hidden mt-2">
          <div className={`h-full transition-all rounded-full ${good == null ? "bg-muted-foreground/50" : good ? "bg-success" : "bg-destructive"}`} style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} />
        </div>
      )}
      <div className="absolute bottom-1 right-2 text-[9px] uppercase tracking-wider text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">tap →</div>
    </button>
  );
};

const SECTION_ACCENT: Record<string, string> = {
  Economy: "hsl(150 60% 40%)",
  Politics: "hsl(220 80% 50%)",
  Social: "hsl(280 60% 55%)",
  "Democracy & National Stability": "hsl(0 70% 50%)",
};

const Section = ({ title, icon: Icon, children }: any) => {
  const accent = Object.keys(SECTION_ACCENT).find(k => title.startsWith(k));
  const color = accent ? SECTION_ACCENT[accent] : "hsl(var(--accent))";
  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md" style={{ background: `${color}1a` }}>
          <Icon className="w-3.5 h-3.5" style={{ color }} />
        </span>
        <h3 className="text-[11px] uppercase tracking-[0.25em] font-bold text-muted-foreground">{title}</h3>
        <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${color}55, transparent)` }} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">{children}</div>
    </section>
  );
};

export const StatsDialog = ({ campaign, onClose }: any) => {
  const s = campaign.stats || {};
  const c = campaign.congress_detail || campaign.congress || {};
  const mil = campaign.military_stats || {};
  const L = getLocale(campaign.country);
  const $ = L.currencySymbol;
  const isUK = L.code === "UK";

  const [selected, setSelected] = useState<Item | null>(null);
  const [history, setHistory] = useState<{ week: number; value: number }[]>([]);
  const [loadingHist, setLoadingHist] = useState(false);

  useEffect(() => {
    if (!selected) return;
    setLoadingHist(true);
    (async () => {
      const { data } = await supabase
        .from("week_results")
        .select("week, stat_deltas, score")
        .eq("campaign_id", campaign.id)
        .order("week", { ascending: true });

      const rows = data || [];
      const current = (() => {
        if (selected.dataKey === "approval") return Number(campaign.approval) || 0;
        if (selected.dataKey === "score") return rows[rows.length - 1]?.score ?? 50;
        if (selected.dataKey === "party_stability") return Number(campaign.party_stability) || 0;
        if (selected.dataKey === "military_loyalty") return Number(mil.loyalty ?? 75);
        if (selected.dataKey === "civil_unrest_risk") return Math.max(0, Math.min(100, Math.round((100 - Number(campaign.approval ?? 50)) * 0.5 + (100 - Number(s.democracy_health ?? 90)) * 0.3 + (100 - Number(mil.loyalty ?? 75)) * 0.2)));
        return Number(s[selected.dataKey!] ?? 0);
      })();

      // Reverse-build the series from current value back through deltas
      const series: { week: number; value: number }[] = [];
      let running = current;
      for (let i = rows.length - 1; i >= 0; i--) {
        series.unshift({ week: rows[i].week, value: Number(running.toFixed(2)) });
        const d = rows[i].stat_deltas || {};
        const delta = Number(d[selected.dataKey!] ?? 0);
        running -= delta;
      }
      // prepend starting point if any history
      if (rows.length) series.unshift({ week: Math.max(0, rows[0].week - 1), value: Number(running.toFixed(2)) });
      // Always show current as final
      series.push({ week: campaign.current_week, value: Number(current.toFixed(2)) });

      setHistory(series);
      setLoadingHist(false);
    })();
  }, [selected]);

  const econ: Item[] = [
    { k: "GDP growth", dataKey: "gdp_growth", v: `${(s.gdp_growth ?? 2.1).toFixed(2)}%`, pct: ((s.gdp_growth ?? 2.1) / 6) * 100, good: (s.gdp_growth ?? 2.1) > 2 },
    { k: "Unemployment", dataKey: "unemployment", v: `${(s.unemployment ?? 4).toFixed(2)}%`, pct: ((s.unemployment ?? 4) / 12) * 100, good: (s.unemployment ?? 4) < 5 },
    { k: "Inflation (CPI)", dataKey: "inflation", v: `${(s.inflation ?? 3).toFixed(2)}%`, pct: ((s.inflation ?? 3) / 10) * 100, good: (s.inflation ?? 3) < 3 },
    { k: "National debt", dataKey: "national_debt_trillion", v: `${$}${(s.national_debt_trillion ?? (isUK ? 2.6 : 34.5)).toFixed(2)}T`, good: null },
    { k: "Consumer confidence", dataKey: "consumer_confidence", v: Math.round(s.consumer_confidence ?? 65), pct: s.consumer_confidence ?? 65, good: (s.consumer_confidence ?? 65) > 60 },
    { k: "Markets (cumulative)", dataKey: "market_index", v: `${(s.market_index ?? 0) >= 0 ? "+" : ""}${(s.market_index ?? 0).toFixed(2)}%`, good: (s.market_index ?? 0) >= 0 },
  ];

  const pol: Item[] = [
    { k: "Approval rating", dataKey: "approval", v: `${Math.round(campaign.approval)}%`, pct: campaign.approval, good: campaign.approval >= 50 },
    { k: "Party stability", dataKey: "party_stability", v: `${Math.round(campaign.party_stability ?? 70)}%`, pct: campaign.party_stability ?? 70, good: (campaign.party_stability ?? 70) >= 60 },
    { k: `${L.lowerShort} support`, dataKey: "house_support", v: `${Math.round(s.house_support ?? (isUK ? 330 : 215))} / ${L.lowerSeats}`, pct: ((s.house_support ?? (isUK ? 330 : 215)) / L.lowerSeats) * 100, good: (s.house_support ?? 0) > L.lowerSeats / 2 },
    { k: `${L.upperShort} support`, dataKey: "senate_support", v: `${Math.round(s.senate_support ?? (isUK ? 420 : 50))} / ${L.upperSeats}`, pct: ((s.senate_support ?? (isUK ? 420 : 50)) / L.upperSeats) * 100, good: (s.senate_support ?? 0) > L.upperSeats / 2 },
  ];

  const unrestRisk = Math.max(0, Math.min(100, Math.round((100 - Number(campaign.approval ?? 50)) * 0.5 + (100 - Number(s.democracy_health ?? 90)) * 0.3 + (100 - Number(mil.loyalty ?? 75)) * 0.2)));
  const stabilityItems: Item[] = [
    { k: "Democracy health", dataKey: "democracy_health", v: `${Math.round(s.democracy_health ?? 90)}%`, pct: s.democracy_health ?? 90, good: (s.democracy_health ?? 90) >= 65 },
    { k: "Military loyalty", dataKey: "military_loyalty", v: `${Math.round(mil.loyalty ?? 75)}%`, pct: mil.loyalty ?? 75, good: (mil.loyalty ?? 75) >= 55 },
    { k: "Civil unrest risk", dataKey: "civil_unrest_risk", v: `${unrestRisk}%`, pct: unrestRisk, good: unrestRisk < 35 },
    { k: "Ideology lean", dataKey: "ideology_lean", v: `${(s.ideology_lean ?? 0) > 0 ? "+" : ""}${Math.round(s.ideology_lean ?? 0)}`, pct: (Number(s.ideology_lean ?? 0) + 100) / 2, good: Math.abs(Number(s.ideology_lean ?? 0)) < 45 },
  ];

  const congItems: Item[] = Object.entries(c).map(([k, v]) => ({ k: k.replace(/_/g, " "), v: String(v), good: null }));

  const social = campaign.mods?.social || null;
  const socialItems: Item[] = social ? [
    { k: "Population (M)", dataKey: "population_m", v: Number(social.population_m ?? 333).toFixed(1), good: null },
    { k: "Pop growth", dataKey: "pop_growth_pct", v: `${Number(social.pop_growth_pct ?? 0.5).toFixed(2)}%`, good: (social.pop_growth_pct ?? 0.5) > 0 },
    { k: "Birth rate", dataKey: "birth_rate", v: Number(social.birth_rate ?? 11).toFixed(1), good: null },
    { k: "Homelessness /10k", dataKey: "homelessness_per_10k", v: Number(social.homelessness_per_10k ?? 18).toFixed(1), pct: Math.min(100, (social.homelessness_per_10k ?? 18) * 2), good: (social.homelessness_per_10k ?? 18) < 18 },
    { k: "Poverty rate", dataKey: "poverty_rate_pct", v: `${Number(social.poverty_rate_pct ?? 11.5).toFixed(1)}%`, pct: Math.min(100, (social.poverty_rate_pct ?? 11.5) * 3), good: (social.poverty_rate_pct ?? 11.5) < 12 },
    { k: "Violent crime /100k", dataKey: "violent_crime_per_100k", v: Number(social.violent_crime_per_100k ?? 380).toFixed(0), pct: Math.min(100, (social.violent_crime_per_100k ?? 380) / 10), good: (social.violent_crime_per_100k ?? 380) < 380 },
    ...(social.life_expectancy != null ? [{ k: "Life expectancy", dataKey: "life_expectancy", v: `${Number(social.life_expectancy).toFixed(1)} yr`, good: (social.life_expectancy ?? 78) > 78 } as Item] : []),
    ...(social.median_income != null ? [{ k: "Median income", dataKey: "median_income", v: `$${Number(social.median_income).toLocaleString()}`, good: null } as Item] : []),
    ...(social.literacy_pct != null ? [{ k: "Literacy", dataKey: "literacy_pct", v: `${Number(social.literacy_pct).toFixed(1)}%`, pct: social.literacy_pct, good: (social.literacy_pct ?? 90) >= 95 } as Item] : []),
  ] : [];


  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 rounded-2xl">
        <DialogHeader className="px-5 py-4 border-b bg-gradient-to-b from-secondary/60 to-background">
          <div className="text-[10px] uppercase tracking-[0.35em] text-muted-foreground">{isUK ? "United Kingdom" : "United States"} · Briefing</div>
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-accent" />
            By the Numbers
          </DialogTitle>
        </DialogHeader>

        {selected ? (
          <div className="p-5 space-y-4 animate-fade-in">
            <button onClick={() => setSelected(null)} className="text-xs text-muted-foreground hover:text-accent flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to all stats
            </button>
            <div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-accent font-bold">Trajectory</div>
              <h3 className="serif text-3xl font-bold">{selected.k}</h3>
              <div className="text-sm text-muted-foreground">Currently <span className="font-bold text-foreground">{selected.v}</span></div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 h-72 shadow-inner">
              {loadingHist ? (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Loading trajectory…</div>
              ) : history.length < 2 ? (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm italic">Not enough weeks yet — advance time to build history.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="statFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="week" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                    <Area type="monotone" dataKey="value" stroke="hsl(var(--accent))" strokeWidth={2.5} fill="url(#statFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
            <p className="text-xs text-muted-foreground italic">Reconstructed from weekly deltas. Earlier weeks may have small drift.</p>
          </div>
        ) : (
          <div className="p-5 space-y-5">
            <Section title="Economy" icon={LineIcon}>{econ.map(i => <Tile key={i.k} item={i} onClick={() => setSelected(i)} />)}</Section>
            <Section title="Politics" icon={BarChart3}>{pol.map(i => <Tile key={i.k} item={i} onClick={() => setSelected(i)} />)}</Section>
            <Section title="Democracy & National Stability" icon={Shield}>{stabilityItems.map(i => <Tile key={i.k} item={i} onClick={() => setSelected(i)} />)}</Section>
            {socialItems.length > 0 && (
              <Section title="Social" icon={BarChart3}>
                {socialItems.map(i => <Tile key={i.k} item={i} onClick={() => setSelected(i)} />)}
              </Section>
            )}
            {congItems.length > 0 && (
              <Section title={`${L.legislature} (baseline)`} icon={Landmark}>
                {congItems.map(i => <Tile key={i.k} item={i} onClick={() => setSelected(i)} />)}
              </Section>
            )}

            <p className="text-[11px] text-center text-muted-foreground italic">Tap any tile to see how it has evolved during your administration.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
