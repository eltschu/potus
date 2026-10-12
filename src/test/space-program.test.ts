import { describe, it, expect } from "vitest";
import { availability, fundingRatio, historicAchievements, initialSpaceState, missionDef, resolveSpaceTurn } from "@/lib/spaceProgram";

describe("space program", () => {
  it("blocks a crewed Moon landing in 1960 until rendezvous capability exists", () => {
    const s = initialSpaceState(1960, 0.5);
    expect(availability(missionDef("moon")!, s, 1960).ok).toBe(false);
  });
  it("treats the 1969 Moon landing as already achieved for a 2026 start", () => {
    expect(historicAchievements(2026)).toContain("moon");
  });
  it("underfunded programs progress proportionally slower", () => {
    const s = { ...initialSpaceState(2026, 10), administrator: { key: "manager", name: "A" }, missions: [{ id: "x", key: "artemis", started_week: 1, progress_weeks: 0, test_done: false, setbacks: 0, status: "active" as const }] };
    expect(fundingRatio(s)).toBeLessThan(1);
    const out = resolveSpaceTurn(s, 1, 4);
    expect(out.state.missions[0].progress_weeks).toBeLessThan(4);
  });
});
