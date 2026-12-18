import {
  createRootRoute,
  HeadContent,
  Outlet,
  redirect,
  Scripts,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { NextIntlClientProvider } from "@/i18n/compat/client";
import { createTranslator } from "@/i18n/compat/utils";
import { useEffect, useState } from "react";
import { Providers } from "@/app/providers";
import {
  getLocaleFromPathname,
  getPreferredAppLocale,
  getPreferredLocale,
  isSupportedAppLocale,
} from "@/i18n/runtime";
import {
  getCachedLocaleMessages,
  loadAvailableLocale,
} from "@/i18n/messages";
import { LOCALE_CHANGE_EVENT } from "@/hooks/useLocaleSwitch";
import { fallbackLocale, type AppLocale, type PublicLocale } from "@/i18n/config";
import { resolvePublicLink } from "@/config/seo-route-map";
import { toHtmlLang } from "@/lib/utils";
import { ReactGrab } from "@/components/dev/ReactGrab";
import { BRAND, HAS_IOS_APP_STORE, IOS_APP_STORE_ID, brandName } from "@/config/brand";

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    const preferredLocale = getPreferredAppLocale(location.pathname);
    const locale = await loadAvailableLocale(preferredLocale);
    if (locale !== preferredLocale && getLocaleFromPathname(location.pathname)) {
      throw redirect({ to: "/$locale", params: { locale }, replace: true });
    }
    return { locale };
  },
  head: ({ match }) => {
    const locale = match.context?.locale ?? fallbackLocale;
    return {
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        { name: "theme-color", content: BRAND.themeColor },
        ...(HAS_IOS_APP_STORE && IOS_APP_STORE_ID
          ? [
              {
                name: "apple-itunes-app",
                content: `app-id=${IOS_APP_STORE_ID}`,
              },
            ]
          : []),
        { title: brandName(locale) },
      ],
    };
  },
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

  const [appLocale, setAppLocale] = useState<AppLocale>(
    () => landingLocale ?? fallbackLocale
  );
  const locale = landingLocale ?? appLocale;

  useEffect(() => {
    if (!import.meta.env.PROD || !window.isSecureContext || !("serviceWorker" in navigator)) {
      return;
    }
    let idleId: number | null = null;
    let timerId: number | null = null;
    const registerNow = () => {
      void navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.warn("Failed to enable offline access:", error);
      });
    };
    const scheduleRegister = () => {
      // Wait for browser idle after load so SW install never competes with
      // landing paint or initial hydration while still activating quickly.
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(registerNow, { timeout: 1500 });
      } else {
        timerId = window.setTimeout(registerNow, 300);
      }
    };
    if (document.readyState === "complete") {
      scheduleRegister();
    } else {
      window.addEventListener("load", scheduleRegister, { once: true });
    }
    return () => {
      window.removeEventListener("load", scheduleRegister);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const preferredLocale = landingLocale ?? getPreferredAppLocale(pathname);
    void loadAvailableLocale(preferredLocale).then((resolved) => {
      if (cancelled || preferredLocale !== (landingLocale ?? getPreferredAppLocale(pathname))) {
        return;
      }
      setAppLocale(resolved);
      if (resolved === preferredLocale) {
        document.cookie = `NEXT_LOCALE=${resolved}; path=/; max-age=31536000; SameSite=Lax`;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [landingLocale, pathname]);

  useEffect(() => {
    const handleLocaleChange = (e: Event) => {
      const customEvent = e as CustomEvent<AppLocale>;
      const nextLocale = customEvent.detail;
      if (nextLocale && isSupportedAppLocale(nextLocale) && getCachedLocaleMessages(nextLocale)) {
        setAppLocale(nextLocale);
      }
    };
    window.addEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    return () => {
      window.removeEventListener(LOCALE_CHANGE_EVENT, handleLocaleChange);
    };
  }, []);

  const messages =
    getCachedLocaleMessages(locale) ??
    (locale === "zh-hant" ? getCachedLocaleMessages("zh") : undefined) ??
    getCachedLocaleMessages("en") ??
    {};
  const fallbackMessages =
    locale === "zh-hant"
      ? getCachedLocaleMessages("zh")
      : locale === "zh" || locale === "en"
        ? undefined
        : getCachedLocaleMessages("en");

  useEffect(() => {
    if (typeof navigator === "undefined" || !("modelContext" in navigator)) {
      return;
    }
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    void import("@/lib/webMcp")
      .then((mod) => {
        if (!cancelled) {
          cleanup = mod.registerEasyResumeWebMcpTools();
        }
      })
      .catch(() => {
        // WebMCP is progressive enhancement only
      });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    if (isOffline) {
      document.documentElement.lang = toHtmlLang(locale);
    }
    if (isOffline || pathname.startsWith("/app/")) {
      document.title = brandName(locale);
    }
  }, [isOffline, locale, pathname]);

  const content = (
    <NextIntlClientProvider
      locale={locale}
      messages={messages}
      fallbackMessages={fallbackMessages}
      timeZone="Asia/Shanghai"
    >
      <Providers loadAppProviders={!isLandingPage}>
        <ReactGrab />
        <Outlet />
      </Providers>
    </NextIntlClientProvider>
  );

  if (isOffline) return content;

  return (
    <html lang={toHtmlLang(locale)} className="light" suppressHydrationWarning>
      <head>
        <HeadContent />
        <link
          rel="manifest"
          href={
            locale === "zh" || locale === "zh-hant"
              ? "/manifest-zh.webmanifest"
              : "/manifest.webmanifest"
          }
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

const NOT_FOUND_FALLBACK = {
  notFound: {
    title: "Page not found",
    description:
      "The page you are looking for may have moved. Head back home or browse all 17 free resume templates.",
    home: "Back to Home",
    templates: "Browse Templates",
  },
};

function resolveNotFoundTemplatesHref(locale: PublicLocale): string {
  if (locale === "de") return "/de/templates/de-lebenslauf";
  if (locale === "fr") return "/fr/templates/fr-cv";
  if (locale === "zh-hant") return "/zh-hant/templates/classic";
  return resolvePublicLink(locale, "/templates");
}

export function RootNotFound() {
  const pathname = useRouterState({
    select: (state) => (state.resolvedLocation ?? state.location).pathname,
  });
  const locale = getPreferredLocale(pathname);
  const messages = getCachedLocaleMessages(locale) ?? {};
  const fallbackMessages =
    (locale === "zh-hant"
      ? getCachedLocaleMessages("zh")
      : getCachedLocaleMessages("en")) ?? NOT_FOUND_FALLBACK;
  const t = createTranslator(messages, "notFound", fallbackMessages, locale);
  const templatesHref = resolveNotFoundTemplatesHref(locale);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "16px",
        padding: "0 24px",
        textAlign: "center",
        background: "#f8f7f3",
        color: "#1b1b18",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <p
        style={{
          fontSize: "14px",
          fontWeight: 500,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "#666664",
          margin: 0,
        }}
      >
        404
      </p>
      <h1 style={{ fontSize: "24px", fontWeight: 600, margin: 0 }}>
        {t("title")}
      </h1>
      <p
        style={{
          maxWidth: "28rem",
          fontSize: "14px",
          color: "#666664",
          margin: 0,
          lineHeight: 1.6,
        }}
      >
        {t("description")}
      </p>
      <div
        style={{
          marginTop: "8px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
        }}
      >
        <a
          href={`/${locale}`}
          style={{
            display: "inline-flex",
            height: "40px",
            alignItems: "center",
            borderRadius: "6px",
            background: "#1b1b18",
            padding: "0 20px",
            fontSize: "14px",
            fontWeight: 500,
            color: "#f8f7f3",
            textDecoration: "none",
          }}
        >
          {t("home")}
        </a>
        <a
          href={templatesHref}
          style={{
            display: "inline-flex",
            height: "40px",
            alignItems: "center",
            borderRadius: "6px",
            border: "1px solid #e4e1d8",
            padding: "0 20px",
            fontSize: "14px",
            fontWeight: 500,
            color: "#1b1b18",
            textDecoration: "none",
          }}
        >
          {t("templates")}
        </a>
      </div>
    </main>
  );
}
