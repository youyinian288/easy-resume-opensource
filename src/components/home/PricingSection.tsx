import { ArrowUpRight, Check, Smartphone } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { brandName, HAS_IOS_APP_STORE, IOS_APP_STORE_URL } from "@/config/brand";
import { useLocale } from "@/i18n/compat/client";
import Link from "@/lib/link";

interface PricingPlan {
  name: string;
  price: string;
  priceNote: string;
  description: string;
  features: string[];
  note: string;
}

export default function PricingSection() {
  const locale = useLocale();
  const t = useTranslations("home.pricing");
  const tCraft = useTranslations("home.craft.pricing");
  const tIosApp = useTranslations("iosApp");
  const plans = t.raw("plans") as PricingPlan[];

  return (
    <section
      className="craft-container landing-pricing"
      id="pricing"
      aria-labelledby="pricing-title"
    >
      <div className="landing-section-heading">
        <span className="craft-eyebrow">{tCraft("eyebrow")}</span>
        <h2 id="pricing-title">{t("title")}</h2>
        <p>{t("subtitle")}</p>
      </div>
      <div className="landing-pricing-grid">
        {plans.map((plan, index) => {
          const isPro = index === 1;
          return (
            <article
              key={plan.name}
              className="landing-pricing-card"
              data-featured={isPro ? "true" : undefined}
            >
              <header>
                <div className="craft-pricing-title-row">
                  {isPro ? (
                    <span className="craft-pricing-brand">
                      <strong>{brandName(locale).split(/\s*[-–—|·]\s*/)[0]}</strong>
                      <span className="craft-pro-badge">{tCraft("proBadge")}</span>
                    </span>
                  ) : (
                    <h3>{plan.name}</h3>
                  )}
                </div>
                {isPro && <p className="craft-pricing-plan-subname">{plan.name}</p>}
                <p className="landing-pricing-description">{plan.description}</p>
                <p className="landing-pricing-price">
                  <strong>{plan.price}</strong>
                  <span>/ {plan.priceNote}</span>
                </p>
                <div className="craft-pricing-card-cta">
                  <Link
                    href={isPro ? "/app/dashboard/pro" : "/app/dashboard/resumes"}
                    className={
                      isPro ? "craft-pill-btn craft-pill-btn-white" : "craft-pill-btn craft-pill-btn-black"
                    }
                  >
                    {isPro ? tCraft("proCta") : tCraft("freeCta")}
                  </Link>
                </div>
              </header>
              <ul className="landing-pricing-features">
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Check size={15} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <p className="landing-pricing-note">{plan.note}</p>
            </article>
          );
        })}
      </div>
      <p className="landing-pricing-footnote">{t("footnote")}</p>
      {HAS_IOS_APP_STORE && (
        <div className="landing-pricing-cta">
          <a
            href={IOS_APP_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="studio-secondary landing-inline-flex"
          >
            <Smartphone size={15} aria-hidden="true" />
            <span>{tIosApp("pricingCta")}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      )}
    </section>
  );
}
