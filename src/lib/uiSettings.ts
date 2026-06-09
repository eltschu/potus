import { useEffect, useState, useCallback } from "react";

const KEY = "ui_highlight_settings_v1";

export type HighlightSettings = {
  enabled: boolean;
  color: string; // hsl triplet e.g. "45 95% 55%"
  colorSecondary?: string; // for gradients (ultimate)
};

const DEFAULT: HighlightSettings = { enabled: true, color: "45 95% 55%" };

function read(): HighlightSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    return { ...DEFAULT, ...JSON.parse(raw) };
  } catch { return DEFAULT; }
}

function applyToRoot(s: HighlightSettings) {
  if (typeof document === "undefined") return;
  const r = document.documentElement;
  r.style.setProperty("--ui-accent", s.color);
  r.style.setProperty("--ui-accent-2", s.colorSecondary || s.color);
}

export function useHighlightSettings() {
  const [settings, setSettings] = useState<HighlightSettings>(read);

  useEffect(() => {
    applyToRoot(settings);
  }, [settings]);

  useEffect(() => {
    const onStorage = () => {
      const next = read();
      setSettings(next);
      applyToRoot(next);
    };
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
    applyToRoot(merged);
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

// Admin-only secret colors
export const ADMIN_HIGHLIGHT_PRESETS = [
  { name: "Hologram", value: "180 100% 60%" },
  { name: "Plasma Pink", value: "320 100% 60%" },
  { name: "Toxic Lime", value: "85 100% 55%" },
  { name: "Blood Orange", value: "15 100% 55%" },
  { name: "Royal Aurora", value: "260 100% 65%" },
];
