import { BRAND, GITHUB_REPO_URL } from "@/config/brand";
import { asRecord, fetchPublicResource } from "@/server/ai/requestGuard";
import {
  SCHOOL_RESULTS_PER_REQUEST,
  type SchoolLogo,
  type SchoolLogoPage,
} from "@/services/universityLogoClient";
import { combineAbortSignals } from "@/shared/utils/abortSignal";

const LOGO_ORIGIN = "https://universitylogos.top";
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_SIZE = 64;
const MAX_CONCURRENT_LOOKUPS = 16;
const MAX_RESPONSE_SIZE_BYTES = 128 * 1024;
const SAFE_LOGO_PATH_PATTERN =
  /^uni_logo\/[a-z0-9_./-]+\.(png|jpe?g|webp|svg)$/i;

interface InflightTask {
  controller: AbortController;
  subscribers: number;
  promise: Promise<SchoolLogoPage>;
}

const cleanLabel = (value: unknown): string =>
  typeof value === "string" ? value.trim().slice(0, 200) : "";

function mapRawSchoolEntry(raw: unknown): SchoolLogo | undefined {
  const item = asRecord(raw);
  const zhName = cleanLabel(item.zh_name);
  const enName = cleanLabel(item.en_name);
  const id =
    typeof item.id === "number" && Number.isSafeInteger(item.id)
      ? String(item.id)
      : cleanLabel(item.id);
  const path = cleanLabel(item.dir).replace(/\\/g, "/").replace(/^\/+/, "");

  if (
    !id ||
    (!zhName && !enName) ||
    !SAFE_LOGO_PATH_PATTERN.test(path) ||
    path.split("/").includes("..")
  ) {
    return undefined;
  }

  return {
    id,
    name: zhName || enName,
    nameEn: enName || zhName,
    country: cleanLabel(item.cn_country),
    src: `${LOGO_ORIGIN}/${path}`,
    source: `${LOGO_ORIGIN}/?${new URLSearchParams({ q: zhName || enName })}`,
  };
}

