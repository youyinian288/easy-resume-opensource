import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import appCss from "../styles/app.css?url";
import landingCss from "@/styles/landing.css?url";
import { NextIntlClientProvider } from "@/i18n/LocaleProvider";
import { useEffect, useState } from "react";
import zhMessages from "@/i18n/locales/zh.json";
import enMessages from "@/i18n/locales/en.json";
import { Providers } from "@/features/shell/AppProviders";
import { getLocaleFromPathname, getPreferredLocale } from "@/i18n/localeConfig";
import { LOCALE_CHANGE_EVENT } from "@/features/i18n/useLocaleSwitch";
import type { Locale } from "@/i18n/localeConfig";
import { DevInspector } from "@/features/shell/DevInspector";
import { BRAND, brandName } from "@/config/brand";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      { name: "theme-color", content: BRAND.themeColor },
      { title: BRAND.name.en },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      // Keep landing styles ready before client-side navigation renders the page.
      {
        rel: "stylesheet",
        href: landingCss,
      },
    ],
  }),
  component: RootComponent,
  notFoundComponent: RootNotFound,
});

function RootComponent() {
  const isShell = useRouter().isShell();
  const isOffline = typeof document !== "undefined" && document.getElementById("offline-root") !== null;
  // Follow the resolved location so the landing theme only changes after the
  // outlet has actually left the landing page, not while the next route loads.
  const pathname = useRouterState({
    select: (state) => (state.resolvedLocation ?? state.location).pathname,
  });
  const landingLocale = getLocaleFromPathname(pathname);
  const isLandingPage = landingLocale !== null;
  const forceLight = isLandingPage;

  const [locale, setLocale] = useState<Locale>(() => getPreferredLocale(pathname));

  useEffect(() => {
    if (!import.meta.env.PROD || !window.isSecureContext || !("serviceWorker" in navigator)) {
      return;
    }
    const register = () => {
      void navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.warn("Failed to enable offline access:", error);
      });
    };
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  useEffect(() => {
    const nextFromPath = getLocaleFromPathname(pathname);
    if (nextFromPath && nextFromPath !== locale) {
      setLocale(nextFromPath);
    }
  }, [pathname, locale]);

  useEffect(() => {
    const handleLocaleChange = (e: Event) => {
      const customEvent = e as CustomEvent<Locale>;
      if (customEvent.detail && (customEvent.detail === "zh" || customEvent.detail === "en")) {
        setLocale(customEvent.detail);
      }
    };
    window.addEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    return () => {
      window.removeEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    };
  }, []);

  const messages = locale === "en" ? enMessages : zhMessages;

  useEffect(() => {
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  }, [locale]);

  useEffect(() => {
    if (isOffline) {
      document.documentElement.lang = locale;
    }
    if (isOffline || pathname.startsWith("/app/")) {
      document.title = brandName(locale);
    }
  }, [isOffline, locale, pathname]);

  const content = (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Shanghai">
      <Providers forcedTheme={forceLight ? "light" : undefined}>
        <DevInspector />
        <Outlet />
      </Providers>
    </NextIntlClientProvider>
  );

  if (isOffline) return content;

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <HeadContent />
        <link
          rel="manifest"
          href={locale === "zh" ? "/manifest-zh.webmanifest" : "/manifest.webmanifest"}
        />
        <link rel="icon" href="/favicon.ico?v=3" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* 48 px derivative: the 512 px /icon.png stays for the manifest only,
            so a first visit does not download 171 KB for the tab icon. */}
        <link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png" />
      </head>
      <body>
        {isShell ? <div id="offline-root" /> : content}
        <Scripts />
      </body>
    </html>
  );
}

export function RootNotFound() {
  const pathname = useRouterState({
    select: (state) => (state.resolvedLocation ?? state.location).pathname,
  });
  const locale = getPreferredLocale(pathname);
  const isEn = locale === "en";

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-medium tracking-widest uppercase text-muted-foreground">
        404
      </p>
      <h1 className="text-2xl font-semibold">
        {isEn ? "Page not found" : "页面不存在"}
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        {isEn
          ? "The page you are looking for may have moved. Head back home or browse all 9 free resume templates."
          : "你访问的页面可能已移动，可以返回首页或直接浏览全部 9 套免费简历模板。"}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <a
          href={`/${locale}`}
          className="inline-flex h-10 items-center rounded-md bg-foreground px-5 text-sm font-medium text-background"
        >
          {isEn ? "Back to Home" : "返回首页"}
        </a>
        <a
          href={`/${locale}/templates`}
          className="inline-flex h-10 items-center rounded-md border border-border px-5 text-sm font-medium text-foreground"
        >
          {isEn ? "Browse Templates" : "浏览简历模板"}
        </a>
      </div>
    </main>
  );
}
