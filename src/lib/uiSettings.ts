import { useEffect, useState, useCallback } from "react";

const KEY = "ui_highlight_settings_v1";

export type HighlightSettings = {
  enabled: boolean;
  color: string; // hsl triplet e.g. "45 95% 55%"
};

const DEFAULT: HighlightSettings = { enabled: true, color: "45 95% 55%" };

function read(): HighlightSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    return { ...DEFAULT, ...JSON.parse(raw) };
  } catch { return DEFAULT; }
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
  { name: "Gold (Default)", value: "45 95% 55%" },
  { name: "Patriot Red", value: "0 75% 50%" },
  { name: "Navy Blue", value: "220 85% 50%" },
  { name: "Emerald", value: "150 70% 45%" },
  { name: "Violet", value: "270 80% 60%" },
  { name: "Cyan", value: "190 90% 50%" },
  { name: "Rose", value: "340 85% 60%" },
  { name: "Amber", value: "30 95% 55%" },
];
