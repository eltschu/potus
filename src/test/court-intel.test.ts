import { describe, it, expect } from "vitest";
import { confirmChance, initialCourt, resolveCourtTurn } from "@/lib/court";
import { resolveIntelTurn, authorizationIssue, assignedTeams, initialIntel, TEAM_CAPACITY, intelContext } from "@/lib/intel";

describe("supreme court", () => {
  it("starts with nine justices", () => expect(initialCourt(2026).justices).toHaveLength(9));
  it("moderate nominees confirm more easily than partisan ones", () => {
    expect(confirmChance("moderate", "liberal", 50)).toBeGreaterThan(confirmChance("liberal", "liberal", 50));
  });
  it("a nominee gets a Senate vote after four weeks", () => {
    const c = { ...initialCourt(2026), vacancies: 1, nominee: { name: "A B", lean: "moderate" as const, week: 1 } };
    expect(resolveCourtTurn(c, 1, 4, { party: "Democratic", senateSupport: 50 }).state.nominee).toBeNull();
  });
});

describe("intelligence", () => {
  it("requires a foreign target", () => {
    expect(authorizationIssue(initialIntel(), "open_source", "United States", 2026, "United States", "", "Assess foreign intentions")).toContain("foreign target");
  });
  it("gates cyber access to 1995", () => {
    expect(authorizationIssue(initialIntel(), "cyber", "France", 1994, "United States", "", "Assess foreign intentions")).toContain("era");
    expect(authorizationIssue(initialIntel(), "cyber", "France", 1995, "United States", "", "Assess foreign intentions")).toBeUndefined();
  });
  it("requires a finding for covert action", () => {
    expect(authorizationIssue(initialIntel(), "sabotage", "France", 2026, "United States", "", "Assess foreign intentions")).toContain("finding");
    expect(authorizationIssue(initialIntel(), "sabotage", "France", 2026, "United States", "Limit disruption to a single weapons facility.", "Assess foreign intentions")).toBeUndefined();
  });
  it("limits assignments to six teams", () => {
    expect(TEAM_CAPACITY).toBe(6);
    const s = { ...initialIntel(), ops: ["France", "Germany", "Spain"].map(target => ({ id: target, key: "human", target, started: 1, status: "active" as const })) };
    expect(assignedTeams(s)).toBe(6);
    expect(authorizationIssue(s, "open_source", "Japan", 2026, "United States", "", "Assess foreign intentions")).toContain("teams");
  });
  it("does not allow duplicate active tasking", () => {
    const s = { ...initialIntel(), ops: [{ id: "a", key: "human", target: "France", started: 1, status: "active" as const }] };
    expect(authorizationIssue(s, "human", "France", 2026, "United States", "", "Assess foreign intentions")).toContain("already active");
  });
  it("security review takes four weeks instead of instantly arresting a mole", () => {
    const s = { ...initialIntel(), mole_suspected: true, investigation: { started: 1 } };
    expect(resolveIntelTurn(s, 1, 3).state.mole_suspected).toBe(true);
    const next = resolveIntelTurn(s, 1, 4).state;
    expect(next.mole_suspected).toBe(false);
    expect(next.investigation).toBeUndefined();
  });
  it("monthly and weekly turns yield the same results", () => {
    const s = { ...initialIntel(), ops: [{ id: "x", key: "surveillance", target: "USSR", started: 1, status: "active" as const }] };
    let weekly = s as ReturnType<typeof initialIntel>;
    let delta = 0;
    for (let week = 1; week < 5; week++) { const out = resolveIntelTurn(weekly, week, 1); weekly = out.state; delta += out.approvalDelta; }
    const monthly = resolveIntelTurn(s, 1, 4);
    expect(monthly.state).toEqual(weekly);
    expect(monthly.approvalDelta).toBe(delta);
  });
  it("files assessments without automatic approval gains or duplicate resolution", () => {
    const s = { ...initialIntel(), ops: [{ id: "osint-test", key: "open_source", target: "France", started: 1, status: "active" as const }] };
    const out = resolveIntelTurn(s, 1, 2);
    expect(out.state.reports).toHaveLength(1);
    expect(out.approvalDelta).toBe(0);
    expect(resolveIntelTurn(out.state, 1, 2).events).toHaveLength(0);
    expect(intelContext(out.state)).toContain("NOT public news");
  });
  it("an operation resolves once its duration has passed", () => {
    const s = { ops: [{ id: "x", key: "surveillance", target: "USSR", started: 1, status: "active" as const }], log: [] };
    expect(resolveIntelTurn(s, 1, 4).state.ops[0].status).not.toBe("active");
  });
});

import { realBench } from "@/lib/court";
describe("real benches", () => {
  it("1944 is the Stone court", () => { const b = realBench(1944); expect(b).toHaveLength(9); expect(b.find(j => j.chief)?.name).toBe("Harlan F. Stone"); });
  it("1972 includes Powell and Rehnquist", () => { const n = realBench(1972).map(j => j.name); expect(n).toContain("Lewis F. Powell Jr."); expect(n).toHaveLength(9); });
  it("2026 is the Roberts court with 6 conservatives", () => { const b = realBench(2026); expect(b).toHaveLength(9); expect(b.filter(j => j.lean === "conservative")).toHaveLength(6); });
});
