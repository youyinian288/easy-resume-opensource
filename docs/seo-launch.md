# Public SEO pages: launch and search-console submission

The public site (`/{zh,en}`, `/templates`, `/features`, `/features/*`, `/guides/*`,
`/student-resume`, `/developer-resume`, `/examples`, `/examples/*`, English-only
`/en/resume-builder` and `/en/cv-maker`, plus high-ROI regional pages under `/zh-hant`, `/ja/*`,
`/de/*`, and `/fr/*`) is a set of 101 prerendered documents across 15 templates (9
general ATS + 6 Japan JIS / Germany DIN / France CV templates) and 10 bilingual role-specific resume example pages. They are static
HTML at build time; no request-specific rendering happens on the Worker. Retired
feature URLs (`/zh|en/features/markdown-to-resume`, `/zh|en/features/pdf-resume-import`)
301-redirect to the updated feature pages via `_redirects` and `server.mjs`. This note
covers what is generated, how the domain is configured, and the one-time steps needed
to get the pages into Google, Bing and Baidu.

## What is generated

`src/config/seo-routes.json` is the single source of truth for the public route
set. `vite.config.ts` expands it into the prerender list; `scripts/generate-seo-files.mjs`
expands the same file into sitemap, robots, redirects, the web manifest and
`llms.txt`. Adding a template, feature or guide means editing that JSON plus
`src/config/seo-catalog.ts`; adding a scenario landing page means editing the JSON
plus `src/config/seo-solutions.ts`; adding a role-specific example page means editing the JSON
plus `src/config/seo-examples.ts`. `enSolutions` are English-only keyword pages:
they are prerendered for `/en` alone, declare `locales: ["en"]` in the entry, and
get `hreflang`, sitemap alternates and `_redirects` entries without a `zh` twin.
Never edit the generated files by hand.

| Output | Source | Committed |
| --- | --- | --- |
| 101 prerendered pages (`dist/client/**/*.html`) | `vite build` prerender | no (build only) |
| `public/sitemap.xml` | `scripts/generate-seo-files.mjs` | yes |
| `public/robots.txt` | same | yes |
| `public/_redirects` (Cloudflare) | same | yes |
| `public/manifest.webmanifest` | same | yes |
| `public/llms.txt` | same | yes |
| `public/<INDEXNOW_KEY>.txt` | same, only when the env var is set | no (build only, do not commit) |

`pnpm build` runs generate → build → `sanitize-prerendered-html.mjs`, which strips
stray NUL chunk-padding bytes that React 18 streaming SSR can emit into the
prerendered HTML. `tests/seo-build.test.mjs` asserts every page has a title, description, canonical, `hreflang` zh/en/x-default, OG/Twitter tags, parseable
JSON-LD, no editor bundle leakage, and that sitemap/`_redirects`/manifest agree
with `seo-routes.json`. It also keeps titles within 60 characters and meta
descriptions within 25-160 characters, the limits Bing URL Inspection reports as
"Title too long" and "Meta Description too long or too short". Run it after
every build:

```sh
pnpm build
pnpm test:seo
```

## Domain configuration

Canonical URLs, `hreflang`, OG images, sitemap entries and share links all derive
from `BRAND.siteUrl` in `src/config/brand.ts`, which defaults to
`https://cv.oncebench.com`. Override it at build time only for preview
deployments:

```sh
VITE_SITE_URL=https://staging.example.tld pnpm build
```

The generator warns when the origin still contains `example.com`, and
`pnpm seo:submit` refuses to submit such a sitemap. Never hand-edit
`public/sitemap.xml`, `public/robots.txt`, `public/_redirects` or
`public/llms.txt`; regenerate with `pnpm generate:seo` (or a full build).

## AI crawler access

`public/robots.txt` explicitly allows the search/answer crawlers behind ChatGPT,
Claude, Perplexity, Kimi, Google, Bing, Baidu, ByteDance, Sogou and Naver. Each
named group repeats `Disallow: /app/`, `/api/` and `/auth/` because robots.txt
groups do not inherit rules from the `*` group; without the repetition, a named
crawler would be allowed into those paths. `GPTBot` and `ClaudeBot` (model
training) are not named, but the `*` group already allows all public pages.

robots.txt only asks compliant crawlers to stay out; it is not access control.
Private resumes, uploaded files and order data must stay behind authentication
and server-side authorization.

## llms.txt

