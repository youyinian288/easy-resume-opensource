import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  detectLocaleFromHeaders,
  getPreferredLocale,
} from "@/i18n/localeConfig";

function redirectToPreferredLocale(request: Request) {
  const url = new URL(request.url);
  const locale = detectLocaleFromHeaders(
    request.headers.get("cookie"),
    request.headers.get("accept-language"),
  );
  return new Response(null, {
    status: 302,
    headers: {
      Location: `/${locale}${url.search}`,
      Vary: "Accept-Language, Cookie",
      "Cache-Control": "private, no-store",
    },
  });
}

export const Route = createFileRoute("/")({
  server: {
    handlers: {
      GET: ({ request }) => redirectToPreferredLocale(request),
      HEAD: ({ request }) => redirectToPreferredLocale(request),
    },
  },
  beforeLoad: ({ location }) => {
    const locale = getPreferredLocale(location.pathname);
    throw redirect({ to: "/$locale", params: { locale } });
  },
});
