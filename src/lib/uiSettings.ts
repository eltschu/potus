import { useEffect, useState, useCallback } from "react";

const KEY = "ui_highlight_settings_v1";

export type HighlightSettings = {
  enabled: boolean;
  animationsEnabled: boolean;
  color: string; // hsl triplet e.g. "45 95% 55%"
  colorSecondary?: string; // for gradients (ultimate)
};

// Ultimate default = purple/violet. Premium is forced to gold regardless of saved value.
export const DEFAULT_HIGHLIGHTS: HighlightSettings = { enabled: true, animationsEnabled: true, color: "270 80% 65%", colorSecondary: "220 85% 55%" };
export const PREMIUM_GOLD: HighlightSettings = { enabled: true, animationsEnabled: true, color: "45 95% 55%", colorSecondary: "42 90% 50%" };

function read(): HighlightSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_HIGHLIGHTS;
    return { ...DEFAULT_HIGHLIGHTS, ...JSON.parse(raw) };
  } catch { return DEFAULT_HIGHLIGHTS; }
}

export function useHighlightSettings() {
  const [settings, setSettings] = useState<HighlightSettings>(read);

  useEffect(() => {
    const onStorage = () => setSettings(read());
    window.addEventListener("storage", onStorage);
    window.addEventListener("ui-settings-changed", onStorage as any);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("ui-settings-changed", onStorage as any);
    };
  }, []);

  const save = useCallback((next: Partial<HighlightSettings>) => {
    const merged = { ...read(), ...next };
    localStorage.setItem(KEY, JSON.stringify(merged));
    setSettings(merged);
    window.dispatchEvent(new Event("ui-settings-changed"));
  }, []);

  return { settings, save };
}

export const HIGHLIGHT_PRESETS = [
  { name: "Violet (Default)", value: "270 80% 60%" },
  { name: "Patriot Red", value: "0 75% 50%" },
  { name: "Navy Blue", value: "220 85% 50%" },
  { name: "Emerald", value: "150 70% 45%" },
  { name: "Gold", value: "45 95% 55%" },
  { name: "Cyan", value: "190 90% 50%" },
  { name: "Rose", value: "340 85% 60%" },
  { name: "Amber", value: "30 95% 55%" },
];

// Admin-only secret colors
export const ADMIN_HIGHLIGHT_PRESETS = [
  { name: "Hologram", value: "180 100% 60%" },
  { name: "Plasma Pink", value: "320 100% 60%" },
  { name: "Toxic Lime", value: "85 100% 55%" },
  { name: "Blood Orange", value: "15 100% 55%" },
  { name: "Royal Aurora", value: "260 100% 65%" },
];
