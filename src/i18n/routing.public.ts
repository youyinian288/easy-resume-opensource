import { createNavigation, defineRouting } from "@/i18n/compat/navigation";
import { defaultLocale, publicLocales } from "./config";

export const routing = defineRouting({
  locales: publicLocales,
  defaultLocale,
});

export const { Link, usePathname } = createNavigation(routing);
