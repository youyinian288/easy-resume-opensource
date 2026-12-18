import { useCallback, useMemo, useRef } from "react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import {
  appLocales,
  appLocaleNames,
  locales,
  localeNames,
  publicLocales,
  toCoreLocale,
  type AppLocale,
  type Locale,
  type PublicLocale,
} from "@/i18n/config";
import { getAvailableLocales } from "@/i18n/locale-availability";
import { ensureLocaleWithFallback } from "@/i18n/messages";
import {
  getLocaleFromPathname,
  isSupportedPublicLocale,
  replacePathLocale,
} from "@/i18n/runtime";
import { useLocation, useNavigate, useRouter } from "@tanstack/react-router";

export const LOCALE_CHANGE_EVENT = "app:locale-change";

export function dispatchLocaleChange(nextLocale: AppLocale) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<AppLocale>(LOCALE_CHANGE_EVENT, { detail: nextLocale })
    );
  }
}

/**
 * 统一的国际化语言切换 Hook
 * - 公开 SEO 页面（/$locale/*）支持 zh/zh-hant/en/ja/de/fr，按 seo-routes.json 路由发布情况回退到对应语言首页
 * - 工作台/仪表盘（/app/*）支持 zh/zh-hant/en/ja/de/fr 六语实时切换并同步 Cookie
 */
export function useLocaleSwitch() {
  const locale = useLocale();
  const t = useTranslations("dashboard.settings.language");
  const navigate = useNavigate();
  const router = useRouter();
  const switchRequest = useRef(0);
  const pathname = useLocation({
    select: (location) => location.pathname,
  });

  const isPublicPath = useMemo(
    () => getLocaleFromPathname(pathname) !== null,
    [pathname]
  );

  const availableLocales = useMemo(
    () => getAvailableLocales(pathname),
    [pathname]
  );

  const isLocaleAvailable = useCallback(
    (nextLocale: AppLocale) =>
      isSupportedPublicLocale(nextLocale)
        ? availableLocales.includes(nextLocale)
        : false,
    [availableLocales]
  );

  const switchLocale = useCallback(
    async (nextLocale: AppLocale) => {
      const request = ++switchRequest.current;
      try {
        await ensureLocaleWithFallback(nextLocale);
      } catch {
        if (request === switchRequest.current && router.state.location.pathname === pathname) {
          toast.error(t("loadError"));
        }
        return;
      }
      if (request !== switchRequest.current || router.state.location.pathname !== pathname) {
        return;
      }

      if (typeof document !== "undefined") {
        document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
      }

      dispatchLocaleChange(nextLocale);

      const currentPathLocale = getLocaleFromPathname(pathname);
      if (!currentPathLocale) {
        router.invalidate();
        return;
      }

      if (!isSupportedPublicLocale(nextLocale)) {
        navigate({ to: "/app/dashboard/resumes" });
        return;
      }

      if (!availableLocales.includes(nextLocale)) {
        navigate({ to: "/$locale", params: { locale: nextLocale } });
        return;
      }

      navigate({ to: replacePathLocale(pathname, nextLocale) as any });
    },
    [navigate, pathname, router, availableLocales, t]
  );

  const toggleLocale = useCallback(() => {
    const nextLocale: Locale = toCoreLocale(locale) === "zh" ? "en" : "zh";
    switchLocale(nextLocale);
  }, [locale, switchLocale]);

  return {
    locale,
    locales,
    localeNames,
    appLocales,
    appLocaleNames,
    publicLocales: publicLocales as readonly PublicLocale[],
    isPublicPath,
    availableLocales,
    isLocaleAvailable,
    switchLocale,
    toggleLocale,
  };
}
