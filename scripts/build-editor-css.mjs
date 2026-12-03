import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

// Generates the editor-only vendor stylesheet from tailwind.vendor.config.ts.
// Kept out of the shared Tailwind build so public pages never download it.
const out = resolve(process.cwd(), "src/styles/editor-vendor.css");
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
