import { describe, expect, it } from "vitest";
import { CABINET_WORK, validWorkAllocation } from "@/lib/cabinet-work";

describe("cabinet work", () => {
  it("requires complete, bounded staff allocation", () => {
    expect(validWorkAllocation([34, 33, 33])).toBe(true);
    for (const values of [[0, 0, 0], [100, 100, 100], [-1, 50, 51], [33.5, 33.5, 33], [50, 50], [NaN, 0, 100]]) expect(validWorkAllocation(values)).toBe(false);
  });
  it("offers three authority-aware workflows per core department", () => {
    for (const role of ["SECDEF", "SECSTATE", "SECTREAS"] as const) {
      const work = CABINET_WORK[role] || [];
      expect(work.map(w => w.id)).toEqual(["operations", "strategy", "oversight"]);
      expect(work.every(w => w.streams.length === 3 && w.constraints.length >= 2)).toBe(true);
      expect(work.find(w => w.id === "strategy")?.authority).toBe("Presidential review");
    }
  });
});