import { TrendingUp, TrendingDown } from "lucide-react";
import { getLocale } from "@/lib/locale";

export const StatsRibbon = ({ campaign }: { campaign: any }) => {
  const s = campaign.stats || {};
  const L = getLocale(campaign.country);
  const $ = L.currencySymbol;
  const gdpTotal = s.gdp_total_trillion ?? (L.code === "UK" ? 2.7 : 27.4);
  const items = [
    { label: "GDP", value: `${$}${gdpTotal.toFixed(2)}T`, good: (s.gdp_growth ?? 2) > 2 },
    { label: "Growth", value: `${(s.gdp_growth ?? 2.1).toFixed(1)}%`, good: (s.gdp_growth ?? 2) > 2 },
    { label: "Unemp.", value: `${(s.unemployment ?? 4).toFixed(1)}%`, good: (s.unemployment ?? 4) < 5 },
    { label: "Inflation", value: `${(s.inflation ?? 3).toFixed(1)}%`, good: (s.inflation ?? 3) < 3 },
    { label: "Debt", value: `${$}${(s.national_debt_trillion ?? (L.code === "UK" ? 2.6 : 34.5)).toFixed(1)}T`, good: false, neutral: true },
    { label: "Markets", value: `${(s.market_index ?? 0) >= 0 ? "+" : ""}${(s.market_index ?? 0).toFixed(1)}%`, good: (s.market_index ?? 0) >= 0 },
    { label: "Confidence", value: `${Math.round(s.consumer_confidence ?? 65)}`, good: (s.consumer_confidence ?? 65) > 60 },
    { label: "Party loyalty", value: `${Math.round(campaign.party_stability ?? 70)}`, good: (campaign.party_stability ?? 70) > 60 },
    { label: "Scandal", value: `${Math.round(s.scandal_meter ?? 0)}`, good: (s.scandal_meter ?? 0) < 40, neutral: (s.scandal_meter ?? 0) < 15 },
    { label: "Security detail", value: `${Math.round(s.security_detail ?? 55)}`, good: (s.security_detail ?? 55) > 60, neutral: true },
  ];
  return (
    <div className="bg-primary/95 border-t border-accent/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex gap-4 overflow-x-auto text-xs">
        {items.map(i => (
          <div key={i.label} className="flex items-center gap-1.5 shrink-0 text-primary-foreground/90">
            <span className="text-primary-foreground/60">{i.label}</span>
            <span className="font-semibold">{i.value}</span>
            {!i.neutral && (i.good
              ? <TrendingUp className="w-3 h-3 text-success" />
              : <TrendingDown className="w-3 h-3 text-destructive" />)}
          </div>
        ))}
      </div>
    </div>
  );
};
