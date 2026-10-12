import { describe, expect, it } from "vitest";
import { approvalValue } from "@/lib/approval-map";

describe("approval data", () => {
  it("uses recorded values rather than invented regional differences", () => {
    expect(approvalValue({ CA: 68 }, "CA", "California", 50)).toBe(68);
    expect(approvalValue({ California: 42 }, "CA", "California", 50)).toBe(42);
    expect(approvalValue({}, "CA", "California", 50)).toBe(50);
    expect(approvalValue({}, "TX", "Texas", 50)).toBe(50);
    expect(approvalValue({}, "CA", "California")).toBeUndefined();
  });
});