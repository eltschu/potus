import { useEffect } from "react";
import { useIsPremium } from "@/hooks/useIsPremium";
import { useIsUltimate } from "@/hooks/useIsUltimate";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useHighlightSettings, PREMIUM_GOLD } from "@/lib/uiSettings";

/** Toggles a global `.premium-skin` / `.ultimate-skin` / `.admin-skin` class on <html>,
 *  and writes the --ui-accent CSS variables according to tier + user settings.
 *  - Free users: no skin, no accent overrides.
 *  - Premium: gold skin (forced gold accent).
 *  - Ultimate: purple/custom accent from settings (can be turned off entirely).
 */
export const PremiumSkin = () => {
  const { isPremium } = useIsPremium();
  const { isUltimate } = useIsUltimate();
  const { realAdmin } = useIsAdmin();
  const { settings } = useHighlightSettings();

  useEffect(() => {
    const r = document.documentElement;
    const ultimateOn = isUltimate && settings.enabled !== false;
    const premiumOn = isPremium && !isUltimate && settings.enabled !== false;
    r.classList.toggle("premium-skin", premiumOn);
    r.classList.toggle("ultimate-skin", ultimateOn);
    r.classList.toggle("admin-skin", !!realAdmin && ultimateOn);

    if (ultimateOn) {
      r.style.setProperty("--ui-accent", settings.color);
      r.style.setProperty("--ui-accent-2", settings.colorSecondary || settings.color);
    } else if (premiumOn) {
      r.style.setProperty("--ui-accent", PREMIUM_GOLD.color);
      r.style.setProperty("--ui-accent-2", PREMIUM_GOLD.colorSecondary || PREMIUM_GOLD.color);
    } else {
      r.style.removeProperty("--ui-accent");
      r.style.removeProperty("--ui-accent-2");
    }

    return () => {
      r.classList.remove("premium-skin");
      r.classList.remove("ultimate-skin");
      r.classList.remove("admin-skin");
      r.style.removeProperty("--ui-accent");
      r.style.removeProperty("--ui-accent-2");
    };
  }, [isPremium, isUltimate, realAdmin, settings.enabled, settings.color, settings.colorSecondary]);

  return null;
};
