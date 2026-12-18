import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

// Generates the editor-only vendor stylesheet from tailwind.vendor.config.ts.
// Kept out of the shared Tailwind build so public pages never download it.
const out = resolve(process.cwd(), "src/app/editor-vendor.css");
mkdirSync(dirname(out), { recursive: true });

execFileSync(
  process.platform === "win32" ? "pnpm.cmd" : "pnpm",
  [
    "exec",
    "tailwindcss",
    "-c",
    "tailwind.vendor.config.ts",
    "-i",
    "src/styles/vendor.css",
    "-o",
    out,
    "--minify",
  ],
  { stdio: "inherit" },
);

// Place editor-vendor.css in a lower-priority CSS cascade layer so its unprefixed
// utilities (.flex, .inline-block, .hidden) can never override responsive utilities
// (.max-md:hidden, .sm:inline) declared in globals.css when loaded later in <body>.
const generated = readFileSync(out, "utf8").trim();
if (generated && !generated.startsWith("@layer vendor")) {
  writeFileSync(out, `@layer vendor{${generated}}\n`, "utf8");
}
