import { useEffect } from "react";
import { useHighlightSettings } from "@/lib/uiSettings";

/** Motion is independent of subscription highlights and follows system accessibility settings. */
export const MotionSettings = () => {
  const { settings } = useHighlightSettings();

  useEffect(() => {
    const root = document.documentElement;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      const enabled = settings.animationsEnabled && !preference.matches;
      root.classList.toggle("vibrant-motion", enabled);
      root.classList.toggle("motion-off", !enabled);
    };
    apply();
    preference.addEventListener("change", apply);
    return () => {
      preference.removeEventListener("change", apply);
      root.classList.remove("vibrant-motion", "motion-off");
    };
  }, [settings.animationsEnabled]);

  return null;
};