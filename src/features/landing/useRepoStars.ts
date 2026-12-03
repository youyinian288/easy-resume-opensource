import { useEffect, useState } from "react";
import { GITHUB_REPO_API_URL } from "@/config/brand";

const CACHE_WINDOW_MS = 10 * 60 * 1000;

let latestCount: number | null = null;
let lastSyncTimestamp = 0;
let inflightRequest: Promise<number | null> | null = null;

function loadRepoStarCount(): Promise<number | null> {
  if (!GITHUB_REPO_API_URL) {
    return Promise.resolve(null);
  }
  if (Date.now() - lastSyncTimestamp < CACHE_WINDOW_MS) {
    return Promise.resolve(latestCount);
  }

  inflightRequest ??= fetch(GITHUB_REPO_API_URL, {
    signal: AbortSignal.timeout(4000),
  })
    .then(async (res) => {
      if (!res.ok) return latestCount;
      const body = (await res.json()) as { stargazers_count?: unknown };
      if (typeof body.stargazers_count === "number") {
        latestCount = body.stargazers_count;
      }
      return latestCount;
    })
    .catch(() => latestCount)
    .finally(() => {
      lastSyncTimestamp = Date.now();
      inflightRequest = null;
    });

  return inflightRequest;
}

export function useRepoStars(defer = false): number | null {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let mounted = true;
    const delayMs = defer ? 2000 : 0;
    const timer = window.setTimeout(() => {
      void loadRepoStarCount().then((value) => {
        if (mounted) {
          setCount(value);
        }
      });
    }, delayMs);

    return () => {
      mounted = false;
      window.clearTimeout(timer);
    };
  }, [defer]);

  return count;
}

export const useGitHubStars = useRepoStars;
