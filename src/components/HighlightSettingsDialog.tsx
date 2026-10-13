import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useHighlightSettings, HIGHLIGHT_PRESETS, ADMIN_HIGHLIGHT_PRESETS } from "@/lib/uiSettings";
import { useIsUltimate } from "@/hooks/useIsUltimate";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { Lock, Shield } from "lucide-react";
import { UltimateTag } from "./UltimateTag";

export const HighlightSettingsDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { settings, save } = useHighlightSettings();
  const { isUltimate } = useIsUltimate();
  const { realAdmin } = useIsAdmin();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="serif text-2xl">UI Settings</DialogTitle>
          <DialogDescription>Tune how the action buttons feel.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          <div className="flex items-center justify-between gap-4 border-b pb-4">
            <label htmlFor="vibrant-animations" className="font-semibold text-sm">Vibrant Animations</label>
            <Switch id="vibrant-animations" checked={settings.animationsEnabled} onCheckedChange={(v) => save({ animationsEnabled: v })} />
          </div>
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
                <div className="text-xs text-muted-foreground">Applies to every Ultimate-themed gradient.</div>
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

          {realAdmin && (
            <div className="p-3 rounded-md border-2 border-dashed border-[hsl(180_100%_50%)] bg-gradient-to-br from-[hsl(260_60%_8%)] to-[hsl(220_60%_10%)] text-white relative overflow-hidden">
              <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ background: "conic-gradient(from 0deg, hsl(180 100% 50% / 0.3), hsl(320 100% 60% / 0.3), hsl(85 100% 55% / 0.3), hsl(180 100% 50% / 0.3))" }} />
              <div className="relative">
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="w-4 h-4 text-[hsl(180_100%_60%)]" />
                  <div>
                    <div className="font-bold text-sm tracking-wider">ADMIN · CLASSIFIED PALETTES</div>
                    <div className="text-[10px] text-white/60">Secret colors. Just for you.</div>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {ADMIN_HIGHLIGHT_PRESETS.map((p) => {
                    const active = settings.color === p.value;
                    return (
                      <button
                        key={p.value}
                        onClick={() => save({ color: p.value })}
                        className={`relative aspect-square rounded-md border-2 transition-all ${active ? "border-white scale-105 shadow-[0_0_20px_-4px_currentColor]" : "border-white/20 hover:border-white/60"}`}
                        style={{ background: `hsl(${p.value})`, color: `hsl(${p.value})` }}
                        title={p.name}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
