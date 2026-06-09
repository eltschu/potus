import { useEffect, useState, useCallback } from "react";

export type ViewMode = "admin" | "ultimate" | "premium" | "regular";
const KEY = "potus.viewMode";

const read = (): ViewMode => {
  if (typeof window === "undefined") return "admin";
  const v = localStorage.getItem(KEY);
  return v === "ultimate" || v === "premium" || v === "regular" ? v : "admin";
};

const listeners = new Set<() => void>();

export function useViewMode() {
  const [mode, setModeState] = useState<ViewMode>(read);

  useEffect(() => {
    const fn = () => setModeState(read());
    listeners.add(fn);
    window.addEventListener("storage", fn);
    return () => { listeners.delete(fn); window.removeEventListener("storage", fn); };
  }, []);

  const setMode = useCallback((m: ViewMode) => {
    localStorage.setItem(KEY, m);
    listeners.forEach(fn => fn());
  }, []);

  return { mode, setMode };
}
