import { useState } from "react";
import { ArrowUpRight, Pencil } from "lucide-react";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import editor640 from "@/assets/landing/editor-640.webp";
import editor1280 from "@/assets/landing/editor-1280.webp";
import editor2560 from "@/assets/landing/editor-2560.webp";
import editorZhHant640 from "@/assets/landing/editor-zh-hant-640.webp";
import editorZhHant1280 from "@/assets/landing/editor-zh-hant-1280.webp";
import editorEn640 from "@/assets/landing/editor-en-640.webp";
import editorEn1280 from "@/assets/landing/editor-en-1280.webp";
import editorJa640 from "@/assets/landing/editor-ja-640.webp";
import editorJa1280 from "@/assets/landing/editor-ja-1280.webp";
import editorDe640 from "@/assets/landing/editor-de-640.webp";
import editorDe1280 from "@/assets/landing/editor-de-1280.webp";
import editorFr640 from "@/assets/landing/editor-fr-640.webp";
import editorFr1280 from "@/assets/landing/editor-fr-1280.webp";

const HERO_EDITOR_ASSETS: Record<
  string,
  { src: string; srcSet: string }
> = {
  zh: {
    src: editor1280,
    srcSet: `${editor640} 640w, ${editor1280} 1280w, ${editor2560} 2560w`,
  },
  "zh-hant": {
    src: editorZhHant1280,
    srcSet: `${editorZhHant640} 640w, ${editorZhHant1280} 1280w`,
  },
  en: {
    src: editorEn1280,
    srcSet: `${editorEn640} 640w, ${editorEn1280} 1280w`,
  },
  ja: {
    src: editorJa1280,
    srcSet: `${editorJa640} 640w, ${editorJa1280} 1280w`,
  },
  de: {
    src: editorDe1280,
    srcSet: `${editorDe640} 640w, ${editorDe1280} 1280w`,
  },
  fr: {
    src: editorFr1280,
    srcSet: `${editorFr640} 640w, ${editorFr1280} 1280w`,
  },
};

export default function HeroSection() {
  const locale = useLocale();
  const t = useTranslations("home.paperStudio");
  const heroAsset = HERO_EDITOR_ASSETS[locale] ?? HERO_EDITOR_ASSETS.zh;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const experience = draft ?? t("sample");

  return (
    <section className="studio-hero" aria-labelledby="hero-title">
      <div className="studio-hero-frame">
        {/* Craft-style paper collage sky backdrop */}
        <div className="craft-hero-art" aria-hidden="true">
          <div className="craft-hero-wireframe" />
          <div className="craft-hero-cloud craft-hero-cloud-left" />
          <div className="craft-hero-cloud craft-hero-cloud-right" />
          <div className="craft-hero-perforation" />
          <div className="craft-hero-torn craft-hero-torn-purple" />
          <div className="craft-hero-torn craft-hero-torn-grey" />
          <div className="craft-hero-torn craft-hero-torn-black" />
          <div className="craft-hero-notepad" />
        </div>

        <div className="studio-spread">
          <div className="studio-intro">
            <h1 id="hero-title">{t("title")}</h1>
            <p>{t("intro")}</p>
            <div className="landing-actions">
              <a
                href="/app/dashboard/resumes?action=create"
                className="craft-glass-cta"
              >
                {t("create")} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <a
                href="/app/dashboard/resumes?action=import"
                className="studio-secondary"
              >
                {t("import")}
              </a>
            </div>
            <p className="studio-trust">{t("trustBar")}</p>
          </div>

          <div className="studio-mockup-stage">
            <div className="studio-window">
              <div className="studio-window-bar" aria-hidden="true">
                <span className="studio-window-dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="studio-window-url">cv.oncebench.com/app</span>
              </div>
              <div className="studio-window-body">
                <img
                  src={heroAsset.src}
                  srcSet={heroAsset.srcSet}
                  sizes="(max-width: 767px) calc(100vw - 44px), min(1040px, calc(100vw - 120px))"
                  alt={t("mockupAlt")}
                  width={2880}
                  height={1680}
                  decoding="async"
                  {...({ fetchpriority: "high" } as Record<string, string>)}
                />
              </div>
            </div>

            <aside className="studio-sample" aria-label={t("sampleLabel")}>
              <div className="studio-sample-meta">
                <div className="studio-sample-header">
                  <p className="studio-sample-name">{t("name")}</p>
                  <p>{t("role")}</p>
                </div>
                <span className="studio-sample-hint">{t("tryHint")}</span>
              </div>
              <div className="studio-sample-grid">
                <div className="studio-sample-main">
                  <p className="studio-sample-heading">{t("experience")}</p>
                  <strong>{t("position")}</strong>
                  <button
                    type="button"
                    className="studio-excerpt"
                    aria-expanded={editing}
                    onClick={() => setEditing(!editing)}
                  >
                    <span>{experience || t("edit")}</span>
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                  {editing && (
                    <label className="studio-input">
                      {t("edit")}
                      <textarea
                        autoFocus
                        value={experience}
                        onChange={(event) => setDraft(event.target.value)}
                        rows={3}
                      />
                    </label>
                  )}
                </div>
                <div className="studio-sample-side">
                  <p className="studio-sample-heading">{t("skills")}</p>
                  <p>{t("skillList")}</p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
