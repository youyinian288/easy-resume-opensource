import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import seoRoutes from "./src/config/seo-routes.json";

const prerenderPages = seoRoutes.locales.flatMap((locale) => [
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
  ...seoRoutes.staticPages.map((slug) => ({
    path: `/${locale}/${slug}`,
  })),
]).concat(
  // English-only keyword pages: only /en is prerendered so no other locale can
  // serve a thin duplicate of the homepage.
  seoRoutes.enSolutions.map((slug) => ({ path: `/en/${slug}` })),
);

export default defineConfig({
  server: {
    port: 3000
  },
  optimizeDeps: {
    exclude: ["pdfjs-dist"]
  },
  ssr: {
    noExternal: ["pdfjs-dist"]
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
