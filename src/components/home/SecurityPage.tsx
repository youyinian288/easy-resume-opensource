import { useState } from "react";
import { CheckCircle2, ShieldCheck, Terminal, Trash2 } from "lucide-react";
import LandingHeader from "./LandingHeader";
import Footer from "./Footer";
import Link from "@/lib/link";
import { JP_SECURITY_SEO } from "@/config/jp-pages-copy";
import { wipeAllLocalUserData } from "@/utils/wipeLocalData";

export default function SecurityPage() {
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wiped, setWiped] = useState(false);
  const [wiping, setWiping] = useState(false);

  const handleWipeAll = async () => {
    setWiping(true);
    try {
      await wipeAllLocalUserData();
      setWiped(true);
      setConfirmWipe(false);
    } catch {
      // ignore storage errors in restricted environments
    } finally {
      setWiping(false);
    }
  };

  return (
    <div className="landing-page" lang="ja">
      <LandingHeader />
      <main id="main-content" className="landing-shell seo-container seo-article-container">
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/ja">{JP_SECURITY_SEO.homeCrumb}</Link>
            </li>
            <li aria-current="page">{JP_SECURITY_SEO.crumb}</li>
          </ol>
        </nav>

        <article className="seo-article">
          <header className="seo-article-header">
            <span className="seo-badge">{JP_SECURITY_SEO.badge}</span>
            <h1>{JP_SECURITY_SEO.h1}</h1>
            <p className="seo-lead">{JP_SECURITY_SEO.lead}</p>
            <div className="seo-cta-row">
              <Link href="/app/dashboard/resumes" className="landing-button">
                {JP_SECURITY_SEO.ctaCreate}
              </Link>
              <Link href="/ja/tokushoho" className="landing-button landing-button-secondary">
                {JP_SECURITY_SEO.ctaTokushoho}
              </Link>
            </div>
          </header>

          <section className="seo-section">
            <div className="seo-feature-grid">
              {JP_SECURITY_SEO.promises.map((item) => (
                <div key={item.title} className="seo-feature-card">
                  <div className="seo-card-title-row">
                    <ShieldCheck size={20} className="seo-icon-accent" aria-hidden="true" />
                    <h2>{item.title}</h2>
                  </div>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="seo-section">
            <h2 className="seo-heading-icon">
              <Terminal size={20} aria-hidden="true" />
              <span>{JP_SECURITY_SEO.devtoolsHeading}</span>
            </h2>
            <ol className="seo-ordered-list">
              {JP_SECURITY_SEO.devtoolsSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          <section className="seo-section">
            <div className="seo-danger-card">
              <h2>
                <Trash2 size={20} className="seo-icon-danger" aria-hidden="true" />
                <span>{JP_SECURITY_SEO.clearCard.title}</span>
              </h2>
              <p className="seo-danger-desc">
                {JP_SECURITY_SEO.clearCard.description}
              </p>
              {wiped ? (
                <div className="seo-danger-status">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{JP_SECURITY_SEO.clearCard.done}</span>
                </div>
              ) : confirmWipe ? (
                <div className="seo-danger-actions">
                  <button
                    type="button"
                    disabled={wiping}
                    onClick={() => void handleWipeAll()}
                    className="seo-danger-btn seo-danger-btn-solid"
                  >
                    {JP_SECURITY_SEO.clearCard.confirm}
                  </button>
                  <button
                    type="button"
                    disabled={wiping}
                    onClick={() => setConfirmWipe(false)}
                    className="seo-tool-btn"
                  >
                    {JP_SECURITY_SEO.clearCard.cancel}
                  </button>
                </div>
              ) : (
                <div className="seo-danger-actions">
                  <button
                    type="button"
                    onClick={() => setConfirmWipe(true)}
                    className="seo-danger-btn"
                  >
                    {JP_SECURITY_SEO.clearCard.button}
                  </button>
                </div>
              )}
            </div>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
}
