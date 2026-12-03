import { useLocale } from "@/i18n/LocaleProvider";
import LandingHeader from "@/features/landing/LandingHeader";
import HeroSection from "@/features/landing/HeroSection";
import FeaturesSection from "@/features/landing/FeaturesSection";
import TemplateShowcase from "@/features/landing/TemplateShowcase";
import PricingSection from "@/features/landing/PricingSection";
import FAQSection from "@/features/landing/FAQSection";
import CTASection from "@/features/landing/CTASection";
import Footer from "@/features/landing/Footer";

export const runtime = "edge";

export default function LandingScreen() {
  const locale = useLocale();
  return (
    <div className="landing-page" lang={locale}>
      <LandingHeader />
      <main id="main-content">
        <HeroSection />
        <FeaturesSection />
        <TemplateShowcase />
        <PricingSection />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
