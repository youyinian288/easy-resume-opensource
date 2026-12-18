import { useEffect } from "react";
import { getCloudApiConfig } from "@/lib/cloud/config";
import { useAuthStore } from "@/store/useAuthStore";
import { syncAllResumesWithCloud } from "@/utils/cloudResumeSync";

const CLOUD_SYNC_THROTTLE_MS = 30_000;
let lastCloudSyncAttemptAt = 0;

export const useCloudResumeSync = () => {
  const userId = useAuthStore((state) => state.session?.user?.id ?? null);

  useEffect(() => {
    if (!userId || !getCloudApiConfig()) return;

    const triggerSync = (force = false) => {
      const now = Date.now();
      if (!force && now - lastCloudSyncAttemptAt < CLOUD_SYNC_THROTTLE_MS) {
        return;
      }
      lastCloudSyncAttemptAt = now;
      void syncAllResumesWithCloud().catch((error) => {
        console.warn("[cloud-sync] Background sync failed:", error);
      });
    };

    triggerSync(true);

    const handleOnline = () => triggerSync(true);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        triggerSync(false);
      }
    };

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [userId]);
};
