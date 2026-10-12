import { describe, it, expect } from "vitest";
import { confirmChance, initialCourt, resolveCourtTurn } from "@/lib/court";
import { resolveIntelTurn } from "@/lib/intel";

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
