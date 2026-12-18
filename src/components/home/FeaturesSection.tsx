import { useEffect, useRef, useState } from "react";
import {
  FileText,
  ShieldCheck,
  LockKeyhole,
  Files,
  Sparkles,
  Globe2,
  ScanSearch,
  GitCompareArrows,
  Layers,
  Target,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import Link from "@/lib/link";
import FeatureDemo, { type DemoKind } from "./FeatureDemo";

const AUTOPLAY_MS = 5200;

type StoryConfig = {
  id: "ai" | "storage";
  icons: readonly [LucideIcon, LucideIcon];
  demos: readonly [DemoKind, DemoKind];
};

const STORIES: readonly StoryConfig[] = [
  { id: "ai", icons: [FileText, ShieldCheck], demos: ["polish", "compliance"] },
  { id: "storage", icons: [LockKeyhole, Files], demos: ["local", "export"] },
];

const WRITE_SUBFEATURE_ICONS: readonly LucideIcon[] = [
  FileText,
  ScanSearch,
  Sparkles,
  Globe2,
];

const PLAN_CARD_ICONS: readonly LucideIcon[] = [
  ScanSearch,
  Target,
  GitCompareArrows,
  Layers,
];

type QuoteItem = {
  name: string;
  initials: string;
  role: string;
  text: string;
};

type PlanCard = {
  title: string;
  tag: string;
  line1: string;
  line2: string;
};

function WhyStory({ id, icons, demos }: StoryConfig) {
  const t = useTranslations("home.features");
  const tCraft = useTranslations("home.craft");
  const storyRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);

  const writeSubfeatures = tCraft.raw("write.subfeatures") as string[];
  const exportFormats = tCraft.raw("imagine.formats") as string[];

  useEffect(() => {
    const node = storyRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (id === "ai") {
    return (
      <div
        ref={storyRef}
        className="why-story why-story-ai craft-split-card craft-split-purple"
        data-playing={inView}
      >
        <div className="why-copy">
          <span className="why-eyebrow">{t(`${id}.eyebrow`)}</span>
          <h3>{t(`${id}.title`)}</h3>
          <p>{t(`${id}.description`)}</p>
          <div className="craft-split-cta-row">
            <Link href="/app/dashboard/resumes?action=create" className="craft-glass-cta">
              {tCraft("write.cta")}
            </Link>
          </div>
          <div className="why-options" role="group" aria-label={t(`${id}.title`)}>
            {icons.map((Icon, index) => (
              <button
                type="button"
                key={index}
                aria-pressed={active === index}
                aria-controls={`why-${id}-demo`}
                onClick={() => setActive(index)}
              >
                <span className="why-option-icon">
                  <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span className="why-option-text">
                  <strong>{t(`${id}.item${index + 1}`)}</strong>
                  <small>{t(`${id}.item${index + 1}_description`)}</small>
                </span>
                {active === index && (
                  <span
                    className="why-option-progress"
                    aria-hidden="true"
                    style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
                    onAnimationEnd={() => setActive((index + 1) % icons.length)}
                  />
                )}
              </button>
            ))}
          </div>
          <div className="craft-subfeature-grid" aria-hidden="true">
            {writeSubfeatures.map((label, idx) => {
              const SubIcon = WRITE_SUBFEATURE_ICONS[idx] ?? FileText;
              return (
                <div className="craft-subfeature-item" key={label}>
                  <SubIcon size={18} strokeWidth={1.5} />
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="why-scene craft-scene-stacked" id={`why-${id}-demo`}>
          <div className="craft-scene-backing" aria-hidden="true" />
          <div className="craft-scene-peach-frame">
            <FeatureDemo kind={demos[active]} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={storyRef}
      className="why-story why-story-storage craft-split-card craft-split-green"
      data-playing={inView}
    >
      <div className="why-copy">
        <span className="why-eyebrow">{t(`${id}.eyebrow`)}</span>
        <h3>{t(`${id}.title`)}</h3>
        <p>{t(`${id}.description`)}</p>
        <div className="craft-split-cta-row">
          <Link href="/app/dashboard/resumes" className="craft-glass-cta">
            {tCraft("imagine.cta")}
          </Link>
        </div>
        <div className="why-options" role="group" aria-label={t(`${id}.title`)}>
          {icons.map((Icon, index) => (
            <button
              type="button"
              key={index}
              aria-pressed={active === index}
              aria-controls={`why-${id}-demo`}
              onClick={() => setActive(index)}
            >
              <span className="why-option-icon">
                <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="why-option-text">
                <strong>{t(`${id}.item${index + 1}`)}</strong>
                <small>{t(`${id}.item${index + 1}_description`)}</small>
              </span>
              {active === index && (
                <span
                  className="why-option-progress"
                  aria-hidden="true"
                  style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
                  onAnimationEnd={() => setActive((index + 1) % icons.length)}
                />
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="why-scene craft-imagine-bento" id={`why-${id}-demo`}>
        <div className="craft-bento-white-card">
          <FeatureDemo kind={demos[active]} />
        </div>
        <div className="craft-bento-white-card craft-bento-formats" aria-hidden="true">
          <div className="craft-bento-formats-head">
            <strong>{tCraft("imagine.formatsTitle")}</strong>
          </div>
          <div className="craft-bento-pill-grid">
            {exportFormats.map((fmt) => (
              <span className="craft-green-pill" key={fmt}>
                {fmt}
              </span>
            ))}
          </div>
        </div>
        <div className="craft-bento-white-card craft-bento-community" aria-hidden="true">
          <div className="craft-bento-dots">
            <i className="craft-dot-blue" />
            <i className="craft-dot-green" />
            <i className="craft-dot-purple" />
            <i className="craft-dot-yellow" />
            <i className="craft-dot-black" />
          </div>
          <div>
            <strong>{tCraft("imagine.devicesTitle")}</strong>
            <span>{tCraft("imagine.devicesSubtitle")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FeaturesSection() {
  const tCraft = useTranslations("home.craft");
  const quotes = tCraft.raw("quotes") as QuoteItem[];
  const firstQuote = quotes[0];
  const planCards = tCraft.raw("plan.cards") as PlanCard[];

  return (
    <section
      className="landing-features craft-features"
      id="features"
      aria-label={tCraft("plan.eyebrow")}
    >
      <div className="craft-container">
        <div className="why-stories">
          <WhyStory {...STORIES[0]} />

          {firstQuote && (
            <figure className="craft-quote-strip">
              <figcaption className="craft-quote-author">
                <span className="craft-quote-avatar craft-quote-avatar-purple" aria-hidden="true">
                  {firstQuote.initials}
                </span>
                <span className="craft-quote-meta">
                  <strong>{firstQuote.name}</strong>
                  <span>{firstQuote.role}</span>
                </span>
                <span className="craft-quote-rule" aria-hidden="true" />
              </figcaption>
              <blockquote>{firstQuote.text}</blockquote>
            </figure>
          )}

          <WhyStory {...STORIES[1]} />

          {/* Butter-Yellow Plan & Diagnostics Bento Card */}
          <div className="craft-split-card craft-split-yellow">
            <div className="why-copy">
              <span className="why-eyebrow">{tCraft("plan.eyebrow")}</span>
              <h3>{tCraft("plan.title")}</h3>
              <p>{tCraft("plan.description")}</p>
              <div className="craft-split-cta-row">
                <Link href="/app/dashboard/resumes" className="craft-glass-cta">
                  {tCraft("plan.cta")}
                </Link>
              </div>
            </div>
            <div className="craft-plan-bento" aria-hidden="true">
              {planCards.map((card, index) => {
                const Icon = PLAN_CARD_ICONS[index] ?? ScanSearch;
                return (
                  <div className="craft-plan-mini-card" key={card.title}>
                    <div className="craft-plan-mini-head">
                      <span className="craft-plan-mini-icon">
                        <Icon size={16} strokeWidth={1.6} />
                      </span>
                      <strong>{card.title}</strong>
                      <span className="craft-plan-mini-tag">{card.tag}</span>
                    </div>
                    <div className="craft-plan-mini-body">
                      <span>{card.line1}</span>
                      <span>{card.line2}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
