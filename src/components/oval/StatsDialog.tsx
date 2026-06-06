import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TrendingUp, TrendingDown, Minus, BarChart3, Landmark, LineChart } from "lucide-react";
import { getLocale } from "@/lib/locale";

type Item = { k: string; v: any; pct?: number; good?: boolean | null; suffix?: string };

const Tile = ({ k, v, pct, good }: Item) => {
  const Trend = good == null ? Minus : good ? TrendingUp : TrendingDown;
  const trendCls = good == null ? "text-muted-foreground" : good ? "text-success" : "text-destructive";
  return (
    <div className="relative bg-card border border-border rounded-md p-3 overflow-hidden group hover:shadow-presidential transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold leading-tight">{k}</div>
        <Trend className={`w-3.5 h-3.5 shrink-0 ${trendCls}`} />
      </div>
      <div className="serif text-xl font-bold mt-1">{v}</div>
      {pct != null && (
        <div className="h-1 bg-muted rounded overflow-hidden mt-2">
          <div className={`h-full ${good == null ? "bg-muted-foreground/50" : good ? "bg-success" : "bg-destructive"}`} style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} />
        </div>
      )}
    </div>
  );
};

const Section = ({ title, icon: Icon, children }: any) => (
  <section className="space-y-2">
    <div className="flex items-center gap-2 px-1">
      <Icon className="w-3.5 h-3.5 text-accent" />
      <h3 className="text-[11px] uppercase tracking-[0.25em] font-bold text-muted-foreground">{title}</h3>
      <div className="flex-1 h-px bg-border" />
    </div>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">{children}</div>
  </section>
);

export const StatsDialog = ({ campaign, onClose }: any) => {
  const s = campaign.stats || {};
  const c = campaign.congress || {};
  const L = getLocale(campaign.country);
  const $ = L.currencySymbol;
  const isUK = L.code === "UK";

  const econ: Item[] = [
    { k: "GDP growth", v: `${(s.gdp_growth ?? 2.1).toFixed(2)}%`, pct: ((s.gdp_growth ?? 2.1) / 6) * 100, good: (s.gdp_growth ?? 2.1) > 2 },
    { k: "Unemployment", v: `${(s.unemployment ?? 4).toFixed(2)}%`, pct: ((s.unemployment ?? 4) / 12) * 100, good: (s.unemployment ?? 4) < 5 },
    { k: "Inflation (CPI)", v: `${(s.inflation ?? 3).toFixed(2)}%`, pct: ((s.inflation ?? 3) / 10) * 100, good: (s.inflation ?? 3) < 3 },
    { k: "National debt", v: `${$}${(s.national_debt_trillion ?? (isUK ? 2.6 : 34.5)).toFixed(2)}T`, good: null },
    { k: "Consumer confidence", v: Math.round(s.consumer_confidence ?? 65), pct: s.consumer_confidence ?? 65, good: (s.consumer_confidence ?? 65) > 60 },
    { k: "Markets (cumulative)", v: `${(s.market_index ?? 0) >= 0 ? "+" : ""}${(s.market_index ?? 0).toFixed(2)}%`, good: (s.market_index ?? 0) >= 0 },
  ];

  const pol: Item[] = [
    { k: "Approval rating", v: `${Math.round(campaign.approval)}%`, pct: campaign.approval, good: campaign.approval >= 50 },
    { k: "Party stability", v: `${Math.round(campaign.party_stability ?? 70)}%`, pct: campaign.party_stability ?? 70, good: (campaign.party_stability ?? 70) >= 60 },
    { k: `${L.lowerShort} support`, v: `${Math.round(s.house_support ?? (isUK ? 330 : 215))} / ${L.lowerSeats}`, pct: ((s.house_support ?? (isUK ? 330 : 215)) / L.lowerSeats) * 100, good: (s.house_support ?? 0) > L.lowerSeats / 2 },
    { k: `${L.upperShort} support`, v: `${Math.round(s.senate_support ?? (isUK ? 420 : 50))} / ${L.upperSeats}`, pct: ((s.senate_support ?? (isUK ? 420 : 50)) / L.upperSeats) * 100, good: (s.senate_support ?? 0) > L.upperSeats / 2 },
  ];

  const congItems: Item[] = Object.entries(c).map(([k, v]) => ({ k: k.replace(/_/g, " "), v: String(v), good: null }));

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="px-5 py-4 border-b bg-gradient-to-b from-secondary/60 to-background">
          <div className="text-[10px] uppercase tracking-[0.35em] text-muted-foreground">{isUK ? "United Kingdom" : "United States"} · Briefing</div>
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-accent" />
            By the Numbers
          </DialogTitle>
        </DialogHeader>
        <div className="p-5 space-y-5">
          <Section title="Economy" icon={LineChart}>{econ.map(i => <Tile key={i.k} {...i} />)}</Section>
          <Section title="Politics" icon={BarChart3}>{pol.map(i => <Tile key={i.k} {...i} />)}</Section>
          {congItems.length > 0 && (
            <Section title={`${L.legislature} (baseline)`} icon={Landmark}>
              {congItems.map(i => <Tile key={i.k} {...i} />)}
            </Section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
