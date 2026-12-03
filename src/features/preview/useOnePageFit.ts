import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  createResumeMeasurement,
  getPageContentHeight,
  measureResumeLayout,
  RESUME_CONTENT_SELECTOR,
  syncResumeMeasurement,
  type ResumeLayout,
} from "@/features/export/paperMetrics";
import type { ResumePageSize } from "@/types/resume";

interface UseOnePageFitOptions {
  contentRef: RefObject<HTMLDivElement>;
  content?: unknown;
  pagePadding: number;
  enabled: boolean;
  pageSize?: ResumePageSize;
}

const TYPING_SETTLE_MS = 180;
let recentInputTimestamp = -Infinity;
let globalInputBound = false;

function bindGlobalInputTracker() {
  if (globalInputBound || typeof window === "undefined") {
    return;
  }
  globalInputBound = true;
  const recordActivity = () => {
    recentInputTimestamp = performance.now();
  };
  window.addEventListener("input", recordActivity, {
    capture: true,
    passive: true,
  });
  window.addEventListener("compositionupdate", recordActivity, {
    capture: true,
    passive: true,
  });
}

function isSameLayout(a: ResumeLayout, b: ResumeLayout): boolean {
  return (
    a.contentHeight === b.contentHeight &&
    a.scaleFactor === b.scaleFactor &&
    a.cannotFit === b.cannotFit &&
    a.pageCount === b.pageCount
  );
}

export function useOnePageFit({
  contentRef,
  pagePadding,
  enabled,
  pageSize,
}: UseOnePageFitOptions): ResumeLayout {
  const [layout, setLayout] = useState<ResumeLayout>({
    contentHeight: 0,
    scaleFactor: 1,
    pageCount: 1,
    cannotFit: false,
  });

  const latestConfigRef = useRef({ pagePadding, enabled, pageSize });
  latestConfigRef.current = { pagePadding, enabled, pageSize };

  const triggerMeasureRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(false);

  useLayoutEffect(() => {
    bindGlobalInputTracker();
    const hostElement = contentRef.current;
    if (!hostElement) {
      return;
    }

    const mirror = createResumeMeasurement(hostElement);
    let mirrorContent = mirror.querySelector<HTMLElement>(
      RESUME_CONTENT_SELECTOR
    )!;
    const liveContent = hostElement.querySelector<HTMLElement>(
      RESUME_CONTENT_SELECTOR
    )!;

    let dirtyClone = false;
    let disposed = false;
    let rafId: number | undefined;
    let settleTimer: number | undefined;

    const commit = (next: ResumeLayout) => {
      setLayout((prev) => (isSameLayout(prev, next) ? prev : next));
    };

    const runMeasurement = () => {
      rafId = undefined;
      if (disposed) return;

      if (dirtyClone) {
        mirrorObserver.unobserve(mirrorContent);
        mirrorContent = syncResumeMeasurement(hostElement, mirror);
        mirrorObserver.observe(mirrorContent, { box: "border-box" });
        dirtyClone = false;
      } else {
        mirror.style.padding = hostElement.style.padding;
        mirror.style.fontFamily = hostElement.style.fontFamily;
      }

      const cfg = latestConfigRef.current;
      commit(
        measureResumeLayout(
          mirrorContent,
          cfg.pagePadding,
          cfg.enabled,
          cfg.pageSize
        )
      );
    };

    const enqueueMeasure = () => {
      if (!disposed && rafId === undefined) {
        rafId = requestAnimationFrame(runMeasurement);
      }
    };

    const enqueueAfterTyping = () => {
      if (disposed) return;
      const sinceInput = performance.now() - recentInputTimestamp;
      if (sinceInput < TYPING_SETTLE_MS) {
        if (settleTimer !== undefined) {
          window.clearTimeout(settleTimer);
        }
        settleTimer = window.setTimeout(() => {
          settleTimer = undefined;
          enqueueMeasure();
        }, Math.max(16, TYPING_SETTLE_MS - sinceInput));
        return;
      }
      enqueueMeasure();
    };

    const mirrorObserver = new ResizeObserver(() => {
      if (
        dirtyClone &&
        performance.now() - recentInputTimestamp < TYPING_SETTLE_MS
      ) {
        return;
      }
      enqueueMeasure();
    });

    const liveObserver = new ResizeObserver((entries) => {
      if (disposed) return;
      const cfg = latestConfigRef.current;
      const typingActive =
        performance.now() - recentInputTimestamp < TYPING_SETTLE_MS;
      if (!typingActive || cfg.enabled) return;

      const entry = entries[0];
      const boxHeight =
        entry?.borderBoxSize?.[0]?.blockSize ?? entry?.contentRect?.height;
      if (typeof boxHeight !== "number" || boxHeight <= 0) return;

      const usableHeight = getPageContentHeight(cfg.pagePadding, cfg.pageSize);
      if (usableHeight <= 0) return;

      commit({
        contentHeight: boxHeight + 2 * cfg.pagePadding,
        scaleFactor: 1,
        pageCount: Math.max(1, Math.ceil(boxHeight / usableHeight)),
        cannotFit: false,
      });
    });

    const contentMutationObserver = new MutationObserver((records) => {
      const relevant = records.some(
        (rec) => rec.type !== "attributes" || rec.target !== liveContent
      );
      if (!relevant) return;
      dirtyClone = true;
      enqueueAfterTyping();
    });

    contentMutationObserver.observe(liveContent, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
    document.fonts.addEventListener("loadingdone", enqueueMeasure);
    void document.fonts.ready.then(enqueueMeasure);
    mirrorObserver.observe(mirrorContent, { box: "border-box" });
    liveObserver.observe(liveContent, { box: "border-box" });

    triggerMeasureRef.current = () => {
      dirtyClone = true;
      if (settleTimer !== undefined) {
        window.clearTimeout(settleTimer);
        settleTimer = undefined;
      }
      if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
        rafId = undefined;
      }
      runMeasurement();
    };

    runMeasurement();

    return () => {
      disposed = true;
      triggerMeasureRef.current = null;
      document.fonts.removeEventListener("loadingdone", enqueueMeasure);
      mirrorObserver.disconnect();
      liveObserver.disconnect();
      contentMutationObserver.disconnect();
      if (rafId !== undefined) cancelAnimationFrame(rafId);
      if (settleTimer !== undefined) window.clearTimeout(settleTimer);
      mirror.remove();
    };
  }, [contentRef]);

  useLayoutEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    triggerMeasureRef.current?.();
  }, [pagePadding, enabled, pageSize]);

  return layout;
}

export const useAutoOnePage = useOnePageFit;
