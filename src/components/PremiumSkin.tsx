import { useEffect } from "react";
import { useIsPremium } from "@/hooks/useIsPremium";
import { useIsUltimate } from "@/hooks/useIsUltimate";

/** Toggles a global `.premium-skin` / `.ultimate-skin` class on <html>. */
export const PremiumSkin = () => {
  const { isPremium } = useIsPremium();
  const { isUltimate } = useIsUltimate();
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("premium-skin", isPremium && !isUltimate);
    r.classList.toggle("ultimate-skin", isUltimate);
    return () => { r.classList.remove("premium-skin"); r.classList.remove("ultimate-skin"); };
  }, [isPremium, isUltimate]);
  return null;
};
