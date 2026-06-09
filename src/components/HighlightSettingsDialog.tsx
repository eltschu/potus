import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useHighlightSettings, HIGHLIGHT_PRESETS } from "@/lib/uiSettings";
import { useIsUltimate } from "@/hooks/useIsUltimate";
import { Lock } from "lucide-react";
import { UltimateTag } from "./UltimateTag";

export const HighlightSettingsDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { settings, save } = useHighlightSettings();
  const isUltimate = useIsUltimate();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="serif text-2xl">UI Settings</DialogTitle>
          <DialogDescription>Tune how the Oval Office buttons feel.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          <div className="flex items-center justify-between p-3 rounded-md border bg-card">
            <div>
              <div className="font-semibold text-sm">Button Highlights</div>
              <div className="text-xs text-muted-foreground">Glowing accent borders on action tiles.</div>
            </div>
            <Switch checked={settings.enabled} onCheckedChange={(v) => save({ enabled: v })} />
          </div>

          <div className={`p-3 rounded-md border ${isUltimate ? "bg-card" : "bg-muted/40 opacity-80"}`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="font-semibold text-sm flex items-center gap-2">
                  Highlight Color {!isUltimate && <Lock className="w-3 h-3" />}
                </div>
                <div className="text-xs text-muted-foreground">Pick your accent palette.</div>
              </div>
              {!isUltimate && <UltimateTag />}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {HIGHLIGHT_PRESETS.map((p) => {
                const active = settings.color === p.value;
                return (
                  <button
                    key={p.value}
                    disabled={!isUltimate}
                    onClick={() => save({ color: p.value })}
                    className={`relative aspect-square rounded-md border-2 transition-all ${active ? "border-foreground scale-105 shadow-lg" : "border-transparent hover:border-foreground/40"} ${!isUltimate ? "cursor-not-allowed" : ""}`}
                    style={{ background: `hsl(${p.value})` }}
                    title={p.name}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
