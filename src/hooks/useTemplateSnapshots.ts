import { useEffect, useMemo } from "react";
import { DEFAULT_TEMPLATES } from "@/config";
import { TEMPLATE_SNAPSHOT_MANIFEST } from "@/generated/templateSnapshotManifest";
import {
  getTemplatePlaceholderSrc,
  getTemplateSnapshotSrc,
  getTemplateSnapshotSrcSet,
  getTemplateThumbnailSrc,
  isTemplatePreviewLocale,
} from "@/lib/templatePreview";

const PRELOAD_BATCH_SIZE = 3;

export const useTemplateSnapshots = (
  locale: string | null | undefined,
  preload = false
) => {
  const resolvedLocale = isTemplatePreviewLocale(locale) ? locale : "zh";

  const { snapshotMap, thumbnailMap, srcSetMap, placeholderMap } = useMemo(() => {
    const snapshots: Record<string, string | null> = {};
    const thumbnails: Record<string, string | null> = {};
    const srcSets: Record<string, string | undefined> = {};
    const placeholders: Record<string, string | null> = {};

    for (const template of DEFAULT_TEMPLATES) {
      snapshots[template.id] = getTemplateSnapshotSrc(
        TEMPLATE_SNAPSHOT_MANIFEST,
        resolvedLocale,
        template.id
      );
      thumbnails[template.id] = getTemplateThumbnailSrc(
        TEMPLATE_SNAPSHOT_MANIFEST,
        resolvedLocale,
        template.id
      );
      srcSets[template.id] = getTemplateSnapshotSrcSet(
        TEMPLATE_SNAPSHOT_MANIFEST,
        resolvedLocale,
        template.id
      );
      placeholders[template.id] = getTemplatePlaceholderSrc(
        TEMPLATE_SNAPSHOT_MANIFEST,
        resolvedLocale,
        template.id
      );
    }

    return {
      snapshotMap: snapshots,
      thumbnailMap: thumbnails,
      srcSetMap: srcSets,
      placeholderMap: placeholders,
    };
  }, [resolvedLocale]);

  useEffect(() => {
    if (!preload || typeof window === "undefined") return;

    const urls = Object.values(thumbnailMap).filter((src): src is string =>
      Boolean(src)
    );
    if (!urls.length) return;

    let cancelled = false;
    const preloaders: HTMLImageElement[] = [];
    let timerId: ReturnType<typeof globalThis.setTimeout> | undefined;
    let idleId: number | undefined;

    const scheduleIdle = (cb: () => void) => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(cb, { timeout: 600 });
      } else {
        timerId = globalThis.setTimeout(cb, 32);
      }
    };

    const loadBatch = (startIndex: number) => {
      if (cancelled || startIndex >= urls.length) return;
      const slice = urls.slice(startIndex, startIndex + PRELOAD_BATCH_SIZE);
      let remaining = slice.length;

      const onSettled = () => {
        remaining -= 1;
        if (remaining <= 0 && !cancelled) {
          scheduleIdle(() => loadBatch(startIndex + PRELOAD_BATCH_SIZE));
        }
      };

      for (const src of slice) {
        const image = new window.Image();
        image.decoding = "async";
        image.fetchPriority = "low";
        image.onload = onSettled;
        image.onerror = onSettled;
        image.src = src;
        preloaders.push(image);
      }
    };

    scheduleIdle(() => loadBatch(0));

    return () => {
      cancelled = true;
      if (idleId !== undefined && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        globalThis.clearTimeout(timerId);
      }
      preloaders.forEach((image) => {
        image.onload = null;
        image.onerror = null;
        image.src = "";
      });
    };
  }, [preload, thumbnailMap]);

  return {
    resolvedLocale,
    snapshotMap,
    thumbnailMap,
    srcSetMap,
    placeholderMap,
  };
};
