import { Check } from "lucide-react";
import { useTranslations } from "@/i18n/LocaleProvider";
import Link from "@/shared/components/AppLink";

interface PricingPlan {
  name: string;
  price: string;
  priceNote: string;
  description: string;
  features: string[];
  note: string;
}

export default function PricingSection() {
  const t = useTranslations("home.pricing");
  const plans = t.raw("plans") as PricingPlan[];

  return (
    <section
      className="landing-shell landing-section landing-pricing"
      id="pricing"
      aria-labelledby="pricing-title"
    >
      <div className="landing-section-heading">
        <h2 id="pricing-title">{t("title")}</h2>
        <p>{t("subtitle")}</p>
      </div>
      <div className="landing-pricing-grid">
        {plans.map((plan) => (
          <article key={plan.name} className="landing-pricing-card">
            <header>
              <h3>{plan.name}</h3>
              <p className="landing-pricing-price">
                <strong>{plan.price}</strong>
                <span>{plan.priceNote}</span>
              </p>
              <p className="landing-pricing-description">{plan.description}</p>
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
        ))}
      </div>
      <p className="landing-pricing-footnote">{t("footnote")}</p>
      <div className="landing-pricing-cta">
        <Link href="/app/dashboard/resumes" className="landing-button">
          {t("cta")}
        </Link>
      </div>
    </section>
  );
}
