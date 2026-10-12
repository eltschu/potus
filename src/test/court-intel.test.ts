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
