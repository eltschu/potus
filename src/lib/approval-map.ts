export function approvalValue(data: Record<string, number>, code: string, name: string, fallback?: number): number | undefined {
  const value = data?.[code] ?? data?.[name] ?? fallback;
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : undefined;
}

export const APPROVAL_BANDS = [
  { key: "very-low", below: 20, label: "<20%" },
  { key: "low", below: 35, label: "20–34%" },
  { key: "weak", below: 45, label: "35–44%" },
  { key: "mixed", below: 55, label: "45–54%" },
  { key: "strong", below: 65, label: "55–64%" },
  { key: "high", below: 80, label: "65–79%" },
  { key: "very-high", below: Infinity, label: "80%+" },
] as const;

export function approvalFill(value?: number): string {
  if (value === undefined) return "hsl(var(--muted))";
  const band = APPROVAL_BANDS.find(b => value < b.below) ?? APPROVAL_BANDS[6];
  return `hsl(var(--approval-${band.key}))`;
}