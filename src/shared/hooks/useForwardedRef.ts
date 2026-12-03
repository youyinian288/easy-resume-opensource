import { useEffect, useRef, type ForwardedRef } from "react";

export function useForwardedRef<T>(forwarded: ForwardedRef<T>) {
  const localRef = useRef<T>(null);

  useEffect(() => {
    if (!forwarded) return;
    if (typeof forwarded === "function") {
      forwarded(localRef.current);
    } else {
      forwarded.current = localRef.current;
    }
  });

  return localRef;
}
