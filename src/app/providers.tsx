import { lazy, Suspense, useEffect } from "react";

const AppProviders = lazy(() => import("./app-providers"));

export function Providers({
  children,
  loadAppProviders = true,
}: {
  children: React.ReactNode;
  loadAppProviders?: boolean;
}) {
  useEffect(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.classList.add("light");
    document.documentElement.style.colorScheme = "light";
  }, []);

  return (
    <>
      {/*
        Keep `children` in a stable fiber slot. Wrapping it conditionally would
        remount the whole route tree (and suspend it to a blank fallback) when
        leaving the landing page.
      */}
      {children}
      {loadAppProviders ? (
        <Suspense fallback={null}>
          <AppProviders />
        </Suspense>
      ) : null}
    </>
  );
}
