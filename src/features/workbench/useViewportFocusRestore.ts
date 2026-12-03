import { useEffect, useLayoutEffect, useRef, useState } from "react";

type PendingFocus =
  | {
      kind: "input";
      index: number;
      selectionStart: number | null;
      selectionEnd: number | null;
    }
  | { kind: "tiptap"; index: number };

const DESKTOP_BREAKPOINT = "(min-width: 768px)";

function captureActiveFocus(root: HTMLElement | null): PendingFocus | null {
  const active = document.activeElement as HTMLElement | null;
  if (!root || !active || !root.contains(active)) return null;

  if (
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement
  ) {
    const inputs = Array.from(
      root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        "input, textarea",
      ),
    );
    const index = inputs.indexOf(active);
    if (index >= 0) {
      return {
        kind: "input",
        index,
        selectionStart: active.selectionStart,
        selectionEnd: active.selectionEnd,
      };
    }
  } else if (active.matches('.tiptap[contenteditable="true"]')) {
    const editors = Array.from(
      root.querySelectorAll<HTMLElement>('.tiptap[contenteditable="true"]'),
    );
    const index = editors.indexOf(active);
    if (index >= 0) {
      return { kind: "tiptap", index };
    }
  }
  return null;
}

/** Tracks desktop breakpoint while preserving cursor focus across responsive swaps. */
export function useViewportFocusRestore() {
  const containerRef = useRef<HTMLElement>(null);
  const savedFocusRef = useRef<PendingFocus | null>(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(DESKTOP_BREAKPOINT).matches
      : true,
  );

  useEffect(() => {
    const mql = window.matchMedia(DESKTOP_BREAKPOINT);
    const syncBreakpoint = () => {
      const next = mql.matches;
      setIsDesktop((prev) => {
        if (prev === next) return prev;
        savedFocusRef.current = captureActiveFocus(containerRef.current);
        return next;
      });
    };

    syncBreakpoint();
    mql.addEventListener("change", syncBreakpoint);
    window.addEventListener("resize", syncBreakpoint);
    return () => {
      mql.removeEventListener("change", syncBreakpoint);
      window.removeEventListener("resize", syncBreakpoint);
    };
  }, []);

  useLayoutEffect(() => {
    const pending = savedFocusRef.current;
    const root = containerRef.current;
    if (!pending || !root) return;
    savedFocusRef.current = null;

    if (pending.kind === "input") {
      const target = root.querySelectorAll<
        HTMLInputElement | HTMLTextAreaElement
      >("input, textarea")[pending.index];
      if (!target) return;
      target.focus({ preventScroll: true });
      if (
        pending.selectionStart !== null &&
        pending.selectionEnd !== null &&
        typeof target.setSelectionRange === "function"
      ) {
        try {
          target.setSelectionRange(pending.selectionStart, pending.selectionEnd);
        } catch {
          // Some input types do not allow setSelectionRange.
        }
      }
      return;
    }

    const editors = Array.from(
      root.querySelectorAll<HTMLElement>('.tiptap[contenteditable="true"]'),
    );
    (editors[pending.index] || editors[0])?.focus({ preventScroll: true });
  }, [isDesktop]);

  return { containerRef, isDesktop };
}
