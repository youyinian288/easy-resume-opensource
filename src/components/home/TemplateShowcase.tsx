import { useEffect, useState } from "react";
import { ArrowUpRight, Expand, X } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { toPublicLocale, type PublicLocale } from "@/i18n/config";
import { resolvePublicLink } from "@/config/seo-route-map";
import Link from "@/lib/link";
import { TEMPLATE_SNAPSHOT_MANIFEST } from "@/generated/templateSnapshotManifest";

const FEATURED_TEMPLATES: Record<PublicLocale, readonly string[]> = {
  zh: ["classic", "minimalist", "editorial", "swiss"],
  "zh-hant": ["classic", "minimalist", "jp-rirekisho", "swiss"],
  en: ["classic", "minimalist", "editorial", "swiss"],
  ja: ["jp-rirekisho", "jp-shokumukeirekisho", "classic", "minimalist"],
  de: ["de-lebenslauf", "de-anschreiben", "classic", "minimalist"],
  fr: ["fr-cv", "fr-lettre-motivation", "classic", "minimalist"],
};

const FRAME_CLASSES = [
  "craft-frame-crimson",
  "craft-frame-obsidian",
  "craft-frame-ivory",
  "craft-frame-terracotta",
] as const;

export default function TemplateShowcase() {
  const locale = toPublicLocale(useLocale());
  const t = useTranslations("home.redesign");
  const tCraft = useTranslations("home.craft");
  const templates = FEATURED_TEMPLATES[locale];
  const snapshotLocale = locale === "zh" || locale === "zh-hant" ? "zh" : "en";
  const versionParam = encodeURIComponent(TEMPLATE_SNAPSHOT_MANIFEST.generatedAt);
  const coverUrl = (name: string) =>
    `/landing/${snapshotLocale}-${name}.webp?v=${versionParam}`;
  const coverThumbUrl = (name: string) =>
    `/landing/${snapshotLocale}-${name}-400w.webp?v=${versionParam}`;
  const coverSrcSet = (name: string) =>
    `${coverThumbUrl(name)} 400w, ${coverUrl(name)} 800w`;
  const coverPlaceholder = (name: string) =>
    (TEMPLATE_SNAPSHOT_MANIFEST.placeholders?.[snapshotLocale] as Record<string, string | undefined> | undefined)?.[name];
  const [selected, setSelected] = useState<string>(templates[0]);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (!preview) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPreview(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [preview]);

  return (
    <section
      className="landing-templates craft-customization"
      id="templates"
      aria-labelledby="templates-title"
    >
      <div className="craft-collage-backdrop" aria-hidden="true">
        <span className="craft-collage-piece craft-collage-purple" />
        <span className="craft-collage-piece craft-collage-blue-dots" />
        <span className="craft-collage-piece craft-collage-ruled" />
        <span className="craft-collage-piece craft-collage-grid" />
        <span className="craft-collage-piece craft-collage-yellow" />
      </div>

      <div className="craft-container craft-customization-inner">
        <div className="landing-section-heading craft-customization-heading">
          <span className="craft-eyebrow">{tCraft("customization.eyebrow")}</span>
          <h2 id="templates-title">{t("templates.title")}</h2>
          <p>{t("templates.description")}</p>
          <div className="landing-template-actions">
            <Link
              href={resolvePublicLink(locale, "/templates")}
              className="craft-glass-cta"
            >
              {t("templates.all")}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <a href="/examples/sample-resume.pdf" className="studio-secondary">
              {t("templates.samplePdf")}
            </a>
          </div>
        </div>

        <div className="landing-template-grid">
          {templates.map((name, idx) => (
            <button
              key={name}
              type="button"
              className={`landing-template-card ${FRAME_CLASSES[idx % FRAME_CLASSES.length]}`}
              onClick={() => {
                setSelected(name);
                setPreview(true);
              }}
              aria-haspopup="dialog"
              aria-label={t("templates.preview", {
                name: t(`templates.${name}`),
              })}
            >
              <span className="landing-template-mount">
                <span className="landing-template-caption">
                  {t(`templates.${name}`)}
                </span>
                <img
                  src={coverUrl(name)}
                  srcSet={coverSrcSet(name)}
                  sizes="(max-width: 767px) 46vw, 240px"
                  alt={t("templates.alt", { name: t(`templates.${name}`) })}
                  width={800}
                  height={1132}
                  loading="lazy"
                  decoding="async"
                  {...({ fetchpriority: "low" } as Record<string, string>)}
                  style={
                    coverPlaceholder(name)
                      ? {
                          backgroundImage: `url(${coverPlaceholder(name)})`,
                          backgroundSize: "cover",
                          backgroundPosition: "top",
                        }
                      : undefined
                  }
                />
                <span className="landing-template-expand" aria-hidden="true">
                  <Expand size={15} />
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {preview && (
        <div
          className="landing-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setPreview(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="template-preview-title"
            aria-describedby="template-preview-desc"
            className="landing-modal"
          >
            <button
              type="button"
              className="landing-modal-close"
              aria-label="Close"
              onClick={() => setPreview(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
            <h3 id="template-preview-title" className="landing-modal-title">
              {t(`templates.${selected}`)}
            </h3>
            <p id="template-preview-desc" className="landing-modal-description">
              {t("templates.previewDescription")}
            </p>
            <img
              src={coverUrl(selected)}
              alt={t("templates.alt", { name: t(`templates.${selected}`) })}
              width={800}
              height={1132}
              decoding="async"
              className="landing-modal-image"
            />
            <div className="landing-modal-actions">
              <Link
                href={`/app/dashboard/resumes?action=create&template=${selected}`}
                className="landing-modal-primary"
              >
                {t("templates.use")}
                <ArrowUpRight size={16} />
              </Link>
              <Link
                href={resolvePublicLink(locale, `/templates/${selected}`)}
                className="landing-modal-secondary"
              >
                {t("templates.details")}
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
