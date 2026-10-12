import { describe, it, expect } from "vitest";
import { inGameDate, turnWeeks } from "@/lib/turns";

describe("turn pace", () => {
  it("monthly mode advances four weeks per turn", () => {
    expect(turnWeeks({ mods: { time_scale: "month" } })).toBe(4);
    expect(turnWeeks({ mods: {} })).toBe(1);
  });
  it("week 53 of a 1952 start falls in January 1953", () => {
    expect(inGameDate(1952, 53)).toMatchObject({ year: 1953, month: "January" });
  });
});
