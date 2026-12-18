import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import seoRoutes from "./src/config/seo-routes.json";

const prerenderPages = seoRoutes.locales
  .flatMap((locale) => [
    { path: `/${locale}` },
    { path: `/${locale}/templates` },
    ...seoRoutes.templates.map((slug) => ({
      path: `/${locale}/templates/${slug}`,
    })),
    { path: `/${locale}/features` },
    ...seoRoutes.features.map((slug) => ({
      path: `/${locale}/features/${slug}`,
    })),
    { path: `/${locale}/guides` },
    ...seoRoutes.guides.map((slug) => ({
      path: `/${locale}/guides/${slug}`,
    })),
    ...seoRoutes.solutions.map((slug) => ({
      path: `/${locale}/${slug}`,
    })),
    ...seoRoutes.examples.map((slug) => ({
      path: `/${locale}/examples/${slug}`,
    })),
    ...seoRoutes.staticPages.map((slug) => ({
      path: `/${locale}/${slug}`,
    })),
  ])
  .concat(
    // English-only keyword pages: only /en is prerendered so no other locale can
    // serve a thin duplicate of the homepage.
    seoRoutes.enSolutions.map((slug) => ({ path: `/en/${slug}` })),
  )
  .concat(
    // High-ROI regional pages for Japanese, German, and French.
    Object.entries(seoRoutes.regionalPages).flatMap(([locale, suffixes]) =>
      suffixes.map((suffix) => ({ path: `/${locale}${suffix}` })),
    ),
  );

export default defineConfig({
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: process.env.API_PROXY_TARGET || "http://127.0.0.1:8788",
        changeOrigin: true,
      },
    },
  },
  optimizeDeps: {
    exclude: ["pdfjs-dist"]
  },
  ssr: {
    noExternal: ["pdfjs-dist"]
  },
  environments: {
    ssr: {
      build: {
        rollupOptions: {
          // Cloudflare Workers validates every top-level export of the Worker entry;
          // prevent Rollup from re-exporting shared chunk symbols (e.g. null-proto
          // module namespaces like `uuid`) from `dist/server/server.js`.
          preserveEntrySignatures: "strict",
          output: {
            // Stop Rollup from hoisting bare external imports into SSR chunks, which
            // otherwise trigger hundreds of esbuild `[ignored-bare-import]` warnings in Wrangler.
            hoistTransitiveImports: false,
          },
        },
      },
    },
  },
  plugins: [
    {
      name: "resume-font-cors",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/fonts/resume/")) {
            res.setHeader("Access-Control-Allow-Origin", "*");
          }
          next();
        });
      },
    },
    tsconfigPaths(),
    tanstackStart({
      srcDirectory: "src",
      client: { entry: "./client.tsx" },
      router: {
        routesDirectory: "routes"
      },
      // Public SEO & landing pages have no request-specific data. Build them once
      // instead of spending Worker CPU rendering the same document on every visit.
      pages: prerenderPages,
      prerender: {
        enabled: true,
        autoStaticPathsDiscovery: false,
        crawlLinks: false,
        autoSubfolderIndex: false,
        failOnError: true,
      },
      // The service worker serves this shell on offline navigations only.
      spa: { enabled: true, maskPath: "/app/dashboard/resumes" },
      sitemap: { enabled: false },
    }),
    viteReact()
  ]
});
