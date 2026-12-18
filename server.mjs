import { createServer } from "node:http";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { extname, normalize, resolve, sep } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { constants as zlibConstants, createBrotliCompress, createGzip } from "node:zlib";
import serverEntry from "./dist/server/server.js";

const clientDir = resolve(process.cwd(), "dist/client");
const port = Number(process.env.PORT || 3000);
const host = process.env.HOSTNAME || "0.0.0.0";
const apiBaseUrl = (process.env.API_BASE_URL || "").trim().replace(/\/+$/, "");
const seoRoutes = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/config/seo-routes.json"), "utf8"),
);
const legacyRedirectMap = new Map(
  (seoRoutes.legacyRedirects || []).map((item) => [item.from, item.to]),
);

const MIME_TYPES = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".otf": "font/otf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".ttf": "font/ttf",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8"
};

const COMPRESSIBLE_EXTENSIONS = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".md",
  ".mjs",
  ".svg",
  ".txt",
  ".webmanifest",
  ".xml",
]);

function selectEncoding(req, filePath, size) {
  if (size < 1024 || !COMPRESSIBLE_EXTENSIONS.has(extname(filePath).toLowerCase())) {
    return null;
  }
  const accept = String(req.headers["accept-encoding"] || "");
  if (/\bbr\b/i.test(accept)) return "br";
  if (/\bgzip\b/i.test(accept)) return "gzip";
  return null;
}

function getContentType(filePath) {
  const extension = extname(filePath).toLowerCase();
  return MIME_TYPES[extension] || "application/octet-stream";
}

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function toHeaders(nodeHeaders, stripHopByHop = false) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(nodeHeaders)) {
    if (typeof value === "undefined") continue;
    if (stripHopByHop && HOP_BY_HOP_HEADERS.has(key.toLowerCase())) continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else {
      headers.set(key, value);
    }
  }
  return headers;
}

function resolveStaticFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const normalized = normalize(decoded).replace(/^[/\\]+/, "");
  const absolutePath = resolve(clientDir, normalized);
  if (absolutePath !== clientDir && !absolutePath.startsWith(clientDir + sep)) {
    return null;
  }
  if (!existsSync(absolutePath)) return null;
  const stats = statSync(absolutePath);
  if (!stats.isFile()) return null;
  return absolutePath;
}

function tryServeStatic(req, res, url) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  const normalizedPath = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;
  const legacyTarget = legacyRedirectMap.get(normalizedPath);
  if (legacyTarget) {
    res.statusCode = 301;
    res.setHeader("Location", `${legacyTarget}${url.search}`);
    res.end();
    return true;
  }
  const acceptHeader = String(req.headers["accept"] || "").toLowerCase();
  const wantsMarkdown =
    acceptHeader.includes("text/markdown") && !acceptHeader.includes("text/html");
  if (wantsMarkdown) {
    const cleanPath = normalizedPath || "/";
    const mdTarget =
      cleanPath === "/" || cleanPath === "/en"
        ? "/en.md"
        : cleanPath === "/zh"
          ? "/zh.md"
          : cleanPath === "/ja"
            ? "/ja.md"
            : /^\/(en|zh|ja)\/features\/mcp-agent-skill$/.test(cleanPath)
              ? "/skill.md"
              : null;
    const mdFilePath = mdTarget ? resolveStaticFile(mdTarget) : null;
    if (mdFilePath) {
      const mdStats = statSync(mdFilePath);
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.setHeader("Vary", "Accept, Accept-Encoding");
      res.setHeader("Content-Length", mdStats.size);
      if (req.method === "HEAD") {
        res.end();
        return true;
      }
      const mdStream = createReadStream(mdFilePath);
      mdStream.on("error", (err) => {
        console.error("Static markdown stream error:", err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.end("Internal Server Error");
        } else {
          res.destroy(err);
        }
      });
      res.on("close", () => mdStream.destroy());
      mdStream.pipe(res);
      return true;
    }
  }

  const publicPage = /^\/((?:zh-hant|zh|en|ja|de|fr)(?:\/[a-z0-9-]+)*)(\/|\.html)?$/.exec(url.pathname);
  const prerenderedFile = publicPage ? resolveStaticFile(`/${publicPage[1]}.html`) : null;
  if (prerenderedFile && publicPage[2]) {
    res.statusCode = 301;
    res.setHeader("Location", `/${publicPage[1]}${url.search}`);
    res.end();
    return true;
  }
  if (!url.pathname || url.pathname.endsWith("/")) return false;
  const filePath = prerenderedFile || resolveStaticFile(url.pathname);
  if (!filePath) return false;

  const stats = statSync(filePath);
  const etag = `W/"${stats.size.toString(16)}-${Math.trunc(stats.mtimeMs).toString(16)}"`;
  const encoding = selectEncoding(req, filePath, stats.size);

  res.setHeader("Content-Type", getContentType(filePath));
  res.setHeader("ETag", etag);
  if (COMPRESSIBLE_EXTENSIONS.has(extname(filePath).toLowerCase())) {
    res.setHeader("Vary", "Accept-Encoding");
  }
  if (url.pathname === "/sw.js") {
    res.setHeader("Cache-Control", "no-cache");
  } else if (prerenderedFile) {
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=600");
  } else if (url.pathname.startsWith("/assets/") ||
      /^\/fonts\/(resume|ui)\/[^/]+\.[a-f0-9]{12}\.woff2$/.test(url.pathname) ||
      /^\/fonts\/[^/]+\.otf$/.test(url.pathname) ||
      ((url.pathname.startsWith("/template-snapshots/") || url.pathname.startsWith("/landing/")) && url.searchParams.has("v"))) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  } else if (url.pathname.startsWith("/template-snapshots/") || url.pathname.startsWith("/landing/") || url.pathname.startsWith("/avatar.")) {
    res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
  } else {
    res.setHeader("Cache-Control", "public, max-age=3600");
  }
  if (url.pathname.startsWith("/fonts/resume/") || /^\/fonts\/[^/]+\.otf$/.test(url.pathname)) {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  if (url.pathname === "/_shell.html") {
    res.setHeader("X-Robots-Tag", "noindex");
  }

  const ifNoneMatch = req.headers["if-none-match"];
  if (typeof ifNoneMatch === "string" && ifNoneMatch.split(",").some((tag) => tag.trim() === etag)) {
    res.statusCode = 304;
    res.end();
    return true;
  }

  res.statusCode = 200;
  if (encoding) {
    res.setHeader("Content-Encoding", encoding);
  } else {
    res.setHeader("Content-Length", stats.size);
  }

  if (req.method === "HEAD") {
    res.end();
    return true;
  }

  const stream = createReadStream(filePath);
  const compressor = encoding === "br"
    ? createBrotliCompress({ params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 } })
    : encoding === "gzip"
      ? createGzip({ level: 6 })
      : null;

  const handleStreamError = (err) => {
    console.error("Static stream error:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end("Internal Server Error");
    } else {
      res.destroy(err);
    }
  };
  stream.on("error", handleStreamError);
  if (compressor) {
    compressor.on("error", handleStreamError);
    res.on("close", () => {
      stream.destroy();
      compressor.destroy();
    });
    stream.pipe(compressor).pipe(res);
  } else {
    res.on("close", () => stream.destroy());
    stream.pipe(res);
  }
  return true;
}

