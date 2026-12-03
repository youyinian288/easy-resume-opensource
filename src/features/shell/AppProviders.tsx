import type React from "react";
import { lazy, Suspense, useEffect } from "react";
import { ThemeProvider } from "next-themes";

const EditorRuntimeAssets = lazy(() => import("./EditorRuntimeAssets"));

export const THEME_STORAGE_KEY = "lucky-resume-theme";
const LEGACY_THEME_STORAGE_KEY = "magic-resume-theme";

export function Providers({
  children,
  forcedTheme,
}: {
  children: React.ReactNode;
  forcedTheme?: "light";
}) {
  useEffect(() => {
    try {
      const legacyValue = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
      if (legacyValue && !window.localStorage.getItem(THEME_STORAGE_KEY)) {
        window.localStorage.setItem(THEME_STORAGE_KEY, legacyValue);
      }
      if (legacyValue) {
        window.localStorage.removeItem(LEGACY_THEME_STORAGE_KEY);
      }
    } catch {
      // Ignore blocked storage access.
    }
  }, []);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      forcedTheme={forcedTheme}
      enableSystem
      disableTransitionOnChange
      storageKey={THEME_STORAGE_KEY}
    >
      {children}
      {forcedTheme === "light" ? null : (
        <Suspense fallback={null}>
          <EditorRuntimeAssets />
        </Suspense>
      )}
    </ThemeProvider>
  );
}
