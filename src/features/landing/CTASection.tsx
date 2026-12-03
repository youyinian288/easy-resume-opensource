import { useTranslations } from "@/i18n/LocaleProvider";
import Link from "@/shared/components/AppLink";

export default function CTASection() {
  const t = useTranslations("home.cta");

  return (
    <section className="landing-closing">
      <div className="landing-shell">
        <div className="landing-closing-copy">
          <h2>{t("title")}</h2>
          <p>{t("description")}</p>
        </div>
        <Link href="/app/dashboard/resumes" className="landing-button">
          {t("button")}
        </Link>
      </div>
    </section>
  );
}
