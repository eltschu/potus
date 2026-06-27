// Centralized party color palette. Used by election map, congress charts,
// stats ribbons, etc. Keys match the strings stored on campaigns.party.
export const PARTY_COLORS: Record<string, { primary: string; light: string; dark: string; text: string }> = {
  Democratic:               { primary: "#2563eb", light: "#93c5fd", dark: "#1e3a8a", text: "#dbeafe" },
  "Democratic-Republican":  { primary: "#15803d", light: "#86efac", dark: "#14532d", text: "#dcfce7" },
  Republican:               { primary: "#dc2626", light: "#fca5a5", dark: "#7f1d1d", text: "#fee2e2" },
  Independent:              { primary: "#6b7280", light: "#d1d5db", dark: "#374151", text: "#f3f4f6" },
  Libertarian:              { primary: "#facc15", light: "#fde68a", dark: "#854d0e", text: "#fefce8" },
  Green:                    { primary: "#16a34a", light: "#86efac", dark: "#14532d", text: "#dcfce7" },
  Forward:                  { primary: "#7c3aed", light: "#c4b5fd", dark: "#4c1d95", text: "#ede9fe" },
  Constitution:             { primary: "#b45309", light: "#fcd34d", dark: "#78350f", text: "#fef3c7" },
  Socialist:                { primary: "#be123c", light: "#fda4af", dark: "#881337", text: "#ffe4e6" },
  // UK parties (carry over)
  Labour:                   { primary: "#dc2626", light: "#fca5a5", dark: "#7f1d1d", text: "#fee2e2" },
  Conservative:             { primary: "#2563eb", light: "#93c5fd", dark: "#1e3a8a", text: "#dbeafe" },
  "Liberal Democrat":       { primary: "#f59e0b", light: "#fcd34d", dark: "#78350f", text: "#fef3c7" },
  "Reform UK":              { primary: "#06b6d4", light: "#67e8f9", dark: "#155e75", text: "#cffafe" },
  SNP:                      { primary: "#fde047", light: "#fef08a", dark: "#854d0e", text: "#fefce8" },
};

export const partyColor = (party?: string) =>
  (party && PARTY_COLORS[party]) || PARTY_COLORS.Independent;

// Pick a contrasting opponent color from the major rival.
export const opponentColor = (party?: string) => {
  if (party === "Democratic") return PARTY_COLORS.Republican;
  if (party === "Republican") return PARTY_COLORS.Democratic;
  if (party === "Labour") return PARTY_COLORS.Conservative;
  if (party === "Conservative") return PARTY_COLORS.Labour;
  return PARTY_COLORS.Republican;
};