async function readBoundedPayload(response: Response): Promise<unknown> {
  if (!response.body) {
    throw new Error("Empty response");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let body = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytesRead += value.byteLength;
      if (bytesRead > MAX_RESPONSE_SIZE_BYTES) {
        await reader.cancel();
        throw new Error("Response too large");
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

export function createSchoolLogoHandler(
  fetcher: (url: string, options: RequestInit) => Promise<Response> = fetchPublicResource,
  now: () => number = Date.now,
  timeoutMs = 8000
) {
  const cache = new Map<
    string,
    { result: SchoolLogoPage; expiresAt: number }
  >();
  const activeRequests = new Map<string, InflightTask>();

  const okResponse = (result: SchoolLogoPage) =>
    Response.json(result, {
      headers: { "Cache-Control": "public, max-age=300, s-maxage=600" },
    });

  return async (request: Request): Promise<Response> => {
    const searchParams = new URL(request.url).searchParams;
    const query = (searchParams.get("q") || "")
      .normalize("NFKC")
      .trim()
      .replace(/\s+/g, " ");
    const page = Number(searchParams.get("page") || 1);

    if (
      query.length < 2 ||
      query.length > 100 ||
      !Number.isSafeInteger(page) ||
      page < 1 ||
      page > 10000
    ) {
      return Response.json({ error: "invalidSearch" }, { status: 400 });
    }

    const cacheKey = JSON.stringify([query.toLowerCase(), page]);
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > now()) {
      cache.delete(cacheKey);
      cache.set(cacheKey, cached);
      return okResponse(cached.result);
    }
    cache.delete(cacheKey);

    if (request.signal.aborted) {
      return new Response(null, { status: 499 });
    }

    const taskKey =
      "WebSocketPair" in globalThis
        ? `${cacheKey}:${crypto.randomUUID()}`
        : cacheKey;

    let task = activeRequests.get(taskKey);
    if (task?.controller.signal.aborted) {
      activeRequests.delete(taskKey);
      task = undefined;
    }

    if (!task) {
      if (activeRequests.size >= MAX_CONCURRENT_LOOKUPS) {
        return Response.json(
          { error: "searchBusy" },
          { status: 503, headers: { "Retry-After": "2" } }
        );
      }

      const controller = new AbortController();
      const signal = combineAbortSignals([
        controller.signal,
        AbortSignal.timeout(timeoutMs),
      ]);

      const nextTask: InflightTask = {
        controller,
        subscribers: 0,
        promise: undefined!,
      };

      nextTask.promise = (async () => {
        const res = await fetcher(`${LOGO_ORIGIN}/superone/uni_logos`, {
          method: "POST",
          signal,
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "XMLHttpRequest",
            "Access-Control-Allow-Origin": "*",
            Origin: LOGO_ORIGIN,
            Referer: `${LOGO_ORIGIN}/`,
            "User-Agent": `${BRAND.name.en.replace(/\s+/g, "")}/2.0${
              GITHUB_REPO_URL ? ` (${GITHUB_REPO_URL})` : ""
            }`,
          },
          body: JSON.stringify({
            input_text: query,
            page_now: page,
            total_page: ["搜索校徽"],
            page_size: SCHOOL_RESULTS_PER_REQUEST,
            timestp: now(),
            sec: query.length * 99 + SCHOOL_RESULTS_PER_REQUEST * 99 * 50 * 68,
          }),
        });

        if (!res.ok) {
          await res.body?.cancel();
          throw new Error("Upstream unavailable");
        }

        const data = asRecord(await readBoundedPayload(res));
        if (
          !Array.isArray(data.result_list) ||
          !Array.isArray(data.total_page) ||
          data.total_page.length > 10000
        ) {
          throw new Error("Invalid upstream response");
        }

        const seenIds = new Set<string>();
        const schools: SchoolLogo[] = [];
        for (const raw of data.result_list.slice(
          0,
          SCHOOL_RESULTS_PER_REQUEST
        )) {
          const parsed = mapRawSchoolEntry(raw);
          if (parsed && !seenIds.has(parsed.id)) {
            seenIds.add(parsed.id);
            schools.push(parsed);
          }
        }

        const result: SchoolLogoPage = {
          schools,
          page,
          hasNext: page < data.total_page.length,
        };

        if (!signal.aborted) {
          cache.set(cacheKey, { result, expiresAt: now() + CACHE_TTL_MS });
          if (cache.size > MAX_CACHE_SIZE) {
            const oldest = cache.keys().next().value;
            if (oldest !== undefined) cache.delete(oldest);
          }
        }
        return result;
      })().finally(() => {
        if (activeRequests.get(taskKey) === nextTask) {
          activeRequests.delete(taskKey);
        }
      });

      task = nextTask;
      activeRequests.set(taskKey, task);
    }

    task.subscribers += 1;
    let handleCallerAbort: () => void = () => {};

    try {
      const result = await Promise.race([
        task.promise,
        new Promise<never>((_resolve, reject) => {
          handleCallerAbort = () => reject(request.signal.reason);
          request.signal.addEventListener("abort", handleCallerAbort, {
            once: true,
          });
          if (request.signal.aborted) {
            handleCallerAbort();
          }
        }),
      ]);
      return okResponse(result);
    } catch (err) {
      const status = request.signal.aborted
        ? 499
        : err instanceof Error && err.name === "TimeoutError"
          ? 504
          : 502;
      return Response.json(
        { error: "schoolSearchUnavailable" },
        { status, headers: { "Cache-Control": "no-store" } }
      );
    } finally {
      request.signal.removeEventListener("abort", handleCallerAbort);
      task.subscribers -= 1;
      if (task.subscribers === 0) {
        task.controller.abort();
      }
    }
  };
}

export const handleSchoolLogoSearch = createSchoolLogoHandler();
