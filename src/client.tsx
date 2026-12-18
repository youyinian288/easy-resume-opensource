import { RouterProvider } from "@tanstack/react-router";
import { StartClient } from "@tanstack/react-start/client";
import { StrictMode, startTransition } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { getRouter } from "./router";
import { ensureSeoDataForPathname } from "./config/seo-loaders";
import { loadAvailableLocale } from "./i18n/messages";
import { getPreferredAppLocale } from "./i18n/runtime";

const initialLocale = getPreferredAppLocale(window.location.pathname);

void Promise.all([
  loadAvailableLocale(initialLocale),
  ensureSeoDataForPathname(window.location.pathname),
]).then(() => {
  startTransition(() => {
    const offlineRoot = document.getElementById("offline-root");
    if (offlineRoot) {
      // The cached shell can launch at any URL, so match the actual location on
      // the client instead of hydrating the build-time route's markup.
      createRoot(offlineRoot).render(
        <StrictMode>
          <RouterProvider router={getRouter()} />
        </StrictMode>,
      );
      return;
    }

    hydrateRoot(document, <StrictMode><StartClient /></StrictMode>);
  });
});
