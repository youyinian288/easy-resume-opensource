import { useEffect, useRef } from "react";
import { useResumeStore } from "@/store/useResumeStore";
import { syncResumesFromDirectory } from "@/utils/resumeFileSync";

const FOCUS_SYNC_THROTTLE_MS = 5000;

let hasSyncedFromDirectory = false;
let activeSyncPromise: Promise<void> | null = null;
let lastSyncAt = 0;

export const useResumeDirectorySync = () => {
  const updateResumeFromFile = useResumeStore(
    (state) => state.updateResumeFromFile
  );
  const updateRef = useRef(updateResumeFromFile);
  updateRef.current = updateResumeFromFile;

  useEffect(() => {
    const runSync = (force = false) => {
      const now = Date.now();
      if (activeSyncPromise) return;
      if (!force && hasSyncedFromDirectory && now - lastSyncAt < FOCUS_SYNC_THROTTLE_MS) {
        return;
      }

      activeSyncPromise = syncResumesFromDirectory(updateRef.current)
        .then(() => {
          lastSyncAt = Date.now();
        })
        .catch((error) => {
          console.error("Error syncing resume directory:", error);
        })
        .finally(() => {
          hasSyncedFromDirectory = true;
          activeSyncPromise = null;
        });
    };

    if (!hasSyncedFromDirectory) {
      runSync(true);
    }

    const handleFocus = () => runSync(false);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        runSync(false);
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);
};
