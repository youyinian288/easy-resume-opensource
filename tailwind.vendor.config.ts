import type { Config } from "tailwindcss";

const base = require("./tailwind.config.ts").default as Config;
const { heroui } = require("@heroui/react");

/**
 * Editor-only vendor styles: HeroUI date inputs.
 * Their class names live inside node_modules, so scanning them in the shared
 * config would ship ~200 kB of editor CSS to every public page. This entry is
 * generated into `src/app/editor-vendor.css` and loaded with the editor only.
 *
 * Regenerate with `pnpm generate:editor-css` (also runs before build).
 */
const config: Config = {
  ...base,
  content: [
    "./src/components/ui/unified-date-input.tsx",
    "./src/components/ui/unified-date-range-input.tsx",
    "./node_modules/@heroui/theme/dist/components/date-input.js",
  ],
  corePlugins: {
    preflight: false,
  },
  plugins: [require("tailwindcss-animate"), heroui()],
};

export default config;
