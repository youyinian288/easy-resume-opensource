import { useEffect, useState } from "react";

const COMPACT_VIEWPORT_MAX_PX = 767;

export function useViewportMobile(): boolean {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(`(max-width: ${COMPACT_VIEWPORT_MAX_PX}px)`);
    const sync = () => setCompact(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  return compact;
}

export const useIsMobile = useViewportMobile;
