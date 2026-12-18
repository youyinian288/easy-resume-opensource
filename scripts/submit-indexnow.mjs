import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const keyPattern = /^[a-zA-Z0-9-]{8,128}$/;
const endpoint = "https://api.indexnow.org/indexnow";

async function readOptional(file) {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

function pageFingerprint(html) {
  // Keep rendered markup, metadata and structured data. Bundles, hydration
  // scripts and build-generated preload URLs can change without a page edit.
  const content = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, (script) =>
      /^<script\b[^>]*\btype=["']application\/ld\+json["']/i.test(script) ? script : "",
    )
    .replace(/<link\b[^>]*>/gi, (link) =>
      /\brel=["'](?:modulepreload|preload|stylesheet)["']/i.test(link) &&
      /\bhref=["']\/(?:assets|_next)\//i.test(link)
        ? ""
        : link,
    );
  return createHash("sha256").update(content).digest("hex");
}

export async function submitIndexNow(assetsDir, stateFile, key, fetcher = fetch) {
  if (!key || !keyPattern.test(key)) {
    throw new Error("Set INDEXNOW_KEY to 8–128 letters, digits, or hyphens.");
  }
  const keyFile = `${key}.txt`;
  const verification = await readOptional(join(assetsDir, keyFile));
  if (verification?.trim() !== key) {
    throw new Error("The matching IndexNow verification file is missing from the build.");
  }

  const sitemap = await readFile(join(assetsDir, "sitemap.xml"), "utf8");
  const urls = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(
    ([, loc]) => new URL(loc.replaceAll("&amp;", "&")),
  );
  if (urls.length === 0) throw new Error("The sitemap contains no URLs.");

  const { origin, host, hostname } = urls[0];
  if (
    urls[0].protocol !== "https:" ||
    hostname === "example.com" ||
    hostname.endsWith(".example.com") ||
    urls.some((url) => url.origin !== origin || url.username || url.password || url.search || url.hash)
  ) {
    throw new Error("IndexNow requires clean sitemap URLs on a single HTTPS site.");
  }

  const current = {};
  for (const url of urls) {
    const path = url.pathname.slice(1).replace(/\/$/, "");
    const page = path ? `${path}.html` : "index.html";
    const html = await readFile(join(assetsDir, page), "utf8");
    current[url.href] = pageFingerprint(html);
  }

  const state = stateFile && (await readOptional(stateFile));
  const parsed = state ? JSON.parse(state) : { origin, pages: {} };
  const originChanged = typeof parsed?.origin === "string" && parsed.origin !== origin;
  if (originChanged) {
    console.log(`[IndexNow] Origin changed (${parsed.origin} -> ${origin}); resetting saved state.`);
  }
  const previous = originChanged ? { origin, pages: {} } : parsed;
  if (previous.origin !== origin || !previous.pages || Array.isArray(previous.pages) ||
      typeof previous.pages !== "object" || Object.keys(previous.pages).some((url) =>
        !url.startsWith(`${origin}/`),
      )) {
    throw new Error("The saved IndexNow state does not match the sitemap.");
  }

  const addedOrUpdated = Object.keys(current).filter((url) => current[url] !== previous.pages[url]);
  const deleted = Object.keys(previous.pages).filter((url) => !(url in current));
  const changed = [...addedOrUpdated, ...deleted];
  const keyLocation = new URL(keyFile, origin).href;

  for (let start = 0; start < changed.length; start += 10_000) {
    const urlList = changed.slice(start, start + 10_000);
    const response = await fetcher(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation, urlList }),
      signal: AbortSignal.timeout(30_000),
    });
    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow rejected the submission (HTTP ${response.status}).`);
    }
  }

  if (stateFile) {
    await mkdir(dirname(stateFile), { recursive: true });
    const temporaryState = `${stateFile}.${process.pid}.tmp`;
    await writeFile(temporaryState, JSON.stringify({ origin, pages: current }));
    await rename(temporaryState, stateFile);
  }
  console.log(`[IndexNow] ${host}: ${addedOrUpdated.length} added or updated, ${deleted.length} deleted.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [assetsDir = "dist/client", stateFile] = process.argv.slice(2);
  const key = process.env.INDEXNOW_KEY?.trim();
  try {
    if (key) {
      await submitIndexNow(assetsDir, stateFile, key);
    } else {
      console.log("[IndexNow] INDEXNOW_KEY is unset. Skipping IndexNow.");
    }
  } catch (error) {
    console.error(`[IndexNow] ${error.message}`);
    process.exitCode = 1;
  }
}
