import { useTranslations } from "@/i18n/compat/client";
import { ChevronDown } from "lucide-react";

export default function FAQSection() {
  const t = useTranslations("home.faq");
  const items = t.raw("items") as { question: string; answer: string }[];
  return (
    <section
      className="landing-faq craft-faq-shell"
      id="faq"
      aria-labelledby="faq-title"
    >
      <h2 id="faq-title">{t("title")}</h2>
      {items.map((item) => (
        <details key={item.question} name="landing-faq">
          <summary>
            {item.question}
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </section>
  );
}
