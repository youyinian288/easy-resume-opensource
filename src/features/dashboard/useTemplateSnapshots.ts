import { useEffect, useMemo } from "react";
import { DEFAULT_TEMPLATES } from "@/config";
import { TEMPLATE_SNAPSHOT_MANIFEST } from "@/generated/templateSnapshotManifest";
import {
  getTemplatePlaceholderSrc,
  getTemplateSnapshotSrc,
  getTemplateSnapshotSrcSet,
  getTemplateThumbnailSrc,
  isTemplatePreviewLocale,
} from "@/features/dashboard/templatePreviewData";

const PRELOAD_CHUNK_SIZE = 3;

export function useTemplateSnapshots(
  locale: string | null | undefined,
  preload = false
) {
  const resolvedLocale = isTemplatePreviewLocale(locale) ? locale : "zh";

  const maps = useMemo(() => {
    const snapshotMap: Record<string, string | null> = {};
    const thumbnailMap: Record<string, string | null> = {};
    const srcSetMap: Record<string, string | undefined> = {};
    const placeholderMap: Record<string, string | null> = {};

    for (const tpl of DEFAULT_TEMPLATES) {
      snapshotMap[tpl.id] = getTemplateSnapshotSrc(
        TEMPLATE_SNAPSHOT_MANIFEST,
        resolvedLocale,
        tpl.id
      );
      thumbnailMap[tpl.id] = getTemplateThumbnailSrc(
        TEMPLATE_SNAPSHOT_MANIFEST,
        resolvedLocale,
        tpl.id
      );
      srcSetMap[tpl.id] = getTemplateSnapshotSrcSet(
        TEMPLATE_SNAPSHOT_MANIFEST,
        resolvedLocale,
        tpl.id
      );
      placeholderMap[tpl.id] = getTemplatePlaceholderSrc(
        TEMPLATE_SNAPSHOT_MANIFEST,
        resolvedLocale,
        tpl.id
      );
    }

    return { snapshotMap, thumbnailMap, srcSetMap, placeholderMap };
  }, [resolvedLocale]);

  useEffect(() => {
    if (!preload || typeof window === "undefined") {
      return;
    }

    const queue = Object.values(maps.thumbnailMap).filter(
      (url): url is string => Boolean(url)
    );
    if (queue.length === 0) {
      return;
    }

    let aborted = false;
    const allocatedImages: HTMLImageElement[] = [];
    let timeoutHandle: ReturnType<typeof globalThis.setTimeout> | undefined;
    let idleHandle: number | undefined;

    const scheduleNext = (task: () => void) => {
      if (typeof window.requestIdleCallback === "function") {
        idleHandle = window.requestIdleCallback(task, { timeout: 600 });
      } else {
        timeoutHandle = globalThis.setTimeout(task, 32);
      }
    };

    const preloadSlice = (offset: number) => {
      if (aborted || offset >= queue.length) return;
      const chunk = queue.slice(offset, offset + PRELOAD_CHUNK_SIZE);
      let pendingCount = chunk.length;

      const handleSettled = () => {
        pendingCount -= 1;
        if (pendingCount <= 0 && !aborted) {
          scheduleNext(() => preloadSlice(offset + PRELOAD_CHUNK_SIZE));
        }
      };

      for (const src of chunk) {
        const img = new window.Image();
        img.decoding = "async";
        img.fetchPriority = "low";
        img.onload = handleSettled;
        img.onerror = handleSettled;
        img.src = src;
        allocatedImages.push(img);
      }
    };

    scheduleNext(() => preloadSlice(0));

    return () => {
      aborted = true;
      if (
        idleHandle !== undefined &&
        typeof window.cancelIdleCallback === "function"
      ) {
        window.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== undefined) {
        globalThis.clearTimeout(timeoutHandle);
      }
      for (const img of allocatedImages) {
        img.onload = null;
        img.onerror = null;
        img.src = "";
      }
    };
  }, [preload, maps.thumbnailMap]);

  return {
    resolvedLocale,
    ...maps,
  };
}
