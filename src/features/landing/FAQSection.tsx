import { ChevronDown } from "lucide-react";
import { useTranslations } from "@/i18n/LocaleProvider";

interface FaqEntry {
  question: string;
  answer: string;
}

export default function FAQSection() {
  const t = useTranslations("home.faq");
  const faqEntries = t.raw("items") as FaqEntry[];

  return (
    <section
      id="faq"
      className="landing-faq landing-shell landing-section"
      aria-labelledby="faq-title"
    >
      <h2 id="faq-title">{t("title")}</h2>
      {faqEntries.map(({ question, answer }) => (
        <details key={question} name="landing-faq">
          <summary>
            {question}
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  );
}
