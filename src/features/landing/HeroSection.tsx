import { useState } from "react";
import { ArrowUpRight, Pencil } from "lucide-react";
import { useTranslations } from "@/i18n/LocaleProvider";

export default function HeroSection() {
  const t = useTranslations("home.paperStudio");
  const [editing, setEditing] = useState(false);
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const previewText = customDraft ?? t("sample");

  return (
    <section className="studio-hero" aria-labelledby="hero-title">
      <div className="landing-shell studio-spread">
        <div className="studio-intro">
          <h1 id="hero-title">{t("title")}</h1>
          <p>{t("intro")}</p>
          <div className="landing-actions">
            <a
              href="/app/dashboard/resumes?action=import"
              className="landing-button"
            >
              {t("import")} <ArrowUpRight size={16} />
            </a>
            <a
              href="/app/dashboard/resumes?action=create"
              className="studio-secondary"
            >
              {t("create")}
            </a>
          </div>
        </div>

        <aside className="studio-sample" aria-label={t("sampleLabel")}>
          <div className="studio-sample-header">
            <p className="studio-sample-name">{t("name")}</p>
            <p>{t("role")}</p>
          </div>
          <p className="studio-sample-heading">{t("experience")}</p>
          <strong>{t("position")}</strong>
          <button
            type="button"
            className="studio-excerpt"
            aria-expanded={editing}
            onClick={() => setEditing((prev) => !prev)}
          >
            <span>{previewText || t("edit")}</span>
            <Pencil size={16} aria-hidden="true" />
          </button>
          {editing && (
            <label className="studio-input">
              {t("edit")}
              <textarea
                autoFocus
                rows={3}
                value={previewText}
                onChange={(e) => setCustomDraft(e.target.value)}
              />
            </label>
          )}
          <p className="studio-sample-heading">{t("skills")}</p>
          <p>{t("skillList")}</p>
        </aside>
      </div>
    </section>
  );
}