function appendSetCookie(res, value) {
  const existing = res.getHeader("set-cookie");
  if (!existing) {
    res.setHeader("set-cookie", value);
    return;
  }
  if (Array.isArray(existing)) {
    res.setHeader("set-cookie", [...existing, value]);
    return;
  }
  res.setHeader("set-cookie", [String(existing), value]);
}

async function tryProxyApi(req, res, url) {
  if (!apiBaseUrl || !url.pathname.startsWith("/api/")) return false;
  const method = (req.method || "GET").toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const headers = toHeaders(req.headers, true);
  headers.delete("host");
  // Prevent node fetch transparent decompression from mismatching Content-Encoding headers
  headers.set("accept-encoding", "identity");
  const init = { method, headers, redirect: "manual" };
  if (hasBody) {
    init.body = Readable.toWeb(req);
    init.duplex = "half";
  }
  const upstream = await fetch(`${apiBaseUrl}${url.pathname}${url.search}`, init);
  res.statusCode = upstream.status;
  const hasContentEncoding = upstream.headers.has("content-encoding");
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_HEADERS.has(lower)) return;
    if (hasContentEncoding && (lower === "content-encoding" || lower === "content-length")) {
      return;
    }
    if (lower === "set-cookie") {
      appendSetCookie(res, value);
    } else {
      res.setHeader(key, value);
    }
  });
  if (method === "HEAD" || !upstream.body) {
    res.end();
    return true;
  }
  await pipeline(Readable.fromWeb(upstream.body), res);
  return true;
}

createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  try {
    const hostHeader = req.headers.host || `localhost:${port}`;
    const rawProto = (req.headers["x-forwarded-proto"] || "http").toString().split(",")[0].trim().toLowerCase();
    const protocol = rawProto === "https" || rawProto === "http" ? rawProto : "http";
    const url = new URL(req.url || "/", `${protocol}://${hostHeader}`);

    if (tryServeStatic(req, res, url)) return;
    if (await tryProxyApi(req, res, url)) return;

    const method = (req.method || "GET").toUpperCase();
    const hasBody = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
    const init = {
      method,
      headers: toHeaders(req.headers, true)
    };

    if (hasBody) {
      init.body = Readable.toWeb(req);
      init.duplex = "half";
    }

    const request = new Request(url, init);
    const response = await serverEntry.fetch(request);

    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (HOP_BY_HOP_HEADERS.has(lower)) return;
      if (lower === "set-cookie") {
        appendSetCookie(res, value);
      } else {
        res.setHeader(key, value);
      }
    });

    if (method === "HEAD" || !response.body) {
      res.end();
      return;
    }

    await pipeline(Readable.fromWeb(response.body), res);
  } catch (error) {
    console.error("Server error:", error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
    }
    res.end("Internal Server Error");
  }
}).listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
});
