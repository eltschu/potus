export const ApprovalLegend = () => <div className="flex justify-center flex-wrap gap-3 pt-3 text-xs text-muted-foreground">
  {[["low", "<30%"], ["weak", "30–44%"], ["mixed", "45–59%"], ["strong", "60–74%"], ["high", "75%+"]].map(([band, label]) => <span key={band} className="flex items-center gap-1.5"><i className={`approval-swatch approval-${band}`} />{label}</span>)}
</div>;