import { Check, Cloud, FileText, FolderClosed, Globe2 } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";

type OrganizeCard = {
  title: string;
  description: string;
  badge1: string;
  badge2: string;
  badge3: string;
};

type QuoteItem = {
  name: string;
  initials: string;
  role: string;
  text: string;
};

export default function CraftOrganizeSection() {
  const t = useTranslations("home.craft");
  const cards = t.raw("organize.cards") as OrganizeCard[];
  const quotes = t.raw("quotes") as QuoteItem[];
  const secondQuote = quotes[1];

  return (
    <>
      <section className="craft-organize" aria-labelledby="organize-title">
        <div className="craft-container">
          <div className="craft-organize-header">
            <span className="craft-eyebrow">{t("organize.eyebrow")}</span>
            <h2 id="organize-title">{t("organize.title")}</h2>
            <p>{t("organize.subtitle")}</p>
            <div className="craft-cloud-accent" aria-hidden="true" />
          </div>

          <div className="craft-organize-grid">
            {cards[0] && (
              <article className="craft-organize-card craft-organize-card-purple">
                <div className="craft-organize-copy">
                  <h3>{cards[0].title}</h3>
                  <p>{cards[0].description}</p>
                </div>
                <div className="craft-organize-visual" aria-hidden="true">
                  <div className="craft-mini-sheet craft-mini-sheet-back">
                    <span className="craft-mini-sheet-head">
                      <FileText size={13} />
                      <span>{cards[0].badge2}</span>
                    </span>
                    <div className="craft-mini-bars">
                      <i />
                      <i />
                    </div>
                  </div>
                  <div className="craft-mini-sheet craft-mini-sheet-front">
                    <span className="craft-mini-sheet-head">
                      <Check size={13} />
                      <span>{cards[0].badge1}</span>
                    </span>
                    <span className="craft-mini-sheet-sub">{cards[0].badge3}</span>
                  </div>
                </div>
              </article>
            )}

            {cards[1] && (
              <article className="craft-organize-card craft-organize-card-blue">
                <div className="craft-organize-copy">
                  <h3>{cards[1].title}</h3>
                  <p>{cards[1].description}</p>
                </div>
                <div className="craft-organize-visual craft-organize-tilted" aria-hidden="true">
                  <div className="craft-tilted-card craft-tilted-left">
                    <span className="craft-tilted-title">
                      <Globe2 size={13} />
                      <span>{cards[1].badge1}</span>
                    </span>
                    <span className="craft-tilted-meta">{cards[1].badge2}</span>
                  </div>
                  <div className="craft-tilted-card craft-tilted-right">
                    <span className="craft-tilted-title">{cards[1].badge3}</span>
                    <span className="craft-tilted-tag">PDF</span>
                  </div>
                </div>
              </article>
            )}

            {cards[2] && (
              <article className="craft-organize-card craft-organize-card-green">
                <div className="craft-organize-copy">
                  <h3>{cards[2].title}</h3>
                  <p>{cards[2].description}</p>
                </div>
                <div className="craft-organize-visual" aria-hidden="true">
                  <div className="craft-mini-table">
                    <div className="craft-mini-table-row craft-mini-table-head">
                      <FolderClosed size={12} />
                      <span>{cards[2].badge1}</span>
                    </div>
                    <div className="craft-mini-table-row">
                      <Check size={12} />
                      <span>{cards[2].badge2}</span>
                    </div>
                    <div className="craft-mini-table-row">
                      <Cloud size={12} />
                      <span>{cards[2].badge3}</span>
                    </div>
                  </div>
                </div>
              </article>
            )}
          </div>
        </div>
      </section>

      {secondQuote && (
        <div className="craft-container">
          <figure className="craft-quote-strip craft-quote-strip-reverse">
            <blockquote>{secondQuote.text}</blockquote>
            <figcaption className="craft-quote-author">
              <span className="craft-quote-rule" aria-hidden="true" />
              <span className="craft-quote-meta">
                <strong>{secondQuote.name}</strong>
                <span>{secondQuote.role}</span>
              </span>
              <span className="craft-quote-avatar craft-quote-avatar-green" aria-hidden="true">
                {secondQuote.initials}
              </span>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
