import { useTranslations } from "@/i18n/compat/client";
import { HAS_IOS_APP_STORE, IOS_APP_STORE_URL } from "@/config/brand";
import Link from "@/lib/link";

const AppleMark = () => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    width={16}
    height={16}
    aria-hidden="true"
  >
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
  </svg>
);

export default function CTASection() {
  const t = useTranslations("home.cta");
  const tCraft = useTranslations("home.craft.cta");

  return (
    <section className="landing-closing">
      <div className="craft-container">
        <div className="landing-closing-card">
          <div className="craft-closing-waves" aria-hidden="true" />
          <div className="landing-closing-copy">
            <h2>{t("title")}</h2>
            <p>{t("description")}</p>
          </div>
          <div className="craft-closing-actions">
            <Link
              href="/app/dashboard/resumes"
              className="craft-closing-web-btn"
            >
              {tCraft("webButton")}
            </Link>
            {HAS_IOS_APP_STORE && (
              <a
                href={IOS_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="craft-closing-ios-btn"
              >
                <AppleMark />
                <span>{tCraft("iosButton")}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
