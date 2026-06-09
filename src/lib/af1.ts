// Air Force One mod state — kept in localStorage so we don't need a schema migration.
// One pending meeting per campaign-week; "in_session" survives until the user closes the meeting chat.

export type Af1State = {
  pending: { actor_id: string; mode: "visit" | "invite"; requested_week: number } | null;
  in_session: { actor_id: string; mode: "visit" | "invite"; started_week: number } | null;
  last_used_week: number | null;
};

const KEY = (cid: string) => `af1_state_${cid}`;

export function loadAf1(cid: string): Af1State {
  try { return JSON.parse(localStorage.getItem(KEY(cid)) || "null") || { pending: null, in_session: null, last_used_week: null }; }
  catch { return { pending: null, in_session: null, last_used_week: null }; }
}
export function saveAf1(cid: string, s: Af1State) { localStorage.setItem(KEY(cid), JSON.stringify(s)); }

export function hasAf1Mod(campaign: any): boolean {
  return !!((campaign?.mods || {}) as any).air_force_one;
}

export function af1UsedThisWeek(cid: string, currentWeek: number): boolean {
  const s = loadAf1(cid);
  return s.last_used_week === currentWeek || !!s.in_session;
}
