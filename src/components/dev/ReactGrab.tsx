import { useEffect } from "react";

export function ReactGrab() {
  useEffect(() => {
    if (import.meta.env.DEV) {
      // Template snapshots are captured from the dev server; keep the
      // react-grab overlay out of the generated thumbnails.
      if (new URLSearchParams(window.location.search).get("snapshot") === "1") {
        return;
      }
      void import("react-grab");
    }
  }, []);

  return null;
}