`public/llms.txt` is a curated Markdown map for AI answer engines, generated from
the same route set and following the [llmstxt.org](https://llmstxt.org) proposal:
one H1 title, a short blockquote summary, then link lists for the main pages, feature pages, scenario pages, templates,
guides, and the English-only keyword pages. It also states the local-first privacy model
and the bring-your-own-model cost caveat, because those are the facts a citation
most often gets wrong.

It is explicitly low priority. `robots.txt`, `sitemap.xml` and the page content
are what search engines and AI crawlers actually use; `llms.txt` is an optional
orientation aid and is not a mainstream indexing requirement. Keep it limited to
public pages—`/app/`, `/api/` and `/auth/` stay out, matching robots.txt—and
regenerate it with `pnpm generate:seo` instead of editing it by hand. The SEO
test checks the H1/blockquote shape, that every template, feature, guide and
scenario page appears, and that no private URL is linked.

## Serving prerequisites

Cloudflare Workers serve these pages as static assets (`wrangler.toml`:
`directory = "dist/client"`, `html_handling = "none"`). Because implicit
`/path` → `/path.html` resolution is off, the generated `_redirects` is what makes
the pretty URLs work: `200` rewrites to the `.html` file, `307` for a trailing
slash, `301` from `.html` back to the pretty URL. The Node/Docker server
(`server.mjs`) implements the same rules in code.

Before submitting to any search engine, confirm from the public origin:

```sh
curl -sI https://cv.oncebench.com/sitemap.xml   # 200
curl -sI https://cv.oncebench.com/robots.txt    # 200
curl -sI https://cv.oncebench.com/llms.txt      # 200, text/plain
curl -sI https://cv.oncebench.com/zh            # 200, HTML
```

Also confirm Cloudflare is not challenging crawlers: Bot Fight Mode and custom
WAF rules can block search-engine bots. Baidu's spider is the most affected.

## One-time submission checklist

### Google Search Console

1. Add a **Domain** property for `oncebench.com` (a domain property covers
   `cv.oncebench.com` and every other subdomain, both schemes).
2. Add the TXT record it shows in Cloudflare DNS, then verify.
3. Submit `https://cv.oncebench.com/sitemap.xml`.
4. Do **not** use URL Inspection → Request indexing on `/`. That URL is a
   `302` that picks `/zh` or `/en` from `Accept-Language`/the `NEXT_LOCALE`
   cookie, so Google only records a redirect. Request indexing for `/zh` and
   `/en` individually if you want a nudge; the other 50 URLs are discovered from
   the sitemap.

### Bing Webmaster Tools

1. Import the site from Google Search Console (fastest path), or verify by DNS.
2. Submit the same sitemap.
3. Optionally rely on IndexNow instead of waiting for a crawl; see below. Bing
   crawls Cloudflare-hosted sites without issue.

### Baidu Search Resource Platform

1. Add the **subsite** `https://cv.oncebench.com` (not the root domain).
2. Verify via DNS or HTML file.
3. Submit `sitemap.xml`.
4. Run 抓取诊断 (crawl diagnostics) on the homepage.

Expect this to be the slowest of the three, and expect occasional timeouts.

## IndexNow and Baidu push automation

After Wrangler successfully deploys the Worker, GitHub Actions compares the
indexable URLs in the built sitemap and their prerendered HTML against the last
snapshot that IndexNow accepted. It submits added, changed and removed URLs.
The comparison includes page markup, metadata and JSON-LD and ignores
sitemap dates, hydration scripts and generated bundle links.

The first run submits all sitemap URLs. GitHub Actions stores the snapshot as
the `indexnow-state` artifact using the repository's artifact retention setting.
If the artifact expires, the next run starts with the current sitemap. An API
failure leaves the previous snapshot available for the next deployment.

Configure the `INDEXNOW_KEY` repository secret to enable notifications. You can
keep using your existing key or generate one with `openssl rand -hex 16`.
The build adds the corresponding verification file at the site root.

To resubmit the current sitemap manually after deployment, use the same key
that the Worker serves:

```sh
INDEXNOW_KEY=<key> pnpm build
INDEXNOW_KEY=<key> pnpm seo:submit
```

Set the optional `BAIDU_PUSH_TOKEN` repository secret to keep submitting the
sitemap to Baidu after deploy. The manual command is `pnpm seo:submit:baidu`.
Each submission has its own CI step so API failures leave the Worker deployment
successful.

## Expectations

- Sitemap submission is a one-time action per platform. The sitemap is regenerated
  on each deploy (with a fresh `lastmod`), and the platforms recrawl it on their
  own schedule.
- Google typically indexes within days to a couple of weeks; Bing one to three
  weeks; Baidu can take weeks to months.
- A Baidu crawl-diagnostic timeout is not a configuration error in this project.
  Baidu's crawlers fetch from mainland China, and Cloudflare Workers are often
  slow or unreachable from there. Without an ICP filing, Baidu also indexes new
  sites slowly. Fixing that requires domestic hosting/CDN, which is a separate
  cost decision; do not "debug" the Worker for it.
- If a sitemap "could not be fetched", check the three `curl` calls above first.
  The usual cause is asset routing (`_redirects` not deployed) or a WAF challenge,
  not the sitemap content.
