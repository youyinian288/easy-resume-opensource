import { useCallback, useMemo } from "react";
import { useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useLocale } from "@/i18n/LocaleProvider";
import { locales, localeNames, type Locale } from "@/i18n/localeConfig";
import { getAvailableLocales } from "@/i18n/locale-availability";
import { getLocaleFromPathname, replacePathLocale } from "@/i18n/localeConfig";

export const LOCALE_CHANGE_EVENT = "app:locale-change";

export function dispatchLocaleChange(nextLocale: Locale): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<Locale>(LOCALE_CHANGE_EVENT, { detail: nextLocale })
  );
}

export function useLocaleSwitch() {
  const currentLocale = useLocale();
  const navigate = useNavigate();
  const router = useRouter();
  const pathname = useLocation({
    select: (loc) => loc.pathname,
  });

  const supportedForPath = useMemo(
    () => getAvailableLocales(pathname),
    [pathname]
  );

  const isLocaleAvailable = useCallback(
    (target: Locale) => supportedForPath.includes(target),
    [supportedForPath]
  );

  const switchLocale = useCallback(
    (target: Locale) => {
      if (typeof document !== "undefined") {
        document.cookie = `NEXT_LOCALE=${target}; path=/; max-age=31536000; SameSite=Lax`;
      }

      dispatchLocaleChange(target);

      const pathLocale = getLocaleFromPathname(pathname);
      if (!pathLocale) {
        router.invalidate();
        return;
      }

      if (!isLocaleAvailable(target)) {
        navigate({ to: "/$locale", params: { locale: target } });
        return;
      }

      navigate({ to: replacePathLocale(pathname, target) as any });
    },
    [navigate, pathname, router, isLocaleAvailable]
  );

  const toggleLocale = useCallback(() => {
    switchLocale(currentLocale === "zh" ? "en" : "zh");
  }, [currentLocale, switchLocale]);

  return {
    locale: currentLocale,
    locales,
    localeNames,
    availableLocales: supportedForPath,
    isLocaleAvailable,
    switchLocale,
    toggleLocale,
  };
}
