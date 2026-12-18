import LandingHeader from "./LandingHeader";
import Footer from "./Footer";
import Link from "@/lib/link";
import { SITE_CONTACT_EMAIL, SITE_OPERATOR } from "@/config/brand";
import { JP_TOKUSHOHO_SEO } from "@/config/jp-pages-copy";

export default function TokushohoPage() {
  return (
    <div className="landing-page" lang="ja">
      <LandingHeader />
      <main id="main-content" className="landing-shell seo-container seo-article-container">
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/ja">{JP_TOKUSHOHO_SEO.homeCrumb}</Link>
            </li>
            <li aria-current="page">{JP_TOKUSHOHO_SEO.crumb}</li>
          </ol>
        </nav>

        <article className="seo-article">
          <header className="seo-article-header">
            <span className="seo-badge">{JP_TOKUSHOHO_SEO.badge}</span>
            <h1>{JP_TOKUSHOHO_SEO.h1}</h1>
            <p className="seo-lead">{JP_TOKUSHOHO_SEO.lead}</p>
          </header>

          <section className="seo-section">
            <div className="seo-table-wrap">
              <table className="seo-kv-table">
                <tbody>
                  {JP_TOKUSHOHO_SEO.rows.map((row) => {
                    const displayValue =
                      "dynamic" in row && row.dynamic === "operator"
                        ? SITE_OPERATOR || row.fallback
                        : "dynamic" in row && row.dynamic === "email"
                          ? SITE_CONTACT_EMAIL || row.fallback
                          : row.value;
                    return (
                      <tr key={row.label}>
                        <th scope="row">{row.label}</th>
                        <td>{displayValue}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <div className="seo-cta-row">
            <Link href="/app/dashboard/resumes" className="landing-button">
              {JP_TOKUSHOHO_SEO.ctaCreate}
            </Link>
            <Link href="/ja/security" className="landing-button landing-button-secondary">
              {JP_TOKUSHOHO_SEO.ctaBack}
            </Link>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
