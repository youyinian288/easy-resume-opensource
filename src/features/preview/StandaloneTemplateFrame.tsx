import { useMemo } from "react";
import { useParams } from "@tanstack/react-router";
import ResumeDocument from "@/features/resume-renderer/ResumeDocument";
import { NextIntlClientProvider } from "@/i18n/LocaleProvider";
import enMessages from "@/i18n/locales/en.json";
import zhMessages from "@/i18n/locales/zh.json";
import {
  createTemplatePreviewData,
  getTemplateById,
  isTemplatePreviewLocale,
  TEMPLATE_PREVIEW_HEIGHT_PX,
  TEMPLATE_PREVIEW_WIDTH_PX,
  TEMPLATE_SNAPSHOT_ROOT_ATTRIBUTE,
} from "@/features/dashboard/templatePreviewData";
import { cn } from "@/shared/utils/formatters";
import { normalizeFontFamily } from "@/services/fontRegistry";

function resolveFrameLocale(searchParams: URLSearchParams | null) {
  const param = searchParams?.get("locale");
  if (isTemplatePreviewLocale(param)) return param;

  const cookieLocale =
    typeof document !== "undefined"
      ? document.cookie
          .split("; ")
          .find((row) => row.startsWith("NEXT_LOCALE="))
          ?.split("=")[1]
      : null;

  return isTemplatePreviewLocale(cookieLocale) ? cookieLocale : "zh";
}

export default function StandaloneTemplateFrame() {
  const { id } = useParams({ from: "/app/preview-template/$id" });
  const searchParams =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : null;

  const locale = resolveFrameLocale(searchParams);
  const snapshotMode = searchParams?.get("snapshot") === "1";

  const template = useMemo(() => getTemplateById(id), [id]);
  const sampleData = useMemo(
    () => createTemplatePreviewData(template, locale),
    [locale, template],
  );
  const fontFamily = normalizeFontFamily(sampleData.globalSettings?.fontFamily);

  return (
    <div
      className={cn(
        "flex min-h-screen w-full items-start overflow-hidden bg-white",
        snapshotMode ? "justify-start p-0" : "justify-center",
      )}
    >
      <div
        {...{ [TEMPLATE_SNAPSHOT_ROOT_ATTRIBUTE]: "" }}
        className={cn(
          "relative origin-top-left bg-white",
          !snapshotMode && "mx-auto",
        )}
        style={{
          width: `${TEMPLATE_PREVIEW_WIDTH_PX}px`,
          minWidth: `${TEMPLATE_PREVIEW_WIDTH_PX}px`,
          height: snapshotMode ? `${TEMPLATE_PREVIEW_HEIGHT_PX}px` : undefined,
          minHeight: `${TEMPLATE_PREVIEW_HEIGHT_PX}px`,
          overflow: "hidden",
          fontFamily,
          padding: `${template.spacing.contentPadding}px`,
        }}
      >
        <NextIntlClientProvider
          locale={locale}
          messages={locale === "en" ? enMessages : zhMessages}
        >
          <ResumeDocument data={sampleData} template={template} />
        </NextIntlClientProvider>
      </div>
    </div>
  );
}
