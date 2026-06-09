import { defaultSpaceBudgetBillions, spaceProgramAvailable } from "@/lib/eras";

export type SpaceBudgetImpact = {
  approvalDelta: number;
  debtDelta: number;
  headline: string | null;
  flavor: string;
  band: "starved" | "low" | "realistic" | "high" | "boondoggle";
};

/** Evaluate how a chosen annual space budget compares to a realistic value for the year. */
export function spaceBudgetImpact(billions: number, year: number): SpaceBudgetImpact {
  const real = defaultSpaceBudgetBillions(year);
  if (!spaceProgramAvailable(year)) {
    return { approvalDelta: 0, debtDelta: 0, headline: null, flavor: "No serious space program is possible in this era.", band: "realistic" };
  }
  if (real <= 0) {
    return { approvalDelta: 0, debtDelta: 0, headline: null, flavor: "Spending on a pre-Sputnik program is small by definition.", band: "realistic" };
  }
  const ratio = billions / real;
  if (billions === 0) {
    return {
      approvalDelta: -2, debtDelta: 0,
      headline: `White House zeroes out space program — scientists call move "national retreat"`,
      flavor: "Zero funding kills the program. Allies and rivals notice.",
      band: "starved",
    };
  }
  if (ratio < 0.25) {
    return {
      approvalDelta: -3, debtDelta: 0,
      headline: `NASA-equivalent furloughs spark protests in Houston and DC`,
      flavor: "Cut-to-the-bone funding angers the science lobby and contractors.",
      band: "low",
    };
  }
  if (ratio <= 1.5) {
    return { approvalDelta: 0, debtDelta: 0, headline: null, flavor: "Realistic budget — Congress will pass it without much trouble.", band: "realistic" };
  }
  if (ratio <= 2.5) {
    return {
      approvalDelta: -3, debtDelta: Math.round((billions - real) * 0.6),
      headline: `Critics warn $${billions}B space budget will balloon the deficit`,
      flavor: "Aggressive program — adds to the debt and rattles fiscal hawks.",
      band: "high",
    };
  }
  // boondoggle
  const debtDelta = Math.round((billions - real) * 0.8);
  return {
    approvalDelta: -7, debtDelta,
    headline: `Congress revolts over $${billions}B space boondoggle — markets jittery`,
    flavor: `A program ${ratio.toFixed(1)}× larger than realistic. Adds ~$${debtDelta}B/yr to debt, tanks support.`,
    band: "boondoggle",
  };
}

export const SPACE_BUDGET_SETUP_KEY = (cid: string) => `space_budget_setup_${cid}`;
