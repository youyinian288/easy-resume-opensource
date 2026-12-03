import { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/design-system/Button";
import { Input } from "@/design-system/Input";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { logoImageSource } from "@/services/imageCodec";
import {
  SCHOOL_RESULTS_PER_VIEW,
  SCHOOL_SEARCH_DELAY,
  searchSchoolLogos,
  type SchoolLogoPage,
} from "@/services/universityLogoClient";

interface UniversityLogoPickerProps {
  schoolName: string;
  disabled: boolean;
  onSelect: (src: string) => void;
}

export default function UniversityLogoPicker({
  schoolName,
  disabled,
  onSelect,
}: UniversityLogoPickerProps) {
  const t = useTranslations("workbench.logoUploader.schoolSearch");
  const locale = useLocale();
  const [query, setQuery] = useState(schoolName);
  const [pageIndex, setPageIndex] = useState(1);
  const [retryCount, setRetryCount] = useState(0);
  const [isComposing, setIsComposing] = useState(false);
  const [fetched, setFetched] = useState<{
    cacheKey: string;
    payload: SchoolLogoPage;
  }>();
  const [errorKey, setErrorKey] = useState<string>();

  const inputId = useId();
  const listId = useId();

  const normalizedTerm = query.normalize("NFKC").trim().replace(/\s+/g, " ");
  const backendPage = Math.ceil(pageIndex / 2);
  const cacheKey = JSON.stringify([normalizedTerm.toLowerCase(), backendPage]);
  const activePageData =
    fetched?.cacheKey === cacheKey ? fetched.payload : undefined;
  const canQuery = normalizedTerm.length >= 2 && !isComposing;
  const loading = canQuery && !activePageData && errorKey !== cacheKey;

  const sliceOffset = (pageIndex % 2 === 0 ? 1 : 0) * SCHOOL_RESULTS_PER_VIEW;
  const visibleItems =
    activePageData?.schools.slice(
      sliceOffset,
      sliceOffset + SCHOOL_RESULTS_PER_VIEW
    ) || [];
  const hasMorePages =
    Boolean(activePageData) &&
    (sliceOffset + SCHOOL_RESULTS_PER_VIEW <
      (activePageData?.schools.length ?? 0) ||
      Boolean(activePageData?.hasNext));

  useEffect(() => {
    if (!canQuery) return;

    let active = true;
    const controller = new AbortController();
    let requestTimeout: ReturnType<typeof setTimeout> | undefined;

    setErrorKey(undefined);

    const debounceTimer = setTimeout(() => {
      requestTimeout = setTimeout(() => controller.abort(), 10000);
      searchSchoolLogos(normalizedTerm, backendPage, controller.signal)
        .then((payload) => {
          if (active) {
            setFetched({ cacheKey, payload });
          }
        })
        .catch(() => {
          if (active) {
            setErrorKey(cacheKey);
          }
        })
        .finally(() => {
          clearTimeout(requestTimeout);
        });
    }, SCHOOL_SEARCH_DELAY);

    return () => {
      active = false;
      clearTimeout(debounceTimer);
      clearTimeout(requestTimeout);
      controller.abort();
    };
  }, [normalizedTerm, backendPage, cacheKey, canQuery, retryCount]);

  return (
    <section
      className="space-y-3"
      aria-label={t("title")}
      aria-busy={loading || disabled}
    >
      <label htmlFor={inputId} className="text-sm font-medium">
        {t("title")}
      </label>

      <div className="relative">
        <Search
          aria-hidden="true"
          className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"
        />
        <Input
          id={inputId}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value.slice(0, 100));
            setPageIndex(1);
          }}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={() => setIsComposing(false)}
          placeholder={t("placeholder")}
          aria-controls={listId}
          maxLength={100}
          className="pl-9"
          autoComplete="off"
        />
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {t("hint")}
      </p>

      <div
        role="status"
        aria-live="polite"
        className="text-xs text-muted-foreground"
      >
        {loading ? t("loading") : !canQuery ? t("enterName") : ""}
      </div>

      {errorKey === cacheKey && (
        <div role="alert" className="space-y-2 text-sm text-muted-foreground">
          <p>{t("error")}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            {t("retry")}
          </Button>
        </div>
      )}

      <ul
        id={listId}
        className="divide-y rounded-lg border"
        aria-label={t("results")}
      >
        {visibleItems.map((school) => {
          const primaryName = locale === "en" ? school.nameEn : school.name;
          const secondaryName = locale === "en" ? school.name : school.nameEn;

          return (
            <li key={school.id} className="flex items-center gap-1 pr-3">
              <button
                type="button"
                disabled={disabled || loading}
                onClick={() => onSelect(school.src)}
                aria-label={t("select", { name: primaryName })}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-3 py-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-muted/40">
                  <img
                    src={logoImageSource(school.src)}
                    alt=""
                    width={36}
                    height={36}
                    loading="lazy"
                    decoding="async"
                    className="h-9 w-9 object-contain"
                    onError={(e) => {
                      e.currentTarget.hidden = true;
                    }}
                  />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">
                    {primaryName}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {secondaryName}
                  </span>
                  {school.country && (
                    <span className="block text-xs text-muted-foreground">
                      {school.country}
                    </span>
                  )}
                </span>
              </button>
              <a
                href={school.source}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-xs text-muted-foreground underline underline-offset-4"
                aria-label={t("sourceFor", { name: primaryName })}
              >
                {t("source")}
              </a>
            </li>
          );
        })}

        {canQuery && activePageData && visibleItems.length === 0 && (
          <li role="status" className="p-4 text-sm text-muted-foreground">
            {t("empty")}
          </li>
        )}
      </ul>

      {(activePageData?.schools.length || pageIndex > 1) ? (
        <nav
          aria-label={t("pagination")}
          className="flex items-center justify-between gap-2"
        >
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pageIndex === 1 || loading}
            onClick={() => setPageIndex((p) => p - 1)}
          >
            {t("previous")}
          </Button>
          <span className="text-xs text-muted-foreground">
            {t("page", { page: pageIndex })}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!hasMorePages || loading}
            onClick={() => setPageIndex((p) => p + 1)}
          >
            {t("next")}
          </Button>
        </nav>
      ) : null}
    </section>
  );
}
