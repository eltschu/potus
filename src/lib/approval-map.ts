export function approvalValue(data: Record<string, number>, code: string, name: string, fallback?: number): number | undefined {
  const value = data?.[code] ?? data?.[name] ?? fallback;
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : undefined;
}

export function approvalFill(value?: number): string {
  if (value === undefined) return "hsl(var(--muted))";
  const band = value < 30 ? "low" : value < 45 ? "weak" : value < 60 ? "mixed" : value < 75 ? "strong" : "high";
  return `hsl(var(--approval-${band}))`;
}