import type Mark from "mark.js";
import { cn } from "@/shared/utils/formatters";

export interface HighlightableIssue {
  text: string;
  type: "spelling" | "grammar";
}

function findScrollHost(element: HTMLElement): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-preview-scroll-container="true"]',
    ),
  );
  for (const host of candidates) {
    if (host.contains(element)) return host;
  }

  let cursor: HTMLElement | null = element.parentElement;
  while (cursor) {
    const { overflowY } = window.getComputedStyle(cursor);
    if (/(auto|scroll)/.test(overflowY) && cursor.scrollHeight > cursor.clientHeight) {
      return cursor;
    }
    cursor = cursor.parentElement;
  }
  return null;
}

/** Manages mark.js annotations and scroll-centering inside #resume-preview. */
export class PreviewHighlighter {
  private async openMarker(): Promise<{ preview: HTMLElement; marker: Mark } | null> {
    if (typeof document === "undefined") return null;
    const preview = document.getElementById("resume-preview");
    if (!preview) return null;
    const { default: MarkCtor } = await import("mark.js");
    return { preview, marker: new MarkCtor(preview) };
  }

  private annotateOne(
    marker: Mark,
    issue: HighlightableIssue,
    activeIndex?: number,
  ): void {
    const phrase = (issue.text || "").trim();
    if (!phrase) return;

    let markedOnce = false;
    marker.mark(phrase, {
      separateWordSearch: false,
      acrossElements: true,
      className: cn(
        "grammar-error",
        issue.type,
        activeIndex !== undefined && `active-${activeIndex}`,
      ),
      filter: () => {
        if (markedOnce) return false;
        markedOnce = true;
        return true;
      },
    });
  }

  async highlightAll(
    issues: HighlightableIssue[],
    selectedIndex: number | null = null,
  ): Promise<HTMLElement | null> {
    const handle = await this.openMarker();
    if (!handle) return null;

    handle.marker.unmark();
    issues.forEach((issue, idx) => {
      this.annotateOne(
        handle.marker,
        issue,
        selectedIndex === idx ? idx : undefined,
      );
    });
    return handle.preview;
  }

  async clear(): Promise<void> {
    const handle = await this.openMarker();
    handle?.marker.unmark();
  }

  scrollToIssue(preview: HTMLElement, index: number): void {
    const target = preview.querySelectorAll("mark")[index] as
      | HTMLElement
      | undefined;
    if (!target) return;

    const host = findScrollHost(target);
    if (!host) return;

    const hostRect = host.getBoundingClientRect();
    const markRect = target.getBoundingClientRect();
    const desiredTop =
      host.scrollTop +
      (markRect.top - hostRect.top) -
      host.clientHeight / 2 +
      markRect.height / 2;
    const maxTop = Math.max(0, host.scrollHeight - host.clientHeight);

    host.scrollTo({
      top: Math.max(0, Math.min(desiredTop, maxTop)),
      behavior: "smooth",
    });
  }
}
