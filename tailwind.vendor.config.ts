import type { Config } from "tailwindcss";

const base = require("./tailwind.config.ts").default as Config;
const { heroui } = require("@heroui/react");

/**
 * Editor-only vendor styles: HeroUI date inputs and Streamdown (AI polish).
 * Their class names live inside node_modules, so scanning them in the shared
 * config would ship ~200 kB of editor CSS to every public page. This entry is
 * generated into `src/styles/editor-vendor.css` and loaded with the editor only.
 *
 * Regenerate with `pnpm generate:editor-css` (also runs before build).
 */
const config: Config = {
  ...base,
  content: [
    "./src/design-system/DateInput.tsx",
    "./src/design-system/DateRangeInput.tsx",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
    "./node_modules/streamdown/dist/*.js",
  ],
  plugins: [require("tailwindcss-animate"), heroui()],
};

export default config;
