import { useEffect } from "react";
import { useIsPremium } from "@/hooks/useIsPremium";
import { useIsUltimate } from "@/hooks/useIsUltimate";
import { useIsAdmin } from "@/hooks/useIsAdmin";

/** Toggles a global `.premium-skin` / `.ultimate-skin` / `.admin-skin` class on <html>. */
export const PremiumSkin = () => {
  const { isPremium } = useIsPremium();
  const { isUltimate } = useIsUltimate();
  const { realAdmin } = useIsAdmin();
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("premium-skin", isPremium && !isUltimate);
    r.classList.toggle("ultimate-skin", isUltimate);
    r.classList.toggle("admin-skin", !!realAdmin);
    return () => {
      r.classList.remove("premium-skin");
      r.classList.remove("ultimate-skin");
      r.classList.remove("admin-skin");
    };
  }, [isPremium, isUltimate, realAdmin]);
  return null;
};
