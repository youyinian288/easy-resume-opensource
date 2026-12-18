import {
  FileCheck2,
  FileText,
  Globe2,
  ScanSearch,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";

const PILLAR_ICONS: readonly LucideIcon[] = [
  FileText,
  ScanSearch,
  Sparkles,
  Globe2,
  FileCheck2,
];

export default function CraftPillarsSection() {
  const t = useTranslations("home.craft.pillars");
  const items = t.raw("items") as { label: string }[];

  return (
    <section className="craft-pillars" aria-labelledby="pillars-title">
      <div className="craft-container">
        <h2 id="pillars-title" className="craft-pillars-title">
          {t("titlePrefix")}
          <em>{t("titleEmphasis")}</em>
          {t("titleSuffix")}
        </h2>
        <div className="craft-pillars-grid">
          {items.map((item, index) => {
            const Icon = PILLAR_ICONS[index] ?? FileText;
            return (
              <div className="craft-pillar-item" key={item.label}>
                <span className="craft-pillar-icon" aria-hidden="true">
                  <Icon size={28} strokeWidth={1.45} />
                </span>
                <span className="craft-pillar-label">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
