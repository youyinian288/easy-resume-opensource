import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Files,
  LockKeyhole,
  SpellCheck,
  type LucideIcon,
} from "lucide-react";
import FeatureDemo, { type DemoKind } from "@/features/landing/FeatureDemo";
import { useTranslations } from "@/i18n/LocaleProvider";

const SLIDE_DURATION_MS = 5200;

interface FeatureStory {
  key: "ai" | "storage";
  items: ReadonlyArray<{
    icon: LucideIcon;
    demo: DemoKind;
  }>;
}

const FEATURE_STORIES: readonly FeatureStory[] = [
  {
    key: "ai",
    items: [
      { icon: FileText, demo: "polish" },
      { icon: SpellCheck, demo: "grammar" },
    ],
  },
  {
    key: "storage",
    items: [
      { icon: LockKeyhole, demo: "local" },
      { icon: Files, demo: "export" },
    ],
  },
];

function FeatureStoryBlock({ story }: { story: FeatureStory }) {
  const t = useTranslations("home.features");
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`why-story why-story-${story.key}`}
      data-playing={visible}
    >
      <div className="why-copy">
        <h3>{t(`${story.key}.title`)}</h3>
        <p>{t(`${story.key}.description`)}</p>
        <div
          className="why-options"
          role="group"
          aria-label={t(`${story.key}.title`)}
        >
          {story.items.map(({ icon: Icon }, idx) => (
            <button
              key={idx}
              type="button"
              aria-pressed={selectedIndex === idx}
              aria-controls={`why-${story.key}-demo`}
              onClick={() => setSelectedIndex(idx)}
            >
              <span className="why-option-icon">
                <Icon size={22} strokeWidth={1.4} aria-hidden="true" />
              </span>
              <span className="why-option-text">
                <strong>{t(`${story.key}.item${idx + 1}`)}</strong>
                <small>{t(`${story.key}.item${idx + 1}_description`)}</small>
              </span>
              {selectedIndex === idx && (
                <span
                  className="why-option-progress"
                  aria-hidden="true"
                  style={{ animationDuration: `${SLIDE_DURATION_MS}ms` }}
                  onAnimationEnd={() =>
                    setSelectedIndex((idx + 1) % story.items.length)
                  }
                />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="why-scene" id={`why-${story.key}-demo`}>
        <FeatureDemo kind={story.items[selectedIndex].demo} />
      </div>
    </div>
  );
}

export default function FeaturesSection() {
  const t = useTranslations("home.features");

  return (
    <section
      id="features"
      className="landing-features landing-section"
      aria-labelledby="features-title"
    >
      <div className="landing-shell">
        <div className="landing-section-heading">
          <h2 id="features-title">{t("title")}</h2>
          <p>{t("subtitle")}</p>
        </div>
        <div className="why-stories">
          {FEATURE_STORIES.map((story) => (
            <FeatureStoryBlock key={story.key} story={story} />
          ))}
        </div>
      </div>
    </section>
  );
}
