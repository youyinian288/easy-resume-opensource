export interface SchoolLogo {
  id: string;
  name: string;
  nameEn: string;
  country: string;
  src: string;
  source: string;
}

export interface SchoolLogoPage {
  schools: SchoolLogo[];
  page: number;
  hasNext: boolean;
}

export const SCHOOL_SEARCH_DELAY = 300;
export const SCHOOL_RESULTS_PER_VIEW = 6;
export const SCHOOL_RESULTS_PER_REQUEST = 12;

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 40;

interface CacheEntry {
  expiresAt: number;
  payload: SchoolLogoPage;
}

export function createSchoolLogoSearch(
  fetcher: typeof fetch = fetch,
  now: () => number = Date.now
) {
  const lruCache = new Map<string, CacheEntry>();

  return async (
    query: string,
    page: number,
    signal: AbortSignal
  ): Promise<SchoolLogoPage> => {
    if (signal.aborted) {
      throw signal.reason;
    }

    const normalized = query.normalize("NFKC").trim().replace(/\s+/g, " ");
    if (normalized.length < 2) {
      return { schools: [], page: 1, hasNext: false };
    }

    const cacheKey = JSON.stringify([normalized.toLowerCase(), page]);
    const existing = lruCache.get(cacheKey);
    if (existing && existing.expiresAt > now()) {
      lruCache.delete(cacheKey);
      lruCache.set(cacheKey, existing);
      return existing.payload;
    }
    lruCache.delete(cacheKey);

    const params = new URLSearchParams({ q: normalized, page: String(page) });
    const response = await fetcher(`/api/school-logos?${params.toString()}`, {
      signal,
    });
    if (!response.ok) {
      throw new Error("School search unavailable");
    }

    const payload = (await response.json()) as SchoolLogoPage;
    if (
      !Array.isArray(payload.schools) ||
      payload.schools.length > SCHOOL_RESULTS_PER_REQUEST ||
      payload.page !== page
    ) {
      throw new Error("Invalid school search response");
    }

    if (signal.aborted) {
      throw signal.reason;
    }

    lruCache.set(cacheKey, { payload, expiresAt: now() + CACHE_TTL_MS });
    if (lruCache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = lruCache.keys().next().value;
      if (oldestKey !== undefined) {
        lruCache.delete(oldestKey);
      }
    }

    return payload;
  };
}

export const searchSchoolLogos = createSchoolLogoSearch();
