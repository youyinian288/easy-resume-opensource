import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/shared/utils/formatters";
import { useTranslations } from "@/i18n/LocaleProvider";
import { Button } from "@/design-system/Button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/design-system/Popover";
import { ICON_CATALOG } from "./iconCatalog";

export interface IconPickerProps {
  value?: string;
  onChange: (value: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const t = useTranslations("iconSelector");
  const allLabel = t("all");

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState(allLabel);

  const items = useMemo(
    () =>
      ICON_CATALOG.map((entry) => ({
        ...entry,
        label: entry.literalLabel ?? t(entry.labelKey!),
        category: t(entry.categoryKey),
      })),
    [t],
  );

  const categories = useMemo(
    () => [allLabel, ...Array.from(new Set(items.map((item) => item.category)))],
    [allLabel, items],
  );

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat = activeCategory === allLabel || item.category === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.value.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, allLabel, items, query]);

  const current = items.find((item) => item.value === value) ?? items[0];
  const ActiveIcon = current.icon;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="relative h-8 w-8 overflow-hidden rounded-md p-2 transition-colors hover:bg-muted/50"
        >
          <ActiveIcon className="h-4 w-4 text-foreground transition-transform duration-300 hover:rotate-[360deg]" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[420px] border-border bg-popover p-4 shadow-lg backdrop-blur-sm">
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-lg border border-input bg-background/50 px-3 py-2 focus-within:ring-2 focus-within:ring-primary/20">
            <Search className="h-4 w-4 text-neutral-500 dark:text-muted-foreground" />
            <input
              type="text"
              placeholder={t("searchPlaceholder")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full border-none bg-transparent text-sm text-neutral-700 outline-none placeholder:text-neutral-500 focus:ring-0 dark:text-foreground"
            />
          </div>

          <div className="mb-3 flex flex-wrap gap-1">
            {categories.map((cat) => (
              <Button
                key={cat}
                variant="ghost"
                size="sm"
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "rounded-md px-2 py-1 text-xs transition-all",
                  activeCategory === cat
                    ? "bg-primary text-primary-foreground ring-1 ring-primary/20"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {cat}
              </Button>
            ))}
          </div>

          <div className="grid max-h-[400px] grid-cols-8 gap-2 overflow-y-auto overflow-x-hidden pr-2">
            {visibleItems.map(({ value: iconVal, icon: Glyph, label }) => (
              <Button
                key={iconVal}
                variant="ghost"
                onClick={() => {
                  onChange(iconVal);
                  setOpen(false);
                }}
                className={cn(
                  "group relative h-10 p-2 text-muted-foreground hover:bg-muted hover:text-foreground",
                  value === iconVal &&
                    "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
                )}
              >
                <Glyph className="h-4 w-4" />
                <span className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs text-popover-foreground opacity-0 shadow-sm transition-all group-hover:translate-y-0 group-hover:opacity-100">
                  {label}
                </span>
              </Button>
            ))}
          </div>

          {visibleItems.length === 0 && (
            <div className="flex flex-col items-center justify-center px-4 py-8 text-sm text-neutral-500 dark:text-muted-foreground">
              <Search className="mb-2 h-12 w-12 opacity-20" />
              <p>{t("noMatchingIcons")}</p>
              <p className="text-xs opacity-70">
                {query ? t("tryOtherKeywords") : t("selectOtherCategory")}
              </p>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default IconPicker;
