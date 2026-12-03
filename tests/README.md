# Tests

## Ordered list numbering

With `pnpm dev` running, use `pnpm test:list-numbering` (or set
`PREVIEW_TEST_URL` for another local address). This uses isolated browser storage
to verify continuation across plain paragraphs, restarting, undo/redo, reload,
PDF markers, nested/custom-start lists, soft line breaks, and the mobile menu.

## Existing Node tests

```sh
pnpm test:ai
```

This includes the numeric-content import regression tests in
`resume-import-content.test.ts` and the existing AI/import tests.

## Resume persistence and font generation

`resume-persistence.test.ts` covers migration under storage quota pressure,
partial document/index failures, retry after freeing space, debounce, and clearing
pending writes. It runs as part of `pnpm test:ai`.

Use a fresh Vite dev server for browser tests that import the store directly;
HMR can otherwise leave the app and the test importing different module URLs.
Each test uses isolated browser storage:

```sh
pnpm dev
node --test tests/resume-persistence.browser.mjs
node scripts/benchmark-resume-persistence.mjs
```

Set `PREVIEW_TEST_URL` to override the server address. The benchmark compares the
previous full-store JSON write with incremental writes in real Chromium
localStorage: 24 default resumes, 100 title edits, five alternating trials. It
flushes every edit to measure serialization/storage cost without counting the
additional benefit of debounce. It does not measure page-load or rendering time.

Font generation regression tests build tiny real fonts, change their character
sets and glyph widths, and verify the regenerated WOFF2 files:

```sh
python -m pip install fonttools brotli
python -m unittest discover -s tests -p 'resume_fonts_test.py'
```

The font generator deliberately regenerates slices from their inputs. A hash of
an old output file is not sufficient to validate an updated font or character set.

## Mobile workbench regression

With a production server running (`pnpm build && pnpm start`), install both
browsers and run:

```sh
pnpm exec playwright install chromium webkit
pnpm test:mobile
```

Use production mode to avoid the development-only React Grab overlay intercepting
touch input. Set `TEST_BASE_URL` to use another server address. The suite checks tab switching,
short and narrow viewports, simulated 34px bottom insets, editing, desktop layout,
and releasing the page scroll lock when leaving the workbench in Chromium and
WebKit. Viewport resizing approximates available-space changes; physical iOS
keyboard and Safari toolbar behavior still require a device check.

## Body font size browser regression

Requires Node.js 20.19+ (or a supported newer release), the project's pnpm
dependencies, and a Playwright Chromium browser:

```sh
pnpm install --frozen-lockfile
pnpm install:playwright
```

On Linux CI, install browser system dependencies with
`pnpm exec playwright install --with-deps chromium`.

Start the **development** server in one terminal, then run the test in another:

```sh
pnpm dev --host 127.0.0.1 --port 3000 --strictPort
```

```sh
pnpm test:font-size
```

The test uses Vite module imports to exercise existing export and import functions,
so a production/preview server cannot replace the development server. Set
`TEST_BASE_URL` if the development server uses a different address. Optionally set
`TEST_BROWSER_CHANNEL` to `msedge` or `chrome` to use an installed browser instead
of Playwright's bundled Chromium. For example, in PowerShell:

```powershell
$env:TEST_BROWSER_CHANNEL = 'msedge'
pnpm test:font-size
```

Each run creates an isolated browser context and synthetic resume data; it does
not modify resumes in an existing browser session. Screenshots are written under
`node_modules/.cache/font-size/` and should not be committed. The test requires
the local application to load; font and image assets referenced by its sample
resume may require network access.

Coverage includes mouse selection, partial and mixed sizes, default/reset,
formatting preservation, cross-list selections, undo/redo, persistence, global
size inheritance, unchanged section headings, English labels, narrow toolbars,
all nine templates and six body editor entry points. JSON export is downloaded
and passed back through the store's import function. The test also checks a local
long-page PDF download and captures the browser-print document without opening a
print dialog.

The PDF check validates download generation, not visual correctness of every PDF
page. The external PDF service is not contacted. Review screenshots and actual
export layout separately when changing typography or pagination.
