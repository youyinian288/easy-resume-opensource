import { useEffect } from "react";

export function DevInspector() {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (new URLSearchParams(window.location.search).get("snapshot") === "1") {
      return;
    }
    void import("react-grab");
  }, []);

  return null;
}
