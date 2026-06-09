import { useEffect } from "react";
import { useIsPremium } from "@/hooks/useIsPremium";

/** Toggles a global `.premium-skin` class on <html> for gold UI accents. */
export const PremiumSkin = () => {
  const { isPremium } = useIsPremium();
  useEffect(() => {
    const r = document.documentElement;
    if (isPremium) r.classList.add("premium-skin");
    else r.classList.remove("premium-skin");
    return () => r.classList.remove("premium-skin");
  }, [isPremium]);
  return null;
};
