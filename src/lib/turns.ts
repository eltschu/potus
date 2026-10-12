const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export type TimeScale = "week" | "month";

/** Weeks of game time covered by one turn. */
export function turnWeeks(campaign: { mods?: any } | null | undefined): number {
  return campaign?.mods?.time_scale === "month" ? 4 : 1;
}

/** Calendar date for a campaign clock; terms begin on Jan 20 of the start year. */
export function inGameDate(startYear: number, week: number) {
  const d = new Date(Date.UTC(startYear || 2026, 0, 20) + Math.max(0, (week || 1) - 1) * 7 * 86400000);
  return { year: d.getUTCFullYear(), month: MONTHS[d.getUTCMonth()], day: d.getUTCDate() };
}

/** Player-facing label for the current turn, e.g. "Week 5" or "Month 2 · March 1953". */
export function turnLabel(campaign: { mods?: any; start_year?: number | null; current_week?: number | null }) {
  const week = campaign.current_week || 1;
  const d = inGameDate(campaign.start_year || 2026, week);
  if (turnWeeks(campaign) === 4) return `Month ${Math.floor((week - 1) / 4) + 1} · ${d.month} ${d.year}`;
  return `Week ${week} · ${d.month.slice(0, 3)} ${d.day}, ${d.year}`;
}

export function turnNoun(campaign: { mods?: any }) {
  return turnWeeks(campaign) === 4 ? "month" : "week";
}
