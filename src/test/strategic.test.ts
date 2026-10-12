import { describe, it, expect } from "vitest";
import { initialTheater, resolveTheaterTurn, unassigned, allowedOps } from "@/lib/strategic";
import { moveGarrison, defaultGarrisons } from "@/lib/garrisons";

describe("strategic mode", () => {
  it("the enemy capital starts with the strongest defenses", () => {
    expect(initialTheater(["A", "B"], "A", "s").regions.A.strength).toBe(85);
  });
  it("units already in formations are not available again", () => {
    expect(unassigned({ troops: 10000 }, [{ id: "g", name: "x", kind: "army", units: { troops: 4000 }, region: null }]).troops).toBe(6000);
  });
  it("an air wing cannot run a ground assault", () => {
    expect(allowedOps({ id: "g", name: "x", kind: "air_wing", units: { aircraft: 40 }, region: null })).not.toContain("assault");
  });
  it("an overwhelming assault captures a weak region", () => {
    const t = initialTheater(["A"], null, "s"); t.regions.A.strength = 10;
    t.groups = [{ id: "g", name: "1st", kind: "armor", units: { troops: 50000, tanks: 600 }, region: null }];
    t.ops = [{ id: "o", group_id: "g", region: "A", type: "assault", week: 1 }];
    expect(resolveTheaterTurn(t, 1).theater.regions.A.control).toBe("us");
  });
});

describe("garrisons", () => {
  it("1985 has West German bases", () => expect(defaultGarrisons(1985)["West Germany"].troops).toBe(250000));
  it("bringing troops home from France adds them to the home pool", () => {
    const r = moveGarrison({ troops_deployed: 1000 }, { France: { troops: 5000, aircraft: 0, ships: 0 } }, "France", { troops: -5000, aircraft: 0, ships: 0 });
    expect("mil" in r && r.mil.troops_deployed).toBe(6000);
  });
  it("cannot withdraw more than is stationed", () => {
    expect("error" in moveGarrison({}, { France: { troops: 10, aircraft: 0, ships: 0 } }, "France", { troops: -50, aircraft: 0, ships: 0 })).toBe(true);
  });
});
