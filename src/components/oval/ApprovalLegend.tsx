import { APPROVAL_BANDS } from "@/lib/approval-map";

export const ApprovalLegend = () => <div className="flex justify-center flex-wrap gap-3 pt-3 text-xs text-muted-foreground">
  {APPROVAL_BANDS.map(({ key, label }) => <span key={key} className="flex items-center gap-1.5"><i className={`approval-swatch approval-${key}`} />{label}</span>)}
</div>;