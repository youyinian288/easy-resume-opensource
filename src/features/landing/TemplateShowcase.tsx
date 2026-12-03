import { useState } from "react";
import { ArrowUpRight, Expand } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/design-system/Dialog";
import { TEMPLATE_SNAPSHOT_MANIFEST } from "@/generated/templateSnapshotManifest";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import Link from "@/shared/components/AppLink";

const FEATURED_TEMPLATES = [
  "classic",
  "minimalist",
  "editorial",
  "swiss",
] as const;

type FeaturedTemplate = (typeof FEATURED_TEMPLATES)[number];

export default function TemplateShowcase() {
  const locale = useLocale();
  const t = useTranslations("home.redesign");
  const lang = locale === "en" ? "en" : "zh";
  const version = encodeURIComponent(
    TEMPLATE_SNAPSHOT_MANIFEST.generatedAt ?? ""
  );

  const [selected, setSelected] = useState<FeaturedTemplate>("editorial");
  const [modalOpen, setModalOpen] = useState(false);

  const fullImageSrc = (name: FeaturedTemplate) =>
    `/landing/${lang}-${name}.webp?v=${version}`;
  const thumbImageSrc = (name: FeaturedTemplate) =>
    `/landing/${lang}-${name}-400w.webp?v=${version}`;
  const placeholderBg = (name: FeaturedTemplate) =>
    TEMPLATE_SNAPSHOT_MANIFEST.placeholders?.[lang]?.[name];

  return (
    <section
      id="templates"
      className="landing-templates landing-section"
      aria-labelledby="templates-title"
    >
      <div className="landing-shell">
        <div className="landing-section-heading">
          <h2 id="templates-title">{t("templates.title")}</h2>
          <p>{t("templates.description")}</p>
        </div>

        <div className="landing-template-grid">
          {FEATURED_TEMPLATES.map((tpl) => {
            const placeholder = placeholderBg(tpl);
            return (
              <button
                key={tpl}
                type="button"
                className="landing-template-card"
                aria-haspopup="dialog"
                aria-label={t("templates.preview", {
                  name: t(`templates.${tpl}`),
                })}
                onClick={() => {
                  setSelected(tpl);
                  setModalOpen(true);
                }}
              >
                <span className="landing-template-mount">
                  <img
                    src={thumbImageSrc(tpl)}
                    srcSet={`${thumbImageSrc(tpl)} 400w, ${fullImageSrc(tpl)} 800w`}
                    sizes="(max-width: 767px) 46vw, 270px"
                    alt={t("templates.alt", { name: t(`templates.${tpl}`) })}
                    width={800}
                    height={1132}
                    loading="lazy"
                    decoding="async"
                    style={
                      placeholder
                        ? {
                            backgroundImage: `url(${placeholder})`,
                            backgroundSize: "cover",
                            backgroundPosition: "top",
                          }
                        : undefined
                    }
                  />
                  <span className="landing-template-expand" aria-hidden="true">
                    <Expand size={16} />
                  </span>
                </span>
                <span className="landing-template-caption">
                  {t(`templates.${tpl}`)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="landing-template-actions">
          <a
            href="/examples/sample-resume.pdf"
            className="landing-button landing-button-secondary"
          >
            {t("templates.samplePdf")}
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
          <Link
            href={`/${locale}/templates`}
            className="landing-button landing-button-secondary"
          >
            {t("templates.all")}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90dvh] max-w-[560px] overflow-y-auto">
          <DialogTitle>{t(`templates.${selected}`)}</DialogTitle>
          <DialogDescription>
            {t("templates.previewDescription")}
          </DialogDescription>
          <img
            src={fullImageSrc(selected)}
            alt={t("templates.alt", { name: t(`templates.${selected}`) })}
            width={800}
            height={1132}
            decoding="async"
            className="w-full"
          />
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/app/dashboard/resumes?action=create&template=${selected}`}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-3 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground"
            >
              {locale === "en" ? "Use This Template" : "立即使用此模板"}
              <ArrowUpRight size={16} />
            </Link>
            <Link
              href={`/${locale}/templates/${selected}`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-medium text-foreground"
            >
              {locale === "en" ? "Details" : "查看详情"}
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
